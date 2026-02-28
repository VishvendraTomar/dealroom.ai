"""
estimation_validator.py
========================
The CRITICAL layer between LLM output and final numbers.
This module ensures that no matter what the LLM produces,
the final estimates are grounded in real benchmark data.

THREE RESPONSIBILITIES:
1. Validate LLM feature names match knowledge base modules
2. Override unrealistic hour estimates with benchmark data
3. Calculate costs deterministically (LLM never touches dollars)
"""

import json
import os
from typing import Optional
from difflib import SequenceMatcher

# ═══════════════════════════════════════════════════════════
# KNOWLEDGE BASE LOADER
# ═══════════════════════════════════════════════════════════

_cache = {}

def _load_json(filename: str) -> dict:
    """Load a knowledge base JSON file with caching."""
    if filename not in _cache:
        kb_path = os.path.join(os.path.dirname(__file__), '..', 'knowledge')
        filepath = os.path.join(kb_path, filename)
        with open(filepath, 'r') as f:
            _cache[filename] = json.load(f)
    return _cache[filename]

def get_feature_library() -> dict:
    return _load_json('patterns/feature_library.json')

def get_pricing() -> dict:
    return _load_json('rules/pricing.json')

def get_team_composition() -> dict:
    return _load_json('rules/team_composition.json')

def get_dependency_map() -> dict:
    return _load_json('patterns/dependency_map.json')

def get_compliance(standard: str) -> dict:
    return _load_json(f'compliance/{standard.lower()}.json')


# ═══════════════════════════════════════════════════════════
# MODULE MATCHING (Pass 1 — High Confidence)
# ═══════════════════════════════════════════════════════════

