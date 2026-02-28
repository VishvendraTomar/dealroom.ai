# Phase 1: Core Enhancements

## Overview
Phase 1 focuses on foundational improvements: client-based schema, enhanced proposal format with case studies and budget analysis, and agent prompt optimization.

## Current State (as of latest review)

### What's Implemented ✅
- Core War Room with 3 agents (analyst, architect, estimator)
- Agent orchestrator with SSE streaming
- Living Proposal with feature toggles
- Dependency engine for feature cascading
- Analytics dashboard, Discussion AI, WebSocket sync

### What's Pending (Phase 1)
- Client-based schema (proposals grouped by client)
- Case study knowledge base (`/api/knowledge/case_studies/` is empty)
- Budget compromise analysis service
- Agent prompt enhancements

---

## TODO Checklist

### 1. Database Schema Changes
- [ ] Add `Client` table for grouping proposals
- [ ] Add `CaseStudy` table for knowledge base
- [ ] Update `Proposal` table with `client_id` foreign key
- [ ] Recreate SQLite database with new schema

### 2. Enhanced Proposal Format
- [ ] Create `/api/services/case_study_matcher.py`
- [ ] Create `/api/services/budget_analyzer.py`
- [ ] Populate `/api/knowledge/case_studies/` directory
- [ ] Update `/api/routes/strategies.py` to include case studies and budget scenarios
- [ ] Add key factors listing to proposal output

### 3. Agent Prompt Optimization
- [ ] Rewrite `/api/prompts/analyst.txt` with better structure
- [ ] Rewrite `/api/prompts/architect.txt` with complexity ratings
- [ ] Rewrite `/api/prompts/estimator.txt` with guidelines and assumptions

### 4. Client Management Routes
- [ ] Create `/api/routes/clients.py` for basic CRUD
- [ ] Update `/api/routes/upload.py` to optionally link to client

---

## 1. Database Schema Changes

### 1.1 New Client Table
```python
# /api/models/database.py
class Client(Base):
    __tablename__ = "clients"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    domain = Column(String)  # healthcare, fintech, ecommerce
    intel = Column(JSON, default=dict)  # competitive intelligence
    created_at = Column(DateTime, default=utcnow)
```

### 1.2 New CaseStudy Table
```python
class CaseStudy(Base):
    __tablename__ = "case_studies"
    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    domain = Column(String, nullable=False)
    client_type = Column(String)  # startup, enterprise, agency
    summary = Column(Text, nullable=False)
    challenges = Column(JSON, default=list)
    solutions = Column(JSON, default=list)
    outcomes = Column(JSON, default=list)
    tech_stack = Column(JSON, default=list)
    timeline_weeks = Column(Integer)
    budget_range = Column(String)
    source_file = Column(String)  # PDF filename if uploaded
    created_at = Column(DateTime, default=utcnow)
```

### 1.3 Update Proposal Table
```python
# Add to existing Proposal
client_id = Column(String, ForeignKey("clients.id"), nullable=True)
```

---

## 2. Enhanced Proposal Format

### 2.1 Case Study Matching Service
```python
# /api/services/case_study_matcher.py

async def find_relevant_case_studies(
    modules: list[dict],
    domain: str,
    tech_stack: dict,
    limit: int = 3
) -> list[dict]:
    """Find case studies matching proposal context.

    Matching criteria:
    - Domain similarity (healthcare, fintech, etc.)
    - Tech stack overlap
    - Module/feature similarity
    """

async def generate_case_study_summary(
    case_study: dict,
    proposal_context: dict
) -> str:
    """LLM call to generate a contextual summary connecting
    the case study to the current proposal."""
```

### 2.2 Budget Compromise Analysis
```python
# /api/services/budget_analyzer.py

async def analyze_budget_compromises(
    feature_tree: list[dict],
    strategies: dict
) -> dict:
    """Generate budget scenarios with pros/cons.

    Output format:
    {
        "scenarios": [
            {
                "budget": 150000,
                "removed_features": ["FEAT-005", "FEAT-008"],
                "pros": ["Faster MVP", "Lower initial risk"],
                "cons": ["Manual workflows", "No real-time updates"],
                "risk_assessment": "Medium - core functionality preserved"
            }
        ]
    }
    """
```

