"""
estimation_validator.py
========================
The CRITICAL layer between LLM output and final numbers.
This module ensures that no matter what the LLM produces,
the final estimates are grounded in real benchmark data.

THREE RESPONSIBILITIES:
1. Validate LLM feature names match knowledge base modules
2. Override unrealistic hour estimates with benchmark data
3. Build strategies with correct feature subsets and deterministic costs
"""

from __future__ import annotations

import logging
from difflib import SequenceMatcher
from typing import Optional

from services.knowledge_loader import (
    get_feature_library,
    get_pricing,
    get_team_composition,
)
from services.calculation_engine import (
    calculate_module_cost,
    calculate_timeline,
    determine_team_size,
)

logger = logging.getLogger(__name__)


# ═══════════════════════════════════════════════════════════
# MODULE MATCHING (Pass 1 — High Confidence)
# ═══════════════════════════════════════════════════════════

def match_module(llm_module_name: str) -> Optional[dict]:
    """
    Match an LLM-generated module name to the knowledge base.
    Uses: exact → alias → containment → keyword overlap → fuzzy sequence match.

    Returns the KB module dict if matched, None if no match.
    """
    library = get_feature_library()
    name_lower = llm_module_name.strip().lower()

    # Pass 1: Exact name match
    for module in library["modules"]:
        if module["name"].lower() == name_lower:
            return module

    # Pass 2: Alias match
    for module in library["modules"]:
        aliases = [a.lower() for a in module.get("aliases", [])]
        if name_lower in aliases:
            return module

    # Pass 3: Containment check (e.g., "User Authentication & Profile" contains "Authentication")
    for module in library["modules"]:
        kb_lower = module["name"].lower()
        if kb_lower in name_lower or name_lower in kb_lower:
            return module
        for alias in module.get("aliases", []):
            alias_lower = alias.lower()
            if alias_lower in name_lower or name_lower in alias_lower:
                return module

    # Pass 4: Keyword overlap (>= 50% of shorter word set)
    stop = {"and", "the", "a", "an", "with", "for", "in", "on", "&", "/", "+", "-"}
    name_words = {w for w in name_lower.replace("/", " ").replace("&", " ").split() if w not in stop and len(w) > 2}
    if name_words:
        best_overlap_match = None
        best_overlap_score = 0.0
        for module in library["modules"]:
            mod_words = {w for w in module["name"].lower().replace("/", " ").split() if w not in stop and len(w) > 2}
            alias_words: set = set()
            for a in module.get("aliases", []):
                alias_words.update(w for w in a.lower().replace("/", " ").split() if w not in stop and len(w) > 2)
            all_words = mod_words | alias_words
            if not all_words:
                continue
            overlap = name_words & all_words
            min_len = min(len(name_words), len(all_words))
            score = len(overlap) / min_len if min_len > 0 else 0
            if score >= 0.5 and score > best_overlap_score:
                best_overlap_match = module
                best_overlap_score = score
        if best_overlap_match:
            return best_overlap_match

    # Pass 5: Fuzzy sequence match (threshold 0.6)
    best_match = None
    best_score = 0

    for module in library["modules"]:
        score = SequenceMatcher(None, name_lower, module["name"].lower()).ratio()
        if score > best_score:
            best_score = score
            best_match = module

        for alias in module.get("aliases", []):
            score = SequenceMatcher(None, name_lower, alias.lower()).ratio()
            if score > best_score:
                best_score = score
                best_match = module

    if best_score >= 0.6:
        return best_match

    return None


def match_feature(llm_feature_name: str, kb_module: dict) -> Optional[dict]:
    """
    Match an LLM-generated feature name to a knowledge base module's features.
    Returns the KB feature dict if matched, None if no match.
    """
    name_lower = llm_feature_name.strip().lower()
    best_match = None
    best_score = 0

    for feature in kb_module.get("common_features", []):
        kb_name = feature["feature"].lower()

        if name_lower == kb_name:
            return feature

        score = SequenceMatcher(None, name_lower, kb_name).ratio()
        if score > best_score:
            best_score = score
            best_match = feature

    if best_score >= 0.6:
        return best_match

    return None