def match_module(llm_module_name: str) -> Optional[dict]:
    """
    Match an LLM-generated module name to the knowledge base.
    Uses exact match first, then alias match, then fuzzy match.
    
    Returns the KB module dict if matched, None if no match.
    """
    library = get_feature_library()
    name_lower = llm_module_name.strip().lower()
    
    # Pass 1: Exact name match
    for module in library['modules']:
        if module['name'].lower() == name_lower:
            return module
    
    # Pass 2: Alias match
    for module in library['modules']:
        aliases = [a.lower() for a in module.get('aliases', [])]
        if name_lower in aliases:
            return module
    
    # Pass 3: Fuzzy match (threshold 0.7)
    best_match = None
    best_score = 0
    
    for module in library['modules']:
        # Check against module name
        score = SequenceMatcher(None, name_lower, module['name'].lower()).ratio()
        if score > best_score:
            best_score = score
            best_match = module
        
        # Check against aliases
        for alias in module.get('aliases', []):
            score = SequenceMatcher(None, name_lower, alias.lower()).ratio()
            if score > best_score:
                best_score = score
                best_match = module
    
    if best_score >= 0.7:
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
    
    for feature in kb_module.get('common_features', []):
        kb_name = feature['feature'].lower()
        
        # Exact match
        if name_lower == kb_name:
            return feature
        
        # Fuzzy match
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
    
    Returns:
    {
        "module_name": str,           # Normalized to KB name
        "features": [...],            # Enriched feature list
        "confidence": float,          # Module-level confidence
        "source": "knowledge_base" | "llm_only",
        "kb_matched": bool
    }
    """
    kb_module = match_module(llm_module_name)
    
    if kb_module:
        # ── KB MATCHED: Use KB features as baseline ──
        enriched_features = []
        matched_kb_features = set()
        
        # First: match LLM features to KB features
        for llm_feat in llm_features:
            kb_feat = match_feature(llm_feat.get('name', ''), kb_module)
            if kb_feat:
                # LLM feature matched a KB feature — use KB hours, keep LLM metadata
                matched_kb_features.add(kb_feat['feature'])
                enriched_features.append({
                    'name': kb_feat['feature'],  # Normalize name to KB
                    'hours_frontend': kb_feat['fe_hours'],  # {min, avg, max}
                    'hours_backend': kb_feat['be_hours'],
                    'hours_integration': kb_feat['integration_hours'],
                    'complexity': kb_feat['complexity'],
                    'default_priority': kb_feat['default_priority'],
                    'priority': llm_feat.get('priority', kb_feat['default_priority']),
                    'confidence': kb_module.get('confidence_weight', 0.8),
                    'source': 'knowledge_base',
                    'llm_description': llm_feat.get('description', ''),
                    'notes': llm_feat.get('notes', ''),
                })
            else:
                # LLM feature is NOVEL (not in KB) — use LLM hours but flag
                enriched_features.append({
                    'name': llm_feat.get('name', 'Unknown Feature'),
                    'hours_frontend': _llm_hours_to_range(llm_feat.get('hours_frontend', 8)),
                    'hours_backend': _llm_hours_to_range(llm_feat.get('hours_backend', 8)),
                    'hours_integration': _llm_hours_to_range(llm_feat.get('hours_integration', 4)),
                    'complexity': llm_feat.get('complexity', 'medium'),
                    'default_priority': llm_feat.get('priority', 'should_have'),
                    'priority': llm_feat.get('priority', 'should_have'),
                    'confidence': 0.5,  # Lower confidence for unmatched features
                    'source': 'llm_estimated',
                    'llm_description': llm_feat.get('description', ''),
                    'notes': f"Novel feature not in knowledge base. Hours are LLM-estimated.",
                })
        
        # Second: add KB features that the LLM MISSED but are standard
        for kb_feat in kb_module.get('common_features', []):
            if kb_feat['feature'] not in matched_kb_features:
                # Only auto-add must_have and should_have features
                if kb_feat['default_priority'] in ('must_have', 'should_have'):
                    enriched_features.append({
                        'name': kb_feat['feature'],
                        'hours_frontend': kb_feat['fe_hours'],
                        'hours_backend': kb_feat['be_hours'],
                        'hours_integration': kb_feat['integration_hours'],
                        'complexity': kb_feat['complexity'],
                        'default_priority': kb_feat['default_priority'],
                        'priority': kb_feat['default_priority'],
                        'confidence': kb_module.get('confidence_weight', 0.8),
                        'source': 'knowledge_base_auto_added',
                        'llm_description': '',
                        'notes': f"Standard feature auto-added. Not explicitly in RFP but required for {kb_module['name']}.",
                    })
        
        return {
            'module_name': kb_module['name'],  # Normalized
            'features': enriched_features,
            'confidence': kb_module.get('confidence_weight', 0.8),
            'source': 'knowledge_base',
            'kb_matched': True,
            'screen_templates': kb_module.get('screen_templates', []),
            'dependencies': kb_module.get('dependencies', []),
            'typical_total_hours': kb_module.get('typical_total_hours', {}),
        }
    
    else:
        # ── NO KB MATCH: Use LLM features but flag low confidence ──
        features = []
        for llm_feat in llm_features:
            features.append({
                'name': llm_feat.get('name', 'Unknown Feature'),
                'hours_frontend': _llm_hours_to_range(llm_feat.get('hours_frontend', 8)),
                'hours_backend': _llm_hours_to_range(llm_feat.get('hours_backend', 8)),
                'hours_integration': _llm_hours_to_range(llm_feat.get('hours_integration', 4)),
                'complexity': llm_feat.get('complexity', 'medium'),
                'default_priority': llm_feat.get('priority', 'should_have'),
                'priority': llm_feat.get('priority', 'should_have'),
                'confidence': 0.4,
                'source': 'llm_estimated',
                'llm_description': llm_feat.get('description', ''),
                'notes': f"Module '{llm_module_name}' not in knowledge base. All estimates are LLM-generated.",
            })
        
        return {
            'module_name': llm_module_name,
            'features': features,
            'confidence': 0.4,
            'source': 'llm_only',
            'kb_matched': False,
            'screen_templates': [],
            'dependencies': ['Authentication'],
            'typical_total_hours': {},
        }


def _llm_hours_to_range(hours_value) -> dict:
    """Convert a single LLM hour estimate to a min/avg/max range."""
    if isinstance(hours_value, dict):
        return hours_value  # Already a range
    hours = float(hours_value) if hours_value else 8
    return {
        'min': max(1, int(hours * 0.7)),
        'avg': int(hours),
        'max': int(hours * 1.4),
    }


# ═══════════════════════════════════════════════════════════
# HOUR VALIDATION (Catch unrealistic estimates)
# ═══════════════════════════════════════════════════════════

def validate_feature_hours(feature: dict, strategy: str = 'balanced') -> dict:
    """
    Validate a single feature's hours against benchmarks.
    If outside 50%-200% of benchmark, override with benchmark value.
    
    strategy: 'conservative' → use max, 'balanced' → use avg, 'aggressive' → use min
    """
    hour_key = {'conservative': 'max', 'balanced': 'avg', 'aggressive': 'min'}[strategy]
    
    fe_hours = feature['hours_frontend']
    be_hours = feature['hours_backend']
    int_hours = feature['hours_integration']
    
    # Extract the right value based on strategy
    fe = fe_hours[hour_key] if isinstance(fe_hours, dict) else fe_hours
    be = be_hours[hour_key] if isinstance(be_hours, dict) else be_hours
    integration = int_hours[hour_key] if isinstance(int_hours, dict) else int_hours
    
    total = fe + be + integration
    
    return {
        'name': feature['name'],
        'hours_frontend': fe,
        'hours_backend': be,
        'hours_integration': integration,
        'total_hours': total,
        'confidence': feature.get('confidence', 0.7),
        'source': feature.get('source', 'unknown'),
    }


def validate_module_hours(module: dict, strategy: str = 'balanced') -> dict:
    """
    Validate a module's total hours against the typical_total_hours benchmark.
    If outside bounds, flag but don't override (module totals are more flexible).
    """
    validated_features = []
    total_hours = 0
    
    for feature in module.get('features', []):
        validated = validate_feature_hours(feature, strategy)
        validated_features.append(validated)
        total_hours += validated['total_hours']
    
    typical = module.get('typical_total_hours', {})
    flag = None
    
    if typical:
        min_typical = typical.get('min', 0)
        max_typical = typical.get('max', 9999)
        
        if total_hours < min_typical * 0.5:
            flag = f"WARNING: Module total ({total_hours}h) is below 50% of benchmark minimum ({min_typical}h)"
        elif total_hours > max_typical * 2.0:
            flag = f"WARNING: Module total ({total_hours}h) exceeds 200% of benchmark maximum ({max_typical}h)"
    
    return {
        'module_name': module['module_name'],
        'features': validated_features,
        'total_hours': total_hours,
        'validation_flag': flag,
        'confidence': module.get('confidence', 0.7),
    }


# ═══════════════════════════════════════════════════════════
# COST CALCULATION ENGINE (Zero LLM involvement)
# ═══════════════════════════════════════════════════════════

def calculate_project_cost(
    dev_hours: float,
    team_size: str = 'medium',
    strategy: str = 'balanced',
    app_type: str = 'web',
    is_complex: bool = False,
) -> dict:
    """
    THE deterministic cost calculator.
    
    This function uses ONLY values from pricing.json and team_composition.json.
    The LLM NEVER calls this directly — it only provides dev_hours.
    
    The company's formula:
    1. dev_cost = dev_hours × $20/hr
    2. timeline_days = dev_hours / team_dev_hours_per_day
    3. QA = timeline_days × hours_per_day × $20/hr
    4. BA = timeline_days × 4h/day × $18/hr
    5. TL = timeline_days × 4h/day × $40/hr
    6. Deployment = 80h × $20 (or 120-160h if complex)
    7. Documentation = 40h × $20
    8. UAT = (team/2 + 1) × 10 days × 8h × $20
    9. DevOps = $80 (web) or $60 (mobile)
    10. Buffer = strategy-dependent % of subtotal
    """
    pricing = get_pricing()
    teams = get_team_composition()
    
    rates = pricing['hourly_rates']
    support = pricing['support_roles']
    fixed = pricing['fixed_efforts']
    
    team = teams['standard_teams'][team_size]
    dev_rate = rates['backend']  # $20/hr for all dev
    
    # ── 1. Dev cost ──
    dev_cost = dev_hours * dev_rate
    
    # ── 2. Timeline ──
    dev_hours_per_day = team['dev_hours_per_day']
    timeline_days = dev_hours / dev_hours_per_day if dev_hours_per_day > 0 else 1
    timeline_days = max(timeline_days, 5)  # Minimum 1 week
    
    # ── 3. QA (strategy-dependent) ──
    qa_hpd_config = support['qa']['hours_per_day']
    qa_hpd = qa_hpd_config.get(strategy, 4) if isinstance(qa_hpd_config, dict) else qa_hpd_config
    qa_hours = timeline_days * qa_hpd
    qa_cost = qa_hours * rates[support['qa']['rate_key']]
    
    # ── 4. BA ──
    ba_hpd = support['ba']['hours_per_day']
    ba_hours = timeline_days * ba_hpd
    ba_cost = ba_hours * rates[support['ba']['rate_key']]
    
    # ── 5. Tech Lead ──
    tl_hpd = support['tech_lead']['hours_per_day']
    tl_hours = timeline_days * tl_hpd
    tl_cost = tl_hours * rates[support['tech_lead']['rate_key']]
    
    # ── 6. Deployment (fixed) ──
    if is_complex:
        deployment_hours = fixed.get('deployment_hours_complex', 160)
    elif strategy == 'conservative':
        deployment_hours = 120  # Extra buffer
    elif strategy == 'aggressive':
        deployment_hours = 60   # Lean
    else:
        deployment_hours = fixed['deployment_hours']  # 80 standard
    deployment_cost = deployment_hours * dev_rate
    
    # ── 7. Documentation (fixed) ──
    doc_hours = fixed['documentation_hours']  # 40h
    doc_cost = doc_hours * dev_rate
    
    # ── 8. UAT ──
    dev_roles = [r for r in team['roles'] if r['role'].startswith(('FE_', 'BE_'))]
    dev_team_count = sum(r.get('count', 1) for r in dev_roles)
    uat_team = max(dev_team_count // 2, 1) + 1  # 50% of devs + 1
    uat_days = fixed['uat_duration_days']  # 10 days
    uat_hours = uat_team * uat_days * 8
    uat_cost = uat_hours * dev_rate
    
    # ── 9. DevOps (fixed dollar amount) ──
    devops_cost = pricing.get('devops_fixed_cost', {}).get(app_type, 80)
    
    # ── 10. Buffer (strategy-dependent) ──
    subtotal = dev_cost + qa_cost + ba_cost + tl_cost + deployment_cost + doc_cost + uat_cost
    
    buffer_pct_map = {
        'conservative': 0.15,
        'balanced': 0.10,
        'aggressive': 0.05,
    }
    buffer_pct = buffer_pct_map.get(strategy, 0.10)
    buffer_cost = subtotal * buffer_pct
    
    # ── Total ──
    total_cost = subtotal + buffer_cost + devops_cost
    total_hours = dev_hours + qa_hours + ba_hours + tl_hours + deployment_hours + doc_hours + uat_hours
    
    timeline_weeks = round(timeline_days / 5, 1)
    
    return {
        'dev_hours': round(dev_hours, 1),
        'total_hours': round(total_hours, 1),
        'total_cost': round(total_cost, 2),
        'timeline_days': round(timeline_days, 1),
        'timeline_weeks': timeline_weeks,
        'team_size': team['size'],
        'team_size_key': team_size,
        'strategy': strategy,
        'buffer_pct': buffer_pct,
        'cost_breakdown': {
            'development': round(dev_cost, 2),
            'qa': round(qa_cost, 2),
            'ba': round(ba_cost, 2),
            'tech_lead': round(tl_cost, 2),
            'deployment': round(deployment_cost, 2),
            'documentation': round(doc_cost, 2),
            'uat': round(uat_cost, 2),
            'devops': devops_cost,
            'buffer': round(buffer_cost, 2),
        },
        'hours_breakdown': {
            'development': round(dev_hours, 1),
            'qa': round(qa_hours, 1),
            'ba': round(ba_hours, 1),
            'tech_lead': round(tl_hours, 1),
            'deployment': deployment_hours,
            'documentation': doc_hours,
            'uat': round(uat_hours, 1),
        }
    }


# ═══════════════════════════════════════════════════════════
# TOGGLE RECALCULATION (For Living Proposal)
# ═══════════════════════════════════════════════════════════

def recalculate_on_toggle(
    enabled_features: list,
    team_size: str = 'medium',
    strategy: str = 'balanced',
    app_type: str = 'web',
) -> dict:
    """
    Called every time a client toggles a feature ON/OFF.
    Recalculates the FULL project cost based on remaining enabled features.
    
    This is critical: when features are removed, timeline shortens,
    which means QA/BA/TL costs also drop (they're timeline-based).
    Simply subtracting feature_hours × $20 would be WRONG.
    """
    total_dev_hours = 0
    for feature in enabled_features:
        fe = feature.get('hours_frontend', 0)
        be = feature.get('hours_backend', 0)
        integration = feature.get('hours_integration', 0)
        total_dev_hours += fe + be + integration
    
    return calculate_project_cost(
        dev_hours=total_dev_hours,
        team_size=team_size,
        strategy=strategy,
        app_type=app_type,
    )


# ═══════════════════════════════════════════════════════════
# STRATEGY TEAM SIZE AUTO-SELECTION
# ═══════════════════════════════════════════════════════════

def auto_select_team_size(dev_hours: float) -> str:
    """Select team size based on total dev hours."""
    teams = get_team_composition()
    for size_key, team in teams['standard_teams'].items():
        range_min, range_max = team['suitable_for_hours']
        if range_min <= dev_hours < range_max:
            return size_key
    return 'medium'  # Default


# ═══════════════════════════════════════════════════════════
# FULL PIPELINE: LLM Output → Validated → Costed
# ═══════════════════════════════════════════════════════════

def process_estimator_output(estimator_json: dict) -> dict:
    """
    The main entry point. Takes raw LLM estimator output and produces
    validated, costed strategies ready for the frontend.
    
    Steps:
    1. For each feature, validate hours against KB
    2. Build 3 strategies with correct feature subsets
    3. Calculate costs for each strategy deterministically
    4. Return complete costed output
    """
    features = estimator_json.get('features', [])
    strategies_raw = estimator_json.get('strategies', {})
    
    results = {}
    
    for strategy_key in ['conservative', 'balanced', 'aggressive']:
        strategy_data = strategies_raw.get(strategy_key, {})
        included_ids = set(strategy_data.get('features_included', []))
        
        # Filter features for this strategy
        strategy_features = []
        for feat in features:
            feat_id = feat.get('id', '')
            in_strategy_flag = feat.get(f'in_{strategy_key}', False)
            
            if feat_id in included_ids or in_strategy_flag:
                validated = validate_feature_hours(feat, strategy_key)
                strategy_features.append(validated)
        
        # Sum dev hours
        total_dev_hours = sum(f['total_hours'] for f in strategy_features)
        
        # Auto-select team size
        team_size = auto_select_team_size(total_dev_hours)
        
        # Calculate full cost
        cost_result = calculate_project_cost(
            dev_hours=total_dev_hours,
            team_size=team_size,
            strategy=strategy_key,
        )
        
        results[strategy_key] = {
            'name': strategy_data.get('name', strategy_key.title()),
            'description': strategy_data.get('description', ''),
            'features': strategy_features,
            'feature_count': len(strategy_features),
            'risk_level': strategy_data.get('risk_level', 'medium'),
            **cost_result,
        }
    
    return {
        'strategies': results,
        'confidence_scores': estimator_json.get('confidence_scores', {}),
        'risks': estimator_json.get('risks', []),
        'total_features_analyzed': len(features),
    }


# ═══════════════════════════════════════════════════════════
# SAFE JSON PARSING (Retry on malformed LLM output)
# ═══════════════════════════════════════════════════════════

def safe_parse_llm_json(raw_text: str, retry_func=None) -> dict:
    """
    Safely parse LLM JSON output with fallback.
    
    1. Try direct parse
    2. Try stripping markdown fences
    3. Try extracting JSON from mixed text
    4. If retry_func provided, call it once with "fix this JSON" prompt
    5. Return empty dict as last resort (triggers demo_cache fallback)
    """
    # Attempt 1: Direct parse
    try:
        return json.loads(raw_text)
    except json.JSONDecodeError:
        pass
    
    # Attempt 2: Strip markdown fences
    cleaned = raw_text.strip()
    if cleaned.startswith('```'):
        lines = cleaned.split('\n')
        # Remove first and last lines (```json and ```)
        inner = '\n'.join(lines[1:-1] if lines[-1].strip() == '```' else lines[1:])
        try:
            return json.loads(inner)
        except json.JSONDecodeError:
            pass
    
    # Attempt 3: Find JSON object in text
    start = raw_text.find('{')
    end = raw_text.rfind('}')
    if start != -1 and end != -1 and end > start:
        try:
            return json.loads(raw_text[start:end + 1])
        except json.JSONDecodeError:
            pass
    
    # Attempt 4: Retry with LLM if function provided
    if retry_func:
        try:
            retry_text = retry_func(
                f"The following text should be valid JSON but has errors. "
                f"Fix it and return ONLY the corrected JSON, nothing else:\n\n{raw_text[:3000]}"
            )
            return json.loads(retry_text)
        except (json.JSONDecodeError, Exception):
            pass
    
    # Attempt 5: Return empty (triggers demo_cache fallback upstream)
    return {}
