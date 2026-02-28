"""Knowledge Base Loader — loads and caches all JSON knowledge files at startup."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from config import API_DIR

KNOWLEDGE_DIR = API_DIR / "knowledge"


def _load_json(relative_path: str) -> dict | list:
    """Load a JSON file from the knowledge directory."""
    path = KNOWLEDGE_DIR / relative_path
    if not path.exists():
        raise FileNotFoundError(f"Knowledge file not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


# ──────────────────────────────────────────────
#  RULES (fixed, deterministic)
# ──────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_pricing() -> dict:
    return _load_json("rules/pricing.json")


@lru_cache(maxsize=1)
def get_estimation_matrix() -> dict:
    return _load_json("rules/estimation_matrix.json")


@lru_cache(maxsize=1)
def get_team_composition() -> dict:
    return _load_json("rules/team_composition.json")


@lru_cache(maxsize=1)
def get_overhead_rules() -> dict:
    return _load_json("rules/overhead_rules.json")


@lru_cache(maxsize=1)
def get_priority_rules() -> dict:
    return _load_json("rules/priority_rules.json")


# ──────────────────────────────────────────────
#  PATTERNS (RAG knowledge for agents)
# ──────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_feature_library() -> dict:
    return _load_json("patterns/feature_library.json")


@lru_cache(maxsize=1)
def get_dependency_map() -> dict:
    return _load_json("patterns/dependency_map.json")


@lru_cache(maxsize=1)
def get_screen_patterns() -> dict:
    return _load_json("patterns/screen_patterns.json")


# ──────────────────────────────────────────────
#  BENCHMARKS
# ──────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_historical_projects() -> dict:
    return _load_json("benchmarks/historical_projects.json")


@lru_cache(maxsize=1)
def get_complexity_benchmarks() -> dict:
    return _load_json("benchmarks/complexity_benchmarks.json")


# ──────────────────────────────────────────────
#  COMPLIANCE
# ──────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_compliance_hipaa() -> dict:
    return _load_json("compliance/hipaa.json")


@lru_cache(maxsize=1)
def get_compliance_gdpr() -> dict:
    return _load_json("compliance/gdpr.json")


@lru_cache(maxsize=1)
def get_compliance_soc2() -> dict:
    return _load_json("compliance/soc2.json")


def get_all_compliance() -> list[dict]:
    """Return all compliance frameworks."""
    return [get_compliance_hipaa(), get_compliance_gdpr(), get_compliance_soc2()]


# ──────────────────────────────────────────────
#  TECH STACK
# ──────────────────────────────────────────────

@lru_cache(maxsize=1)
def get_company_stack() -> dict:
    return _load_json("tech_stack/company_stack.json")


@lru_cache(maxsize=1)
def get_decision_criteria() -> dict:
    return _load_json("tech_stack/decision_criteria.json")


# ──────────────────────────────────────────────
#  HELPER: Module lookup
# ──────────────────────────────────────────────

def find_module_by_name(name: str) -> dict | None:
    """Find a module in the feature library by name or alias (case-insensitive).

    Uses three-tier matching: exact → alias → fuzzy keyword overlap.
    """
    library = get_feature_library()
    name_lower = name.lower().strip()

    # Tier 1: exact name match
    for module in library.get("modules", []):
        if module["name"].lower() == name_lower:
            return module

    # Tier 2: alias match
    for module in library.get("modules", []):
        for alias in module.get("aliases", []):
            if alias.lower() == name_lower:
                return module

    # Tier 3: fuzzy keyword overlap (>= 50% of shorter word set)
    stop = {"and", "the", "a", "an", "with", "for", "in", "on", "&", "/", "+", "-"}
    name_words = {w for w in name_lower.replace("/", " ").replace("&", " ").split() if w not in stop and len(w) > 2}
    if not name_words:
        return None

    best_match = None
    best_score = 0.0
    for module in library.get("modules", []):
        mod_words = {w for w in module["name"].lower().replace("/", " ").split() if w not in stop and len(w) > 2}
        alias_words: set[str] = set()
        for a in module.get("aliases", []):
            alias_words.update(w for w in a.lower().replace("/", " ").split() if w not in stop and len(w) > 2)
        all_words = mod_words | alias_words
        if not all_words:
            continue
        overlap = name_words & all_words
        min_len = min(len(name_words), len(all_words))
        score = len(overlap) / min_len if min_len > 0 else 0
        if score >= 0.5 and score > best_score:
            best_match = module
            best_score = score

    return best_match


def get_module_names() -> list[str]:
    """Get all canonical module names."""
    library = get_feature_library()
    return [m["name"] for m in library.get("modules", [])]


def get_all_aliases() -> dict[str, str]:
    """Return a mapping of alias (lowercase) → canonical module name."""
    library = get_feature_library()
    mapping: dict[str, str] = {}
    for module in library.get("modules", []):
        canonical = module["name"]
        mapping[canonical.lower()] = canonical
        for alias in module.get("aliases", []):
            mapping[alias.lower()] = canonical
    return mapping


def get_compliance_keywords() -> dict[str, str]:
    """Return mapping of keyword (lowercase) → compliance framework name."""
    keywords: dict[str, str] = {}
    for framework in get_all_compliance():
        name = framework["name"]
        for kw in framework.get("keywords", []):
            keywords[kw.lower()] = name
    return keywords


def get_cascade_impact(module_name: str) -> dict | None:
    """Get the cascade impact data for a module if disabled."""
    dep_map = get_dependency_map()
    for impact in dep_map.get("cascade_impacts", []):
        if impact["if_disabled"].lower() == module_name.lower():
            return impact
    return None


def get_feature_impact(module_name: str, feature_name: str) -> dict | None:
    """Get feature-level impact data if a specific feature is disabled."""
    dep_map = get_dependency_map()
    for impact in dep_map.get("feature_level_impacts", []):
        if (impact["module"].lower() == module_name.lower()
                and impact["feature"].lower() == feature_name.lower()):
            return impact
    return None


def get_toggle_block(module_name: str) -> dict | None:
    """Get toggle blocking rules for a module."""
    dep_map = get_dependency_map()
    for block in dep_map.get("toggle_blocks", []):
        if block["module"].lower() == module_name.lower():
            return block
    return None


# ──────────────────────────────────────────────
#  HELPER: Knowledge summary for agent prompts
# ──────────────────────────────────────────────

def get_knowledge_summary_for_analyst() -> str:
    """Generate a concise knowledge context string for the analyst agent prompt."""
    priority = get_priority_rules()
    compliance_kws = get_compliance_keywords()
    modules = get_module_names()

    lines = [
        "## KNOWLEDGE BASE CONTEXT",
        "",
        "### Known Modules (match RFP requirements to these):",
        ", ".join(modules),
        "",
        "### MoSCoW Priority Criteria:",
    ]
    for level, data in priority["moscow"].items():
        criteria_str = "; ".join(data["criteria"][:3])
        lines.append(f"  {level}: {criteria_str}")

    lines.append("")
    lines.append("### Compliance Keywords to Detect:")
    lines.append(", ".join(sorted(set(compliance_kws.keys()))))

    return "\n".join(lines)


def get_knowledge_summary_for_architect() -> str:
    """Generate knowledge context for the architect agent prompt."""
    stack = get_company_stack()
    criteria = get_decision_criteria()
    screen_patterns = get_screen_patterns()

    lines = [
        "## KNOWLEDGE BASE CONTEXT",
        "",
        "### Company Tech Stack:",
        f"  Frontend Web: {', '.join(stack['frontend']['web']['primary'])}",
        f"  Frontend Mobile: {', '.join(stack['frontend']['mobile']['cross_platform'])}",
        f"  Backend: {', '.join(stack['backend']['languages'])}",
        f"  Databases: {', '.join(stack['backend']['databases']['relational'])}",
        f"  Cloud: {', '.join(stack['cloud']['primary'] + stack['cloud']['secondary'])}",
        "",
        "### Available Screen Templates:",
    ]
    for t in screen_patterns.get("templates", []):
        lines.append(f"  {t['id']}: {t['description']}")

    lines.append("")
    lines.append("### Anti-Patterns to Avoid:")
    for ap in criteria.get("anti_patterns", []):
        lines.append(f"  - {ap['pattern']} → {ap['instead']}")

    return "\n".join(lines)


def get_knowledge_summary_for_estimator() -> str:
    """Generate knowledge context for the estimator agent prompt."""
    pricing = get_pricing()
    library = get_feature_library()

    lines = [
        "## KNOWLEDGE BASE CONTEXT",
        "",
        "### IMPORTANT: You classify features and assign priorities.",
        "### The CALCULATION ENGINE handles all math (hours, costs, timeline).",
        "### Do NOT calculate dollar amounts — just identify modules and features.",
        "",
        "### Pricing Reference (for context only — engine calculates):",
        f"  Blended rates: small=${pricing['blended_rate_by_team_size']['small']}, "
        f"medium=${pricing['blended_rate_by_team_size']['medium']}, "
        f"large=${pricing['blended_rate_by_team_size']['large']}",
        f"  Overhead: QA {pricing['overhead_percentages']['qa']*100:.0f}%, "
        f"PM {pricing['overhead_percentages']['pm']*100:.0f}%, "
        f"Buffer {pricing['overhead_percentages']['buffer']*100:.0f}% (ADDITIVE)",
        "",
        "### Module Hour Benchmarks (min/avg/max):",
    ]
    for module in library.get("modules", []):
        h = module["typical_total_hours"]
        lines.append(f"  {module['name']}: {h['min']}-{h['avg']}-{h['max']}h "
                      f"(confidence: {module['confidence_weight']})")

    return "\n".join(lines)


def reload_all():
    """Clear all lru_caches and re-read knowledge files from disk.

    Call after editing knowledge JSON files while the server is running.
    """
    _cached_fns = [
        get_pricing, get_estimation_matrix, get_team_composition,
        get_overhead_rules, get_priority_rules, get_feature_library,
        get_dependency_map, get_screen_patterns, get_historical_projects,
        get_complexity_benchmarks, get_compliance_hipaa, get_compliance_gdpr,
        get_compliance_soc2, get_company_stack, get_decision_criteria,
    ]
    for fn in _cached_fns:
        fn.cache_clear()
    # Re-load everything
    preload_all()


def preload_all():
    """Pre-load all knowledge files into cache. Call at startup."""
    get_pricing()
    get_estimation_matrix()
    get_team_composition()
    get_overhead_rules()
    get_priority_rules()
    get_feature_library()
    get_dependency_map()
    get_screen_patterns()
    get_historical_projects()
    get_complexity_benchmarks()
    get_compliance_hipaa()
    get_compliance_gdpr()
    get_compliance_soc2()
    get_company_stack()
    get_decision_criteria()
