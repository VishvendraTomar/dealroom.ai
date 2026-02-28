# Estimation Pipeline — Integration Guide
# How Prompts + Validator + Calculation Engine Work Together

## The Problem We're Solving

The LLM was producing 1-2 features per strategy, all strategies had similar costs ($8K/$7K/$7K), and fuzzy matching between LLM feature names and the knowledge base was failing silently.

## The Fix: 3-Layer Architecture

```
LAYER 1: LLM (Judgment)          LAYER 2: Validator (Guardrails)     LAYER 3: Engine (Math)
─────────────────────────         ──────────────────────────────      ─────────────────────────
analyst.txt prompt                estimation_validator.py              calculate_project_cost()
  → Extracts requirements           → match_module()                    → dev_cost = hours × $20
  → Classifies MoSCoW               → enrich_module_features()         → QA = days × 4h × $20
  → Detects compliance               → validate_feature_hours()        → BA = days × 4h × $18
                                                                        → TL = days × 4h × $40
architect.txt prompt              safe_parse_llm_json()                 → Deployment = 80h × $20
  → Designs tech stack               → Retry malformed JSON             → UAT = team/2 × 10d
  → Enriches feature list             → Extract from markdown            → Buffer = 10%
  → Maps to screen templates          → Fallback to demo_cache
                                                                      recalculate_on_toggle()
estimator.txt prompt              process_estimator_output()             → Full recalc on toggle
  → Estimates hours per feature       → Validate all features            → Timeline-based costs
  → Generates 3 strategies            → Override unrealistic hours        → Not just hours × $20
  → Assigns confidence scores         → Calculate costs deterministic
```

## How to Wire It Into Your Backend

### Step 1: In your orchestrator (LangGraph state machine)

```python
from services.estimation_validator import (
    enrich_module_features,
    process_estimator_output,
    safe_parse_llm_json,
    recalculate_on_toggle,
)

# After Analyst agent runs:
analyst_raw = call_llm(analyst_prompt, rfp_text)
analyst_output = safe_parse_llm_json(analyst_raw, retry_func=call_llm_fix)

# After Architect agent runs:
architect_raw = call_llm(architect_prompt, analyst_output)
architect_output = safe_parse_llm_json(architect_raw, retry_func=call_llm_fix)

# CRITICAL: Enrich features through knowledge base BEFORE estimator
enriched_modules = []
for module in architect_output.get('modules', []):
    enriched = enrich_module_features(
        llm_module_name=module['name'],
        llm_features=module.get('features', [])
    )
    enriched_modules.append(enriched)

# Inject enriched features into estimator context
architect_output['modules'] = enriched_modules

# After Estimator agent runs:
estimator_raw = call_llm(estimator_prompt, architect_output)
estimator_output = safe_parse_llm_json(estimator_raw, retry_func=call_llm_fix)

# CRITICAL: All costs calculated by engine, not LLM
final_output = process_estimator_output(estimator_output)
```

### Step 2: In your Living Proposal toggle endpoint

```python
# POST /api/p/{slug}/toggle
@router.post("/api/p/{slug}/toggle")
async def toggle_feature(slug: str, body: ToggleRequest):
    proposal = get_proposal(slug)
    
    # Toggle the feature
    toggle_feature_state(proposal, body.feature_id, body.enabled)
    
    # Get all currently enabled features
    enabled = [f for f in proposal.features if f['enabled']]
    
    # FULL recalculation (not just hours × $20)
    new_totals = recalculate_on_toggle(
        enabled_features=enabled,
        team_size=proposal.team_size,
        strategy=proposal.strategy,
        app_type=proposal.app_type,
    )
    
    # Update proposal
    proposal.totals = new_totals
    save_proposal(proposal)
    
    return new_totals
```

### Step 3: Prompt file placement