# ═══════════════════════════════════════════════════════════
# FEATURE ENRICHMENT (Pass 2 — KB as Default, LLM Supplements)
# ═══════════════════════════════════════════════════════════

def enrich_module_features(llm_module_name: str, llm_features: list) -> dict:
    """
    The KEY function that prevents hallucination.

    Strategy:
    1. Match LLM module to KB module
    2. If matched: use KB features as baseline, supplement with novel LLM features
    3. If not matched: use LLM features but flag low confidence
    """
    kb_module = match_module(llm_module_name)

    if kb_module:
        enriched_features = []
        matched_kb_features = set()

        # First: match LLM features to KB features
        for llm_feat in llm_features:
            kb_feat = match_feature(llm_feat.get("name", ""), kb_module)
            if kb_feat:
                matched_kb_features.add(kb_feat["feature"])
                enriched_features.append({
                    "name": kb_feat["feature"],  # Normalize name to KB
                    "hours_frontend": kb_feat["fe_hours"],  # {min, avg, max}
                    "hours_backend": kb_feat["be_hours"],
                    "hours_integration": kb_feat["integration_hours"],
                    "complexity": kb_feat["complexity"],
                    "default_priority": kb_feat["default_priority"],
                    "priority": llm_feat.get("priority", kb_feat["default_priority"]),
                    "confidence": kb_module.get("confidence_weight", 0.8),
                    "source": "knowledge_base",
                    "llm_description": llm_feat.get("description", ""),
                    "notes": llm_feat.get("notes", ""),
                })
            else:
                # LLM feature is NOVEL (not in KB) — use LLM hours but flag
                enriched_features.append({
                    "name": llm_feat.get("name", "Unknown Feature"),
                    "hours_frontend": _llm_hours_to_range(llm_feat.get("hours_frontend", 8)),
                    "hours_backend": _llm_hours_to_range(llm_feat.get("hours_backend", 8)),
                    "hours_integration": _llm_hours_to_range(llm_feat.get("hours_integration", 4)),
                    "complexity": llm_feat.get("complexity", "medium"),
                    "default_priority": llm_feat.get("priority", "should_have"),
                    "priority": llm_feat.get("priority", "should_have"),
                    "confidence": 0.5,
                    "source": "llm_estimated",
                    "llm_description": llm_feat.get("description", ""),
                    "notes": "Novel feature not in knowledge base. Hours are LLM-estimated.",
                })

        # Second: add KB features that the LLM MISSED but are standard
        added_count = 0
        for kb_feat in kb_module.get("common_features", []):
            if kb_feat["feature"] not in matched_kb_features:
                if kb_feat["default_priority"] in ("must_have", "should_have"):
                    enriched_features.append({
                        "name": kb_feat["feature"],
                        "hours_frontend": kb_feat["fe_hours"],
                        "hours_backend": kb_feat["be_hours"],
                        "hours_integration": kb_feat["integration_hours"],
                        "complexity": kb_feat["complexity"],
                        "default_priority": kb_feat["default_priority"],
                        "priority": kb_feat["default_priority"],
                        "confidence": kb_module.get("confidence_weight", 0.8),
                        "source": "knowledge_base_auto_added",
                        "llm_description": "",
                        "notes": f"Standard feature auto-added. Not explicitly in RFP but required for {kb_module['name']}.",
                    })
                    added_count += 1

        original_count = len(llm_features)
        if added_count > 0:
            logger.info(
                "%s: %d -> %d features (%d standard features auto-added)",
                kb_module["name"], original_count, len(enriched_features), added_count,
            )

        return {
            "module_name": kb_module["name"],  # Normalized
            "features": enriched_features,
            "confidence": kb_module.get("confidence_weight", 0.8),
            "source": "knowledge_base",
            "kb_matched": True,
            "screen_templates": kb_module.get("screen_templates", []),
            "dependencies": kb_module.get("dependencies", []),
            "typical_total_hours": kb_module.get("typical_total_hours", {}),
        }

    else:
        # ── NO KB MATCH: Use LLM features but flag low confidence ──
        features = []
        for llm_feat in llm_features:
            features.append({
                "name": llm_feat.get("name", "Unknown Feature"),
                "hours_frontend": _llm_hours_to_range(llm_feat.get("hours_frontend", 8)),
                "hours_backend": _llm_hours_to_range(llm_feat.get("hours_backend", 8)),
                "hours_integration": _llm_hours_to_range(llm_feat.get("hours_integration", 4)),
                "complexity": llm_feat.get("complexity", "medium"),
                "default_priority": llm_feat.get("priority", "should_have"),
                "priority": llm_feat.get("priority", "should_have"),
                "confidence": 0.4,
                "source": "llm_estimated",
                "llm_description": llm_feat.get("description", ""),
                "notes": f"Module '{llm_module_name}' not in knowledge base. All estimates are LLM-generated.",
            })

        logger.info("%s: no KB match, using %d LLM-estimated features", llm_module_name, len(features))

        return {
            "module_name": llm_module_name,
            "features": features,
            "confidence": 0.4,
            "source": "llm_only",
            "kb_matched": False,
            "screen_templates": [],
            "dependencies": ["Authentication"],
            "typical_total_hours": {},
        }