### 2.3 Enhanced living_proposal_data Structure
```json
{
  "strategy_key": "balanced",
  "strategy": {...},
  "feature_tree": [...],
  "totals": {...},
  "prototype_config": {...},
  "confidence_scores": {...},

  "case_studies": [
    {
      "id": "cs-001",
      "title": "Healthcare Platform for Regional Hospital",
      "relevance_summary": "Similar HIPAA requirements and patient portal scope...",
      "outcomes": ["40% reduction in no-shows", "HIPAA certified in 6 weeks"],
      "budget": "$180,000"
    }
  ],

  "budget_scenarios": [
    {
      "budget": 150000,
      "removed_features": ["FEAT-005", "FEAT-008"],
      "pros": ["Faster time to market", "Lower initial risk"],
      "cons": ["Manual workflows for X", "No real-time updates"],
      "risk_assessment": "Medium - core functionality preserved"
    },
    {
      "budget": 120000,
      "removed_features": ["FEAT-005", "FEAT-008", "FEAT-012"],
      "pros": ["Minimum viable product", "Quick market validation"],
      "cons": ["Limited feature set", "Higher manual overhead"],
      "risk_assessment": "High - may require Phase 2 investment"
    }
  ],

  "key_factors": [
    {
      "category": "Technical",
      "factors": ["HIPAA compliance required", "Real-time sync needed", "Mobile-first design"]
    },
    {
      "category": "Business",
      "factors": ["6-month deadline", "Integration with Epic EHR", "Multi-tenant architecture"]
    },
    {
      "category": "Risk",
      "factors": ["Third-party API dependency", "Data migration complexity", "Regulatory approval timeline"]
    }
  ]
}
```

### 2.4 Knowledge Base Structure
```
/api/knowledge/
├── case_studies/
│   ├── healthcare_001.json
│   ├── healthcare_002.json
│   ├── fintech_001.json
│   ├── ecommerce_001.json
│   └── saas_001.json
└── pricing_rules.json
```

**Case Study JSON Format:**
```json
{
  "id": "healthcare_001",
  "title": "Patient Portal for Regional Healthcare Network",
  "domain": "healthcare",
  "client_type": "enterprise",
  "summary": "Built a HIPAA-compliant patient portal enabling 50,000+ patients to manage appointments, view records, and communicate with providers.",
  "challenges": [
    "Integration with Epic EHR system",
    "Real-time appointment sync across 12 facilities",
    "HIPAA certification requirements",
    "Legacy data migration from paper records"
  ],
  "solutions": [
    "HL7 FHIR API integration layer for Epic connectivity",
    "Event-driven architecture using AWS EventBridge for real-time sync",
    "Security-first design with end-to-end encryption and comprehensive audit logging",
    "Phased data migration with validation checkpoints"
  ],
  "outcomes": [
    {"metric": "Patient adoption rate", "value": "78%", "timeframe": "6 months"},
    {"metric": "Appointment no-shows", "value": "-40%", "timeframe": "3 months"},
    {"metric": "Call center volume", "value": "-35%", "timeframe": "4 months"},
    {"metric": "HIPAA certification", "value": "Achieved", "timeframe": "6 weeks"}
  ],
  "tech_stack": ["React Native", "Node.js", "PostgreSQL", "AWS", "Redis"],
  "timeline_weeks": 24,
  "budget_range": "150k-200k",
  "team_size": 8
}
```

---

## 3. Agent Prompt Optimization

**Current State:** All three prompts exist and are functional. They need targeted enhancements (not full rewrites).

### 3.1 Analyst Prompt (`/api/prompts/analyst.txt`) - Currently 1,052 bytes

**What's Already There:**
- ✅ Requirement extraction with IDs
- ✅ Compliance detection (HIPAA, GDPR, SOC2, etc.)
- ✅ Ambiguity flagging with severity
- ✅ Risk identification with page references
- ✅ Budget/timeline signal analysis