```
api/
├── prompts/
│   ├── analyst.txt         ← Copy from analyst.txt
│   ├── architect.txt       ← Copy from architect.txt
│   └── estimator.txt       ← Copy from estimator.txt
├── services/
│   ├── estimation_validator.py  ← Copy from estimation_validator.py
│   ├── agents/
│   │   ├── orchestrator.py      ← Wire enrichment + validation here
│   │   ├── analyst.py           ← Load analyst.txt, fill {{RFP_TEXT}}
│   │   ├── architect.py         ← Load architect.txt, fill {{ANALYST_OUTPUT}}
│   │   └── estimator.py         ← Load estimator.txt, fill {{ARCHITECT_OUTPUT}}
│   └── ...
└── knowledge/
    ├── rules/
    │   ├── pricing.json
    │   ├── team_composition.json
    │   └── ...
    └── patterns/
        ├── feature_library.json
        └── dependency_map.json
```

## What Each Prompt Does Differently From Before

### analyst.txt
- Forces EXACT module names matching the 14 knowledge base modules
- Requires minimum 5 modules and 20 features (prevents under-extraction)
- Enforces priority distribution (not >70% must_have)
- Self-check checklist before outputting

### architect.txt
- ENRICHES the Analyst's output (adds standard features the RFP missed)
- Maps every feature to screen templates (for prototype generation)
- Tags features as "rfp_extracted" vs "architect_inferred" (transparency)
- Uses ONLY the company's tech stack (no hallucinated technologies)

### estimator.txt
- Contains the FULL benchmark table inline (LLM sees the ranges while estimating)
- Generates 3 strategies with DIFFERENT SCOPES (not just different hours)
  - Conservative: must_have only + max hours + 15% buffer
  - Balanced: must_have + should_have + avg hours + 10% buffer
  - Aggressive: all features + min hours + 5% buffer
- Requires feature IDs and in_conservative/in_balanced/in_aggressive flags

### estimation_validator.py
- Module matching: exact → alias → fuzzy (0.7 threshold)
- Feature enrichment: KB features as baseline, LLM supplements
- Hour validation: flags estimates outside 50%-200% of benchmark
- Cost calculation: 100% deterministic, LLM never touches dollars
- Toggle recalculation: full formula (timeline-based costs change too)
- Safe JSON parsing: 5-level fallback chain

## Expected Results After Implementation

For a typical RFP (healthcare scheduling app):

| Metric | Before (Broken) | After (Fixed) |
|--------|-----------------|---------------|
| Features detected | 1-2 per strategy | 25-45 total |
| Conservative features | 1 | 15-18 (must_have only) |
| Balanced features | 2 | 25-30 (must + should) |
| Aggressive features | 2 | 35-45 (all) |
| Conservative cost | ~$8K | ~$15-22K |
| Balanced cost | ~$7K | ~$22-32K |
| Aggressive cost | ~$7K | ~$28-42K |
| Cost spread | $1K (meaningless) | $10-20K (meaningful) |
| KB match rate | ~10% | ~70-80% |

## Quick Test

After wiring everything in, run this sanity check:

```python
# Test the enrichment pipeline
from services.estimation_validator import enrich_module_features

result = enrich_module_features("Authentication", [
    {"name": "Login", "hours_frontend": 5, "hours_backend": 8}
])

print(f"Module: {result['module_name']}")  # Should be "Authentication"
print(f"Features: {len(result['features'])}")  # Should be 4-6 (KB adds standard ones)
print(f"KB matched: {result['kb_matched']}")  # Should be True
print(f"Confidence: {result['confidence']}")  # Should be 0.9

for f in result['features']:
    print(f"  {f['name']} ({f['source']}): FE={f['hours_frontend']}")
```

Expected output:
```
Module: Authentication
Features: 5
KB matched: True
Confidence: 0.9
  Email/Password Login (knowledge_base): FE={'min': 5, 'avg': 8, 'max': 12}
  Forgot Password (knowledge_base_auto_added): FE={'min': 3, 'avg': 4, 'max': 7}
  Phone/OTP Login (knowledge_base_auto_added): FE={'min': 3, 'avg': 4, 'max': 7}
  Social Login (Google/Apple) (knowledge_base_auto_added): FE={'min': 3, 'avg': 5, 'max': 8}
  Two-Factor Authentication (knowledge_base_auto_added): FE={'min': 4, 'avg': 6, 'max': 10}
```

The LLM said "Login" with 5h frontend. The validator matched it to "Email/Password Login" from KB, used the KB range (5-12h), and auto-added 4 more standard auth features the LLM missed.

That's the difference between $8K and $22K in the final estimate.
