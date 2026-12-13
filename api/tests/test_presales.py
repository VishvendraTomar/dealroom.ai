"""Offline integration tests. Use a separate in-memory database for every case."""

import asyncio
import unittest
from unittest.mock import AsyncMock, patch

from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from main import app
from models.database import AnalysisState, Base, LeadReceipt, Proposal, get_db
from services.agents import orchestrator as pipeline
from services.agents import estimator
from services.intake import profile
from config import settings


class PresalesTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = create_async_engine("sqlite+aiosqlite://")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.sessions = async_sessionmaker(self.engine, expire_on_commit=False)

        async def session():
            async with self.sessions() as db:
                yield db

        app.dependency_overrides[get_db] = session
        self.enterContext(patch.object(pipeline, "async_session", self.sessions))
        self.enterContext(patch.object(settings, "MINIMUM_PROJECT_USD", 8000))
        self.enterContext(patch.object(settings, "MINIMUM_PROJECT_WEEKS", 4))
        self.enterContext(patch.object(settings, "DEMO_MODE", False))
        self.client = await self.enterAsyncContext(AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"))
        self.lead = dict(source="form", external_id="123", company="Cedar",
                         project="Export", service=profile()["services"][0],
                         brief="Export approved shifts to the payroll application.",
                         budget_usd=100000, weeks_available=52)

    async def asyncTearDown(self):
        app.dependency_overrides.pop(get_db, None)
        await self.engine.dispose()

    async def receive(self, **fields):
        result = await self.client.post("/api/leads", json={**self.lead, **fields})
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()

    async def test_idempotent_intake(self):
        first = await self.receive()
        second = await self.receive()
        self.assertTrue(first["created"])
        self.assertFalse(second["created"])
        self.assertEqual(first["deal_id"], second["deal_id"])
        self.assertEqual(first["qualification"]["decision"], "Ready for analysis")
        changed = await self.client.post("/api/leads", json={**self.lead, "company": "Other"})
        self.assertEqual(changed.status_code, 409)
        self.assertNotEqual((await self.receive(external_id="124"))["deal_id"], first["deal_id"])

    async def test_gate_and_stale_override(self):
        lead = await self.receive(budget_usd=None)
        path = "/api/deals/" + lead["deal_id"]
        self.assertEqual(lead["qualification"]["decision"], "Ask first")
        response = await self.client.post(path + "/analyze")
        self.assertEqual(response.json()["status"], "review_required")
        old = response.json()["qualification"]["review_id"]
        await self.client.post(path + "/set-constraints", json={"budget_high": 1000})
        result = await self.client.post(path + "/analyze", json={"review_id": old})
        current = result.json()["qualification"]
        self.assertEqual(current["decision"], "Review scope")
        result = await self.client.post(path + "/analyze", json={"review_id": current["review_id"]})
        self.assertEqual(result.json()["status"], "ready_to_analyze")
        async with self.sessions() as db:
            receipt = await db.scalar(select(LeadReceipt))
            self.assertTrue(receipt.review["override"])

    async def test_manual_deal(self):
        deal_id = (await self.client.post("/api/deals", json={})).json()["deal_id"]
        path = "/api/deals/" + deal_id
        await self.client.post(path + "/sources/text", json={"content": self.lead["brief"]})
        bad = await self.client.post(path + "/set-constraints", json={"budget_low": 5, "budget_high": 2})
        self.assertEqual(bad.status_code, 422)
        await self.client.post(path + "/set-constraints", json={"timeline_weeks_high": 5, "budget_high": 9000})
        pre = (await self.client.post(path + "/pre-check")).json()
        result = await self.client.post(path + "/analyze", json={"service": pre["services"][0]})
        self.assertEqual(result.json()["status"], "ready_to_analyze")

    async def run_case(self, answer, priority="should_have", fail_save=False):
        lead = await self.receive()
        key = lead["deal_id"]
        start = await self.client.post(f"/api/deals/{key}/analyze")
        self.assertEqual(start.json()["status"], "ready_to_analyze")
        seen = []

        async def analyst(*args):
            yield {"event": "agent_done", "agent": "analyst",
                   "result": {"project_name": "Export", "requirements": [{"name": "Export"}]}}

        async def architect(*args):
            module = {"name": "Zorb", "features": [
                {"name": "Export", "priority": "must_have"},
                {"name": "Color tags", "priority": priority}]}
            yield {"event": "agent_done", "agent": "architect", "result": {"modules": [module]}}

        async def critic(analysis, design, quote):
            seen.append(quote["strategies"]["balanced"])
            yield {"event": "agent_done", "agent": "devils_advocate", "result": {}}

        self.enterContext(patch.object(pipeline, "run_analyst", analyst))
        self.enterContext(patch.object(pipeline, "run_architect", architect))
        self.enterContext(patch.object(pipeline, "run_devils_advocate", critic))
        self.enterContext(patch.object(estimator, "generate_estimate_narrative", AsyncMock(return_value={})))
        self.enterContext(patch.object(pipeline, "architect_respond", AsyncMock(
            return_value={"action": "concede", "resolution": "Move color tags to phase two."})))
        self.enterContext(patch.object(pipeline, "ASK_BACK_TIMEOUT", 0.2 if answer is None else 3))
        if fail_save:
            self.enterContext(patch.object(pipeline, "_save_to_db", AsyncMock(side_effect=RuntimeError("save failed"))))

        task = asyncio.create_task(pipeline.run_analysis(key))
        if answer is not None:
            for _ in range(200):
                if task.done() or pipeline.get_pending_ask_backs(key):
                    break
                await asyncio.sleep(0.005)
            pending = pipeline.get_pending_ask_backs(key)
            self.assertTrue(pending, pipeline.get_events(key)[-1])
            question = pending[0]["question_id"]
            self.assertTrue(question.startswith("scope_"), question)
            payload = {"question_id": question, "answer": answer}
            self.assertTrue(pipeline.submit_ask_back_response(key, payload))
            self.assertFalse(pipeline.submit_ask_back_response(key, payload))
        await asyncio.wait_for(task, 5)
        events = pipeline.get_events(key)
        async with self.sessions() as db:
            deal = await db.get(Proposal, key)
            if fail_save:
                self.assertEqual(events[-1]["event"], "error")
                self.assertNotIn("phase_complete", [e["event"] for e in events])
                self.assertEqual(deal.status, "parsed")
                return
            self.assertEqual(events[-1]["event"], "phase_complete")
            self.assertEqual(deal.client_name, "Cedar")
            state = await db.scalar(select(AnalysisState))
            self.assertEqual(seen, [state.strategies["balanced"]])
            return next(m["result"] for m in state.agent_messages if m["agent"] == "estimator")

    async def test_approved_change_reaches_critic_and_database(self):
        quote = await self.run_case("defer")
        review = quote["scope_review"]
        self.assertLess(review["after_usd"], review["before_usd"])
        self.assertEqual(quote["strategies"]["balanced"]["features_included"], ["Export"])
        self.assertIn("Color tags", quote["strategies"]["aggressive"]["features_included"])

    async def test_declined(self):
        quote = await self.run_case("keep")
        self.assertEqual(quote["strategies"]["balanced"]["total_cost"], quote["scope_review"]["before_usd"])

    async def test_timeout_keeps_scope(self):
        quote = await self.run_case(None)
        self.assertEqual(quote["scope_review"]["outcome"], "timed_out")
        self.assertIn("Color tags", quote["strategies"]["balanced"]["features_included"])

    async def test_required_features_are_protected(self):
        self.assertNotIn("scope_review", await self.run_case(None, "must_have"))

    async def test_failed_commit_never_reports_success(self):
        with self.assertLogs(pipeline.logger, level="ERROR"):
            await self.run_case(None, "must_have", fail_save=True)

    async def test_approved_price_survives_proposal_generation(self):
        quote = await self.run_case("defer")
        for func, output in (("generate_impact_notes", []), ("analyze_budget_compromises", []),
                             ("generate_key_factors", []), ("get_case_studies_for_proposal", [])):
            self.enterContext(patch("routes.strategies." + func, AsyncMock(return_value=output)))
        async with self.sessions() as db:
            deal = await db.scalar(select(Proposal))
        path = f"/api/session/{deal.id}"
        result = await self.client.post(path + "/select-strategy", json={"strategy": "balanced"})
        self.assertEqual(result.status_code, 200)
        result = await self.client.post(path + "/generate-living")
        self.assertEqual(result.status_code, 200)
        async with self.sessions() as db:
            data = (await db.get(Proposal, deal.id)).living_proposal_data
            self.assertEqual(data["totals"]["total_cost"], quote["scope_review"]["after_usd"])
            self.assertEqual([f["name"] for m in data["feature_tree"] for f in m["features"]
                              if f["enabled"]], ["Export"])

    async def test_single_worker_claim(self):
        release = asyncio.Event()
        key = "isolated-test"

        async def hold(session_id):
            try:
                await release.wait()
            finally:
                pipeline._running.pop(session_id, None)

        with patch.object(pipeline, "run_analysis", hold):
            self.assertTrue(pipeline.schedule_analysis(key))
            self.assertFalse(pipeline.schedule_analysis(key))
            release.set()
            await asyncio.gather(*pipeline._tasks)