**What Needs to be Added:**
- ❌ Confidence scoring per requirement category

**Output Structure:**
```json
{
  "requirements": [
    {
      "id": "REQ-001",
      "description": "User authentication with SSO support",
      "type": "functional",
      "category": "authentication",
      "page": 3,
      "priority_hint": "must",
      "implicit": false,
      "notes": "Mentions Okta integration specifically"
    }
  ],
  "compliance_needs": [
    {
      "standard": "HIPAA",
      "requirements": ["PHI encryption", "Audit logging", "Access controls"],
      "page_refs": [5, 12]
    }
  ],
  "ambiguities": [
    {
      "id": "AMB-001",
      "quote": "system should support multiple users",
      "page": 7,
      "severity": "high",
      "question": "What is the expected concurrent user count?",
      "options": ["< 100 users", "100-1000 users", "1000+ users"],
      "impact": "Affects architecture and hosting costs"
    }
  ],
  "risks": [
    {
      "id": "RISK-001",
      "type": "timeline",
      "severity": "high",
      "description": "6-week deadline for HIPAA compliance is aggressive",
      "page": 2,
      "mitigation": "Recommend security-first development approach from day 1"
    }
  ],
  "budget_signals": {
    "detected": true,
    "indicators": ["ROI mentioned 3 times", "cost-effective language"],
    "notes": "Client appears budget-conscious, emphasizes value"
  },
  "timeline_signals": {
    "detected": true,
    "indicators": ["Q2 launch deadline", "MVP mentioned"],
    "notes": "Hard deadline suggested, phased approach may be needed"
  },
  "summary": "Healthcare patient portal with HIPAA requirements, 6-month timeline, budget-conscious client emphasizing ROI."
}
```

### 3.2 Architect Prompt (`/api/prompts/architect.txt`) - Currently 1,225 bytes

**What's Already There:**
- ✅ Tech stack selection with reasoning
- ✅ Module breakdown with features
- ✅ Prototype mapping to screen templates
- ✅ Locked/unlocked feature distinction

**What Needs to be Added:**
- ❌ Complexity ratings (simple/medium/complex) per module
- ❌ Phase recommendations (MVP/Phase2/Phase3)
- ❌ Feature dependencies array

**Output Structure:**
```json
{
  "tech_stack": {
    "frontend": "React Native",
    "backend": "Node.js with Express",
    "database": "PostgreSQL with Redis caching",
    "infrastructure": "AWS (ECS, RDS, ElastiCache)",
    "auth": "Auth0",
    "payments": "Stripe",
    "reasoning": "React Native enables single codebase for iOS/Android. Node.js aligns with team expertise. PostgreSQL handles relational data well for healthcare compliance."
  },
  "modules": [
    {
      "id": "MOD-001",
      "name": "Authentication",
      "description": "User login, registration, and session management",
      "features": [
        {
          "id": "FEAT-001",
          "name": "Email/Password Login",
          "description": "Standard email and password authentication",
          "locked": true,
          "dependencies": [],
          "complexity": "simple"
        },
        {
          "id": "FEAT-002",
          "name": "SSO Integration",
          "description": "Okta/SAML single sign-on",
          "locked": false,
          "dependencies": ["FEAT-001"],
          "complexity": "complex"
        }
      ]
    }
  ],
  "prototype_mapping": [
    {
      "module_id": "MOD-001",
      "screen_template": "login_screen",
      "props": {"title": "Welcome Back", "show_social": true}
    }
  ],
  "phase_recommendations": {
    "mvp": {
      "modules": ["MOD-001", "MOD-002", "MOD-003"],
      "timeline": "8 weeks",
      "rationale": "Core functionality for initial user validation"
    },
    "phase2": {
      "modules": ["MOD-004", "MOD-005"],
      "timeline": "6 weeks",
      "rationale": "Enhanced features based on MVP feedback"
    }
  },
  "architecture_notes": "Microservices-ready monolith for MVP, with clear service boundaries for future extraction. API-first design enables future web expansion."
}
```

