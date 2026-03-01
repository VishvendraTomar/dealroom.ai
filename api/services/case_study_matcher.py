"""Service for matching relevant case studies to proposals."""

import json
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from config import API_DIR
from models.database import CaseStudy, async_session
from services.agents._llm import call_llm

CASE_STUDIES_DIR = API_DIR / "knowledge" / "case_studies"


async def find_relevant_case_studies(
    modules: list[dict],
    domain: str | None,
    tech_stack: dict,
    db: AsyncSession | None = None,
    limit: int = 3,
) -> list[dict]:
    """Find case studies matching proposal context.

    Matching criteria:
    - Domain similarity (healthcare, fintech, etc.)
    - Tech stack overlap
    - Module/feature similarity

    Args:
        modules: List of modules from architect output
        domain: Detected domain (healthcare, fintech, ecommerce, etc.)
        tech_stack: Tech stack dict from architect output
        db: Optional database session (if None, uses async_session)
        limit: Maximum number of case studies to return

    Returns:
        List of matched case studies with relevance scores
    """
    case_studies = []

    # 1. Load from database
    if db:
        stmt = select(CaseStudy)
        if domain:
            stmt = stmt.where(CaseStudy.domain == domain)
        result = await db.execute(stmt)
        db_case_studies = result.scalars().all()
        case_studies.extend([_case_study_to_dict(cs) for cs in db_case_studies])
    else:
        async with async_session() as session:
            stmt = select(CaseStudy)
            if domain:
                stmt = stmt.where(CaseStudy.domain == domain)
            result = await session.execute(stmt)
            db_case_studies = result.scalars().all()
            case_studies.extend([_case_study_to_dict(cs) for cs in db_case_studies])

    # 2. Load from JSON files in knowledge base
    if CASE_STUDIES_DIR.exists():
        for json_file in CASE_STUDIES_DIR.glob("*.json"):
            try:
                data = json.loads(json_file.read_text())
                # Filter by domain if specified
                if domain and data.get("domain") != domain:
                    continue
                case_studies.append(data)
            except (json.JSONDecodeError, IOError):
                continue

    if not case_studies:
        return []

    # 3. Score and rank case studies
    scored = []
    module_names = [m.get("name", "").lower() for m in modules]
    module_features = []
    for m in modules:
        for f in m.get("features", []):
            module_features.append(f.get("name", "").lower())

    tech_stack_values = [
        str(v).lower() for v in tech_stack.values() if v and isinstance(v, str)
    ]

    for cs in case_studies:
        score = 0

        # Domain match (highest weight)
        if domain and cs.get("domain", "").lower() == domain.lower():
            score += 10

        # Tech stack overlap
        cs_tech = [t.lower() for t in cs.get("tech_stack", [])]
        tech_overlap = len(set(cs_tech) & set(tech_stack_values))
        score += tech_overlap * 3

        # Key features keyword overlap
        cs_key_features = " ".join(cs.get("key_features", [])).lower()
        for feat in module_features:
            if feat and feat in cs_key_features:
                score += 2

        # Challenge/solution keyword matching with modules
        cs_challenges = " ".join(cs.get("challenges", [])).lower()
        cs_solutions = " ".join(cs.get("solutions", [])).lower()
        cs_text = f"{cs.get('title', '')} {cs.get('summary', '')} {cs_challenges} {cs_solutions} {cs_key_features}".lower()

        for name in module_names:
            if name and name in cs_text:
                score += 2
        for feat in module_features:
            if feat and feat in cs_text:
                score += 1

        scored.append((score, cs))

    # Sort by score descending
    scored.sort(key=lambda x: x[0], reverse=True)

    return [cs for _, cs in scored[:limit]]