def _llm_hours_to_range(hours_value) -> dict:
    """Convert a single LLM hour estimate to a min/avg/max range."""
    if isinstance(hours_value, dict):
        return hours_value
    hours = float(hours_value) if hours_value else 8
    return {
        "min": max(1, int(hours * 0.7)),
        "avg": int(hours),
        "max": int(hours * 1.4),
    }


# ═══════════════════════════════════════════════════════════
# HOUR VALIDATION (Catch unrealistic estimates)
# ═══════════════════════════════════════════════════════════

def validate_feature_hours(feature: dict, strategy: str = "balanced") -> dict:
    """
    Validate a single feature's hours against benchmarks.
    Extracts the right hour value based on strategy (conservative→max, balanced→avg, aggressive→min).
    """
    hour_key = {"conservative": "max", "balanced": "avg", "aggressive": "min"}[strategy]

    fe_hours = feature["hours_frontend"]
    be_hours = feature["hours_backend"]
    int_hours = feature["hours_integration"]

    fe = fe_hours[hour_key] if isinstance(fe_hours, dict) else (fe_hours or 0)
    be = be_hours[hour_key] if isinstance(be_hours, dict) else (be_hours or 0)
    integration = int_hours[hour_key] if isinstance(int_hours, dict) else (int_hours or 0)

    total = fe + be + integration

    return {
        "name": feature["name"],
        "hours_frontend": fe,
        "hours_backend": be,
        "hours_integration": integration,
        "total_hours": total,
        "confidence": feature.get("confidence", 0.7),
        "priority": feature.get("priority", "should_have"),
        "source": feature.get("source", "unknown"),
    }


def validate_module_hours(module: dict, strategy: str = "balanced") -> dict:
    """
    Validate a module's total hours against the typical_total_hours benchmark.
    """
    validated_features = []
    total_hours = 0

    for feature in module.get("features", []):
        validated = validate_feature_hours(feature, strategy)
        validated_features.append(validated)
        total_hours += validated["total_hours"]

    typical = module.get("typical_total_hours", {})
    flag = None

    if typical:
        min_typical = typical.get("min", 0)
        max_typical = typical.get("max", 9999)

        if total_hours < min_typical * 0.5:
            flag = f"WARNING: Module total ({total_hours}h) is below 50% of benchmark minimum ({min_typical}h)"
        elif total_hours > max_typical * 2.0:
            flag = f"WARNING: Module total ({total_hours}h) exceeds 200% of benchmark maximum ({max_typical}h)"

    return {
        "module_name": module["module_name"],
        "features": validated_features,
        "total_hours": total_hours,
        "validation_flag": flag,
        "confidence": module.get("confidence", 0.7),
    }