### 3.3 Estimator Prompt (`/api/prompts/estimator.txt`) - Currently 1,848 bytes

**What's Already There:**
- ✅ Pricing rules ($80/hr FE, $90/hr BE, 20% QA, 15% PM, 10% buffer)
- ✅ Three strategy profiles (conservative/balanced/aggressive)
- ✅ Confidence scores object with 5 dimensions
- ✅ Feature estimates with hours breakdown

**What Needs to be Added:**
- ❌ Team composition breakdown (e.g., "2 FE, 3 BE, 1 QA, 1 PM")
- ❌ Per-feature hours_qa field for transparency
- ❌ Impact assessment for feature cuts

**Output Structure:**
```json
{
  "feature_estimates": [
    {
      "module_id": "MOD-001",
      "module_name": "Authentication",
      "features": [
        {
          "feature_id": "FEAT-001",
          "name": "Email/Password Login",
          "hours_frontend": 16,
          "hours_backend": 24,
          "priority": "must",
          "complexity_notes": "Standard implementation",
          "assumptions": ["Using Auth0 SDK", "Email templates provided"]
        }
      ],
      "subtotal_hours": 40
    }
  ],
  "strategies": {
    "conservative": {
      "name": "Conservative",
      "description": "Core features only with extended timeline for thorough testing",
      "total_cost": 89000,
      "timeline_weeks": 14,
      "team_size": 4,
      "team_composition": {
        "frontend": 1,
        "backend": 1.5,
        "qa": 1,
        "pm": 0.5
      },
      "features_included": ["FEAT-001", "FEAT-003", "FEAT-005"],
      "features_excluded": ["FEAT-002", "FEAT-004", "FEAT-006"],
      "risk_level": "low",
      "ideal_for": "Clients prioritizing stability and compliance"
    },
    "balanced": {
      "name": "Balanced (Recommended)",
      "description": "Optimal feature set with manageable risk",
      "total_cost": 142000,
      "timeline_weeks": 12,
      "team_size": 5,
      "team_composition": {
        "frontend": 1.5,
        "backend": 2,
        "qa": 1,
        "pm": 0.5
      },
      "features_included": ["FEAT-001", "FEAT-002", "FEAT-003", "FEAT-004", "FEAT-005"],
      "features_excluded": ["FEAT-006"],
      "risk_level": "medium",
      "ideal_for": "Most clients seeking good ROI balance"
    },
    "aggressive": {
      "name": "Aggressive",
      "description": "All features with compressed timeline",
      "total_cost": 178000,
      "timeline_weeks": 10,
      "team_size": 7,
      "team_composition": {
        "frontend": 2,
        "backend": 3,
        "qa": 1.5,
        "pm": 0.5
      },
      "features_included": ["FEAT-001", "FEAT-002", "FEAT-003", "FEAT-004", "FEAT-005", "FEAT-006"],
      "features_excluded": [],
      "risk_level": "high",
      "ideal_for": "Time-sensitive projects with flexible budget"
    }
  },
  "confidence_scores": {
    "requirements": 0.85,
    "tech_stack": 0.90,
    "estimates": 0.75,
    "timeline": 0.70,
    "overall": 0.80,
    "notes": "Lower timeline confidence due to third-party API integration uncertainty"
  },
  "key_assumptions": [
    "Client provides API documentation within week 1",
    "Test environment available by week 2",
    "No scope changes after sprint 3"
  ],
  "risks_to_estimates": [
    {
      "risk": "EHR integration delays",
      "impact": "+3 weeks, +$25k",
      "probability": "medium",
      "mitigation": "Early POC sprint for integration validation"
    }
  ]
}
```

---

## 4. Client Management Routes

