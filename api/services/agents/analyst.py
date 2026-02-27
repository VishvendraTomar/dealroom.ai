# Agent 1: The Analyst
# Extracts requirements, flags risks, identifies compliance needs

from models.state import ProposalState


async def run_analyst(state: ProposalState) -> ProposalState:
    """Analyze RFP for requirements, compliance, ambiguities, and risks."""
    raise NotImplementedError
