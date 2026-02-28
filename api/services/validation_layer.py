"""Validation Layer — deterministic checks between LLM output and calculation engine.

Catches hallucinations by validating LLM-generated module names, estimates,
priorities, tech stack choices, and dependency constraints against the knowledge base.
"""

from __future__ import annotations

from difflib import SequenceMatcher
from services.knowledge_loader import (
    get_all_aliases,
    get_dependency_map,
    get_feature_library,
    get_priority_rules,
    get_company_stack,
    find_module_by_name,
)


# ──────────────────────────────────────────────
#  Module Name Validation (fuzzy matching)
# ──────────────────────────────────────────────

def validate_module_names(llm_modules: list[str]) -> list[dict]:
    """Fuzzy-match LLM module names to known library entries.

    Returns a list of dicts:
      {"original": str, "matched": str|None, "confidence": float, "status": "matched"|"fuzzy"|"unknown"}
    """
    aliases = get_all_aliases()
    results = []

    for name in llm_modules:
        name_lower = name.lower().strip()

        # Exact match
        if name_lower in aliases:
            results.append({
                "original": name,
                "matched": aliases[name_lower],
                "confidence": 1.0,
                "status": "matched",
            })
            continue

        # Fuzzy match
        best_match = None
        best_score = 0.0
        for alias, canonical in aliases.items():
            score = SequenceMatcher(None, name_lower, alias).ratio()
            if score > best_score:
                best_score = score
                best_match = canonical

        if best_score >= 0.6:
            results.append({
                "original": name,
                "matched": best_match,
                "confidence": round(best_score, 2),
                "status": "fuzzy",
            })
        else:
            results.append({
                "original": name,
                "matched": None,
                "confidence": round(best_score, 2),
                "status": "unknown",
            })

    return results


def resolve_module_name(name: str) -> str | None:
    """Resolve a single module name to its canonical form, or None if unknown."""
    result = validate_module_names([name])
    if result and result[0]["status"] in ("matched", "fuzzy"):
        return result[0]["matched"]
    return None


# ──────────────────────────────────────────────
#  Estimate Validation (bounds checking)
# ──────────────────────────────────────────────

def validate_estimates(
    module_name: str,
    estimated_hours: float,
) -> tuple[str, dict | None]:
    """Check if an estimate falls within 0.5x - 2.0x of the benchmark range.

    Returns:
        ("VALID", None) — within acceptable range
        ("FLAGGED_LOW", benchmark_data) — below 0.5x of min benchmark
        ("FLAGGED_HIGH", benchmark_data) — above 2.0x of max benchmark
        ("NO_BENCHMARK", None) — module not found in library
    """
    module = find_module_by_name(module_name)
    if not module:
        return ("NO_BENCHMARK", None)

    benchmark = module["typical_total_hours"]
    low_bound = benchmark["min"] * 0.5
    high_bound = benchmark["max"] * 2.0

    benchmark_data = {
        "module": module["name"],
        "benchmark_min": benchmark["min"],
        "benchmark_avg": benchmark["avg"],
        "benchmark_max": benchmark["max"],
        "estimated": estimated_hours,
        "acceptable_range": [low_bound, high_bound],
        "confidence_weight": module.get("confidence_weight", 0.5),
    }

    if estimated_hours < low_bound:
        return ("FLAGGED_LOW", benchmark_data)
    elif estimated_hours > high_bound:
        return ("FLAGGED_HIGH", benchmark_data)
    else:
        return ("VALID", benchmark_data)


def validate_feature_estimate(
    module_name: str,
    feature_name: str,
    fe_hours: float,
    be_hours: float,
    integration_hours: float,
) -> tuple[str, dict | None]:
    """Validate a specific feature's hour estimates against benchmarks."""
    module = find_module_by_name(module_name)
    if not module:
        return ("NO_BENCHMARK", None)

    feature_name_lower = feature_name.lower().strip()
    for feature in module.get("common_features", []):
        if feature["feature"].lower() == feature_name_lower:
            total_est = fe_hours + be_hours + integration_hours
            total_min = feature["fe_hours"]["min"] + feature["be_hours"]["min"] + feature["integration_hours"]["min"]
            total_max = feature["fe_hours"]["max"] + feature["be_hours"]["max"] + feature["integration_hours"]["max"]

            low_bound = total_min * 0.5
            high_bound = total_max * 2.0

            data = {
                "module": module["name"],
                "feature": feature["feature"],
                "benchmark_min": total_min,
                "benchmark_max": total_max,
                "estimated_total": total_est,
                "acceptable_range": [low_bound, high_bound],
            }

            if total_est < low_bound:
                return ("FLAGGED_LOW", data)
            elif total_est > high_bound:
                return ("FLAGGED_HIGH", data)
            return ("VALID", data)

    return ("NO_BENCHMARK", None)


# ──────────────────────────────────────────────
#  Priority Validation
# ──────────────────────────────────────────────

def validate_priority(assigned_priority: str) -> bool:
    """Check if a priority label is a valid MoSCoW category."""
    rules = get_priority_rules()
    return assigned_priority.lower().strip() in rules.get("valid_labels", [])


def suggest_priority(module_name: str, feature_name: str) -> str | None:
    """Suggest a default priority from the feature library."""
    module = find_module_by_name(module_name)
    if not module:
        return None

    feature_name_lower = feature_name.lower().strip()
    for feature in module.get("common_features", []):
        if feature["feature"].lower() == feature_name_lower:
            return feature.get("default_priority")

    return None


# ──────────────────────────────────────────────
#  Tech Stack Validation
# ──────────────────────────────────────────────