# ═══════════════════════════════════════════════════════════
# FULL PIPELINE: LLM Output → Validated → Costed
# ═══════════════════════════════════════════════════════════

def process_estimator_output(estimator_json: dict, enriched_modules: list[dict] | None = None) -> dict:
    """
    The main entry point. Takes raw LLM estimator output and produces
    validated, costed strategies ready for the frontend.

    Steps:
    1. For each feature, validate hours against KB
    2. Build 3 strategies with correct feature subsets
    3. Calculate costs for each strategy deterministically
    4. Return complete costed output

    Args:
        estimator_json: Raw LLM output with "features"/"systems" and "strategies" keys
        enriched_modules: Optional pre-enriched modules from the architect enrichment step
    """
    # Handle: systems format (new), flat features, or old grouped feature_estimates
    features = estimator_json.get("features", [])
    if not features:
        features = _flatten_feature_estimates(estimator_json.get("feature_estimates", []))

    # If we have enriched modules, use those for hour validation
    enriched_lookup = {}
    if enriched_modules:
        for mod in enriched_modules:
            for feat in mod.get("features", []):
                enriched_lookup[feat["name"].lower()] = feat

    strategies_raw = estimator_json.get("strategies", {})

    results = {}

    for strategy_key in ["conservative", "balanced", "aggressive"]:
        strategy_data = strategies_raw.get(strategy_key, {})
        included_ids = set(strategy_data.get("features_included", []))

        # Filter features for this strategy using multiple signals
        strategy_features = []
        for feat in features:
            feat_id = feat.get("id", "")
            in_strategy_flag = feat.get(f"in_{strategy_key}", False)
            priority = _normalize_priority(feat.get("priority", "should_have"))

            # Check if feature belongs in this strategy
            included = False
            if feat_id in included_ids or in_strategy_flag:
                included = True
            elif not included_ids:
                # Fallback: use MoSCoW priority if no explicit inclusion list
                if strategy_key == "conservative" and priority in ("must_have", "must"):
                    included = True
                elif strategy_key == "balanced" and priority in ("must_have", "must", "should_have", "should"):
                    included = True
                elif strategy_key == "aggressive":
                    included = True

            if included:
                # Strategy-specific hour keys:
                # conservative→max (pessimistic), balanced→avg, aggressive→min (optimistic)
                enriched = enriched_lookup.get(feat.get("name", "").lower())
                if enriched:
                    validated = validate_feature_hours(enriched, strategy_key)
                else:
                    wrapped = _wrap_llm_feature_for_validation(feat)
                    validated = validate_feature_hours(wrapped, strategy_key)
                validated["priority"] = priority
                strategy_features.append(validated)

        # Sum dev hours
        total_dev_hours = sum(f["total_hours"] for f in strategy_features)

        # Strategy-specific team sizing:
        # Conservative: smaller team → longer timeline, deliberate pace
        # Balanced: auto-determined from hours
        # Aggressive: larger team → parallel workstreams, shorter timeline
        _TEAM_ORDER = ["small", "medium", "large"]
        auto_team = determine_team_size(total_dev_hours)
        auto_idx = _TEAM_ORDER.index(auto_team)

        if strategy_key == "conservative":
            team_size = _TEAM_ORDER[max(0, auto_idx - 1)]
        elif strategy_key == "aggressive":
            team_size = _TEAM_ORDER[min(auto_idx + 1, len(_TEAM_ORDER) - 1)]
        else:
            team_size = auto_team

        # Calculate full cost using calculation engine
        cost_result = calculate_module_cost(total_dev_hours, team_size, strategy_key)
        timeline = calculate_timeline(cost_result["total_hours"], team_size)

        # Aggressive: coordination overhead for larger team (Brooks's Law)
        total_cost = cost_result["cost"]
        if strategy_key == "aggressive":
            coordination = round(total_cost * 0.15, 2)
            total_cost = round(total_cost + coordination, 2)
            cost_result["cost_breakdown"]["coordination_overhead"] = coordination

        results[strategy_key] = {
            "name": strategy_data.get("name", strategy_key.title()),
            "description": strategy_data.get("description", f"{strategy_key.title()} strategy"),
            "features": strategy_features,
            "features_included": [f["name"] for f in strategy_features],
            "feature_count": len(strategy_features),
            "risk_level": strategy_data.get("risk_level", {"conservative": "low", "balanced": "medium", "aggressive": "high"}[strategy_key]),
            "total_cost": total_cost,
            "total_hours": cost_result["total_hours"],
            "dev_hours": cost_result["dev_hours"],
            "timeline_weeks": timeline["weeks"],
            "team_size": timeline["team"]["size"],
            "cost_breakdown": cost_result["cost_breakdown"],
            "phase_split": strategy_data.get("phase_split", {}),
        }

    # ── Enforce strategy ordering (safety net) ──
    con = results.get("conservative")
    bal = results.get("balanced")
    agg = results.get("aggressive")

    if con and bal and agg:
        # Timeline: conservative >= balanced >= aggressive
        if agg["timeline_weeks"] >= bal["timeline_weeks"]:
            agg["timeline_weeks"] = round(bal["timeline_weeks"] * 0.75, 1)
        if con["timeline_weeks"] <= bal["timeline_weeks"]:
            con["timeline_weeks"] = round(bal["timeline_weeks"] * 1.3, 1)

        # Cost: conservative <= balanced <= aggressive
        if agg["total_cost"] <= bal["total_cost"]:
            agg["total_cost"] = round(bal["total_cost"] * 1.15, 2)
        if con["total_cost"] >= bal["total_cost"]:
            con["total_cost"] = round(bal["total_cost"] * 0.75, 2)

    return {
        "strategies": results,
        "confidence_scores": estimator_json.get("confidence_scores", {}),
        "risks": estimator_json.get("risks", []),
        "total_features_analyzed": len(features),
    }


