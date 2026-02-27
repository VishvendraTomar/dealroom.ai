# LangGraph orchestrator
# State machine: ANALYZE → ASK_BACK → ARCHITECT → ESTIMATE → COMPLETE

from models.state import ProposalState


async def run_analysis_pipeline(proposal_id: str, rfp_text: str):
    """Run the full agent analysis pipeline with SSE streaming."""
    raise NotImplementedError