async def generate_case_study_summary(
    case_study: dict,
    proposal_context: dict,
) -> str:
    """Generate a contextual summary connecting case study to current proposal.

    Uses LLM to create a relevance summary explaining why this case study
    is relevant to the current proposal. Focuses on features and technical
    capabilities — no client-identifying information.
    """
    system_prompt = """You are a presales consultant. Given a past project case study and a current proposal context,
write a brief (2-3 sentences) relevance summary explaining why this case study is relevant.
Focus on specific similarities: similar features, tech requirements, compliance needs, or architectural patterns.
Do NOT mention any client names, company names, or client-identifying details.
Be concrete and specific, not generic."""

    key_features = case_study.get("key_features", [])
    features_str = ", ".join(key_features[:4]) if key_features else "N/A"

    user_prompt = f"""Case Study:
Title: {case_study.get('title', 'N/A')}
Domain: {case_study.get('domain', 'N/A')}
Summary: {case_study.get('summary', 'N/A')}
Challenges: {', '.join(case_study.get('challenges', [])[:3])}
Key Features: {features_str}

Current Proposal Context:
Domain: {proposal_context.get('domain', 'N/A')}
Modules: {', '.join(m.get('name', '') for m in proposal_context.get('modules', [])[:5])}
Tech Stack: {json.dumps(proposal_context.get('tech_stack', {}))}
Compliance: {', '.join(proposal_context.get('compliance_needs', []))}

Write a relevance summary (2-3 sentences):"""

    try:
        response = await call_llm(system_prompt, user_prompt)
        return response.strip()
    except Exception as exc:
        logger.warning("Case study summary generation failed: %s", exc)
        # Fallback to simple summary
        return f"Similar {case_study.get('domain', '')} project with comparable technical requirements."


async def get_case_studies_for_proposal(
    analyst_result: dict,
    architect_result: dict,
    limit: int = 3,
) -> list[dict]:
    """Get relevant case studies with summaries for a proposal.

    This is the main entry point for adding case studies to a proposal.
    """
    # Extract context
    domain = _detect_domain(analyst_result)
    modules = architect_result.get("modules", [])
    tech_stack = architect_result.get("tech_stack", {})

    # Find matches
    case_studies = await find_relevant_case_studies(
        modules=modules,
        domain=domain,
        tech_stack=tech_stack,
        limit=limit,
    )

    if not case_studies:
        return []

    # Generate relevance summaries
    proposal_context = {
        "domain": domain,
        "modules": modules,
        "tech_stack": tech_stack,
        "compliance_needs": [
            c.get("standard", "") for c in analyst_result.get("compliance_needs", [])
        ],
    }

    enriched = []
    for cs in case_studies:
        relevance_summary = await generate_case_study_summary(cs, proposal_context)
        enriched.append({
            "id": cs.get("id", ""),
            "title": cs.get("title", ""),
            "domain": cs.get("domain", ""),
            "relevance_summary": relevance_summary,
            "key_features": cs.get("key_features", []),
            "tech_stack": cs.get("tech_stack", []),
            "budget_range": cs.get("budget_range"),
            "timeline_weeks": cs.get("timeline_weeks"),
        })

    return enriched


def _case_study_to_dict(cs: CaseStudy) -> dict:
    """Convert CaseStudy ORM object to dict."""
    return {
        "id": cs.id,
        "title": cs.title,
        "domain": cs.domain,
        "summary": cs.summary,
        "challenges": cs.challenges or [],
        "solutions": cs.solutions or [],
        "key_features": cs.key_features or [],
        "tech_stack": cs.tech_stack or [],
        "timeline_weeks": cs.timeline_weeks,
        "budget_range": cs.budget_range,
        "team_size": cs.team_size,
    }


def _detect_domain(analyst_result: dict) -> str | None:
    """Detect domain from analyst result based on compliance and requirements."""
    compliance = analyst_result.get("compliance_needs", [])
    compliance_standards = [c.get("standard", "").upper() for c in compliance]

    if "HIPAA" in compliance_standards:
        return "healthcare"
    if "PCI-DSS" in compliance_standards or "PCI" in compliance_standards:
        return "fintech"
    if "SOX" in compliance_standards:
        return "fintech"

    # Check requirements for domain hints
    requirements = analyst_result.get("requirements", [])
    req_text = " ".join(r.get("description", "").lower() for r in requirements)

    if any(kw in req_text for kw in ["patient", "health", "medical", "ehr", "hipaa"]):
        return "healthcare"
    if any(kw in req_text for kw in ["payment", "transaction", "bank", "fintech"]):
        return "fintech"
    if any(kw in req_text for kw in ["cart", "checkout", "product", "ecommerce"]):
        return "ecommerce"
    if any(kw in req_text for kw in ["saas", "subscription", "tenant"]):
        return "saas"

    return None
