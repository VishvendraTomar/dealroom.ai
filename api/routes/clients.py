from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import Client, Proposal, get_db
from models.schemas import (
    ClientListResponse,
    ClientResponse,
    CreateClientRequest,
    UpdateClientRequest,
)

router = APIRouter()


@router.post("/api/clients", response_model=ClientResponse)
async def create_client(
    body: CreateClientRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create a new client for grouping proposals."""
    client = Client(name=body.name, domain=body.domain)
    db.add(client)
    await db.commit()
    await db.refresh(client)
    return client


@router.get("/api/clients", response_model=ClientListResponse)
async def list_clients(db: AsyncSession = Depends(get_db)):
    """List all clients."""
    stmt = select(Client).order_by(Client.created_at.desc())
    result = await db.execute(stmt)
    clients = result.scalars().all()
    return {"clients": clients}


@router.get("/api/clients/{client_id}", response_model=ClientResponse)
async def get_client(
    client_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get client details."""
    stmt = select(Client).where(Client.id == client_id)
    result = await db.execute(stmt)
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/api/clients/{client_id}/proposals")
async def get_client_proposals(
    client_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get all proposals for a client."""
    # Verify client exists
    stmt = select(Client).where(Client.id == client_id)
    result = await db.execute(stmt)
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Get proposals
    stmt = select(Proposal).where(Proposal.client_id == client_id).order_by(
        Proposal.created_at.desc()
    )
    result = await db.execute(stmt)
    proposals = result.scalars().all()

    return {
        "client": {
            "id": client.id,
            "name": client.name,
            "domain": client.domain,
        },
        "proposals": [
            {
                "id": p.id,
                "slug": p.slug,
                "rfp_filename": p.rfp_filename,
                "status": p.status,
                "created_at": p.created_at.isoformat(),
            }
            for p in proposals
        ],
    }


@router.patch("/api/clients/{client_id}", response_model=ClientResponse)
async def update_client(
    client_id: str,
    body: UpdateClientRequest,
    db: AsyncSession = Depends(get_db),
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
    await db.refresh(client)
    return client


@router.delete("/api/clients/{client_id}")
async def delete_client(
    client_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Delete a client (proposals are not deleted, just unlinked)."""
    stmt = select(Client).where(Client.id == client_id)
    result = await db.execute(stmt)
    client = result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Unlink proposals
    stmt = select(Proposal).where(Proposal.client_id == client_id)
    result = await db.execute(stmt)
    proposals = result.scalars().all()
    for p in proposals:
        p.client_id = None

    await db.delete(client)
    await db.commit()

    return {"status": "deleted", "unlinked_proposals": len(proposals)}