### 4.1 New Routes File
```python
# /api/routes/clients.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import Client, Proposal, get_db
from models.schemas import CreateClientRequest, UpdateClientRequest, ClientResponse

router = APIRouter()


@router.post("/api/clients", response_model=ClientResponse)
async def create_client(
    body: CreateClientRequest,
    db: AsyncSession = Depends(get_db)
):
    """Create a new client for grouping proposals."""
    client = Client(name=body.name, domain=body.domain)
    db.add(client)
    await db.commit()
    await db.refresh(client)
    return client


@router.get("/api/clients")
async def list_clients(db: AsyncSession = Depends(get_db)):
    """List all clients with proposal counts."""
    stmt = select(Client).order_by(Client.created_at.desc())
    result = await db.execute(stmt)
    clients = result.scalars().all()
    return {"clients": clients}


@router.get("/api/clients/{client_id}")
async def get_client(
    client_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get client with all proposals."""
    stmt = select(Client).where(Client.id == client_id)
    result = await db.execute(stmt)
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Get proposals
    stmt = select(Proposal).where(Proposal.client_id == client_id)
    result = await db.execute(stmt)
    proposals = result.scalars().all()

    return {"client": client, "proposals": proposals}


@router.patch("/api/clients/{client_id}")
async def update_client(
    client_id: str,
    body: UpdateClientRequest,
    db: AsyncSession = Depends(get_db)
):
    """Update client details."""
    stmt = select(Client).where(Client.id == client_id)
    result = await db.execute(stmt)
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    if body.name is not None:
        client.name = body.name
    if body.domain is not None:
        client.domain = body.domain
    if body.intel is not None:
        client.intel = body.intel

    await db.commit()
    return {"status": "updated", "client": client}
```

### 4.2 New Request Schemas
```python
# Add to /api/models/schemas.py

class CreateClientRequest(BaseModel):
    name: str
    domain: str | None = None


class UpdateClientRequest(BaseModel):
    name: str | None = None
    domain: str | None = None
    intel: dict | None = None


class ClientResponse(BaseModel):
    id: str
    name: str
    domain: str | None
    created_at: datetime

    class Config:
        from_attributes = True
```

---

## 5. Critical Files to Modify

| File | Status | Changes |
|------|--------|---------|
| `/api/models/database.py` | Modify | Add Client, CaseStudy tables; add client_id to Proposal |
| `/api/models/schemas.py` | Modify | Add CreateClientRequest, UpdateClientRequest, ClientResponse, CaseStudyResponse |
| `/api/routes/clients.py` | **New** | Client CRUD routes |
| `/api/main.py` | Modify | Register clients router |
| `/api/routes/strategies.py` | Modify | Include case studies and budget scenarios in output |
| `/api/routes/upload.py` | Modify | Add optional client_id parameter |
| `/api/services/case_study_matcher.py` | **New** | Service for matching case studies to proposals |
| `/api/services/budget_analyzer.py` | **New** | Service for budget scenarios with pros/cons |
| `/api/prompts/analyst.txt` | Modify | Add confidence scoring per requirement |
| `/api/prompts/architect.txt` | Modify | Add complexity ratings, phase recommendations, dependencies |
| `/api/prompts/estimator.txt` | Modify | Add team composition breakdown, hours_qa per feature |
| `/api/knowledge/case_studies/*.json` | **New** | 3-5 sample case study JSON files

---

## 6. Implementation Sequence

1. **Database Setup**
   - Update `/api/models/database.py`
   - Add schemas to `/api/models/schemas.py`
   - Delete and recreate SQLite database

2. **Client Management**
   - Create `/api/routes/clients.py`
   - Register router in `/api/main.py`
   - Update `/api/routes/upload.py` to accept client_id

3. **Knowledge Base**
   - Create `/api/knowledge/case_studies/` directory
   - Add 3-5 sample case study JSON files
   - Create `/api/services/case_study_matcher.py`

4. **Budget Analysis**
   - Create `/api/services/budget_analyzer.py`
   - Integrate into strategies route

5. **Enhanced Proposal Output**
   - Update `/api/routes/strategies.py` generate-living endpoint
   - Add case_studies, budget_scenarios, key_factors to output

6. **Prompt Optimization**
   - Rewrite `/api/prompts/analyst.txt`
   - Rewrite `/api/prompts/architect.txt`
   - Rewrite `/api/prompts/estimator.txt`

7. **Testing**
   - Test full flow with sample RFP
   - Verify case study matching
   - Verify budget scenarios generation