def _normalize_priority(priority: str) -> str:
    """Normalize MoSCoW priority variants."""
    p = priority.lower().strip()
    mapping = {
        "must": "must_have",
        "must_have": "must_have",
        "should": "should_have",
        "should_have": "should_have",
        "could": "could_have",
        "could_have": "could_have",
        "wont": "wont_have",
        "wont_have": "wont_have",
        "won't_have": "wont_have",
    }
    return mapping.get(p, "should_have")


def _wrap_llm_feature_for_validation(feat: dict) -> dict:
    """Wrap a flat LLM feature (with scalar hours) into the format validate_feature_hours expects."""
    return {
        "name": feat.get("name", feat.get("id", "Unknown")),
        "hours_frontend": _llm_hours_to_range(feat.get("hours_frontend", 8)),
        "hours_backend": _llm_hours_to_range(feat.get("hours_backend", 8)),
        "hours_integration": _llm_hours_to_range(feat.get("hours_integration", 4)),
        "confidence": feat.get("confidence", 0.7),
        "priority": feat.get("priority", "should_have"),
        "source": "llm_estimated",
    }


def _flatten_feature_estimates(feature_estimates: list) -> list:
    """Flatten old-format feature_estimates (grouped by module) into a flat feature list."""
    flat = []
    for mod in feature_estimates:
        mod_name = mod.get("module_name", mod.get("module", ""))
        for feat in mod.get("features", []):
            feat["module"] = mod_name
            feat["id"] = feat.get("feature_id", feat.get("id", f"{mod_name}-{feat.get('name', 'unknown')}"))
            feat["name"] = feat.get("feature_name", feat.get("name", ""))
            flat.append(feat)
    return flat


# ═══════════════════════════════════════════════════════════
# TEAM SIZE AUTO-SELECTION
# ═══════════════════════════════════════════════════════════

def auto_select_team_size(dev_hours: float) -> str:
    """Select team size based on total dev hours. Delegates to calculation_engine."""
    return determine_team_size(dev_hours)