def validate_tech_stack(proposed_tech: dict) -> list[dict]:
    """Check all proposed technologies exist in the company's capabilities.

    Args:
        proposed_tech: dict with keys like "frontend", "backend", "database", etc.

    Returns:
        List of flagged items: {"tech": str, "category": str, "status": "known"|"unknown"}
    """
    stack = get_company_stack()
    known_techs = _flatten_tech_stack(stack)
    results = []

    for category, techs in proposed_tech.items():
        if isinstance(techs, str):
            techs = [techs]
        elif isinstance(techs, dict):
            techs = list(techs.values()) if all(isinstance(v, str) for v in techs.values()) else []

        for tech in techs:
            if not isinstance(tech, str):
                continue
            tech_lower = tech.lower().strip()
            status = "known" if tech_lower in known_techs else "unknown"
            results.append({
                "tech": tech,
                "category": category,
                "status": status,
            })

    return results


def _flatten_tech_stack(stack: dict) -> set[str]:
    """Recursively flatten the company stack into a set of lowercase tech names."""
    techs: set[str] = set()

    def _recurse(obj):
        if isinstance(obj, str):
            techs.add(obj.lower())
        elif isinstance(obj, list):
            for item in obj:
                _recurse(item)
        elif isinstance(obj, dict):
            for v in obj.values():
                _recurse(v)

    _recurse(stack)
    return techs


# ──────────────────────────────────────────────
#  Dependency Validation
# ──────────────────────────────────────────────

def validate_dependencies(enabled_modules: list[str]) -> list[dict]:
    """Check that no child feature is enabled without its parent.

    Args:
        enabled_modules: list of module names that are currently enabled

    Returns:
        List of violations: {"child": str, "missing_parent": str, "rule": str}
    """
    dep_map = get_dependency_map()
    enabled_lower = {m.lower().strip() for m in enabled_modules}
    violations = []

    for dep in dep_map.get("hard_dependencies", []):
        parent = dep["parent"]
        child = dep["child"]

        if child == "*":
            # All modules require this parent
            if parent.lower() not in enabled_lower:
                for m in enabled_modules:
                    if m.lower() != parent.lower():
                        violations.append({
                            "child": m,
                            "missing_parent": parent,
                            "rule": dep["rule"],
                        })
        else:
            if child.lower() in enabled_lower and parent.lower() not in enabled_lower:
                violations.append({
                    "child": child,
                    "missing_parent": parent,
                    "rule": dep["rule"],
                })

    return violations


def validate_toggle(module_name: str, enabled: bool, current_enabled: list[str]) -> dict:
    """Validate whether a module can be toggled on/off.

    Returns:
        {"allowed": bool, "reason": str, "cascade_disable": list[str]}
    """
    dep_map = get_dependency_map()

    # Check toggle blocks
    for block in dep_map.get("toggle_blocks", []):
        if block["module"].lower() == module_name.lower():
            if not enabled and block.get("can_disable") is False:
                return {
                    "allowed": False,
                    "reason": block["message"],
                    "cascade_disable": [],
                }
            if enabled and "blocks_if_disabled" in block:
                # Check if required parents are enabled
                missing = [
                    req for req in block["blocks_if_disabled"]
                    if req.lower() not in {m.lower() for m in current_enabled}
                ]
                if missing:
                    return {
                        "allowed": False,
                        "reason": f"Requires {', '.join(missing)} to be enabled first",
                        "cascade_disable": [],
                    }

    # If disabling, find cascade disables (children that depend on this)
    cascade = []
    if not enabled:
        for dep in dep_map.get("hard_dependencies", []):
            if dep["parent"].lower() == module_name.lower() and dep["child"] != "*":
                if dep["child"].lower() in {m.lower() for m in current_enabled}:
                    cascade.append(dep["child"])

    return {
        "allowed": True,
        "reason": "",
        "cascade_disable": cascade,
    }


# ──────────────────────────────────────────────
#  Full LLM Output Validation
# ──────────────────────────────────────────────

def validate_llm_output(llm_output: dict) -> dict:
    """Validate a complete LLM agent output.

    Expects dict with optional keys: modules, tech_stack, estimates, priorities.
    Returns validation report with flags and corrections.
    """
    report = {
        "module_validation": [],
        "estimate_flags": [],
        "priority_flags": [],
        "tech_flags": [],
        "dependency_violations": [],
        "overall_valid": True,
    }

    # Validate module names
    if "modules" in llm_output:
        module_names = []
        for m in llm_output["modules"]:
            name = m if isinstance(m, str) else m.get("name", "")
            module_names.append(name)

        report["module_validation"] = validate_module_names(module_names)
        unknowns = [r for r in report["module_validation"] if r["status"] == "unknown"]
        if unknowns:
            report["overall_valid"] = False

    # Validate estimates
    if "estimates" in llm_output:
        for est in llm_output["estimates"]:
            module_name = est.get("module", "")
            hours = est.get("total_hours", 0)
            status, data = validate_estimates(module_name, hours)
            if status.startswith("FLAGGED"):
                report["estimate_flags"].append({
                    "status": status,
                    "data": data,
                })
                report["overall_valid"] = False

    # Validate tech stack
    if "tech_stack" in llm_output:
        tech_results = validate_tech_stack(llm_output["tech_stack"])
        unknowns = [r for r in tech_results if r["status"] == "unknown"]
        report["tech_flags"] = unknowns
        if unknowns:
            report["overall_valid"] = False

    # Validate dependencies
    if "enabled_modules" in llm_output:
        report["dependency_violations"] = validate_dependencies(llm_output["enabled_modules"])
        if report["dependency_violations"]:
            report["overall_valid"] = False

    return report
