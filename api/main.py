from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import UPLOADS_DIR
from models.database import init_db
from routes import analytics, prospects, deals, living_proposal, proposals, session, strategies, upload, websocket


@asynccontextmanager
async def lifespan(app: FastAPI):
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    await init_db()
    # Pre-load all knowledge base JSON files into cache
    from services.knowledge_loader import preload_all
    preload_all()
    yield


app = FastAPI(title="dealroom.ai API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "https://dealroom-ai.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(deals.router)
app.include_router(prospects.router)
app.include_router(proposals.router)
app.include_router(upload.router)
app.include_router(session.router)
app.include_router(strategies.router)
app.include_router(living_proposal.router)
app.include_router(analytics.router)
app.include_router(websocket.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
