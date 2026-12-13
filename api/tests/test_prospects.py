"""Offline provider contracts, discovery, review and handoff to presales."""

import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from config import settings
from main import app
from models.database import Base, Proposal, Prospect, get_db
from services import intel


class ProspectTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        engine = create_async_engine("sqlite+aiosqlite://")
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.sessions = async_sessionmaker(engine, expire_on_commit=False)

        async def session():
            async with self.sessions() as db:
                yield db

        app.dependency_overrides[get_db] = session
        self.addCleanup(app.dependency_overrides.pop, get_db)
        self.client = await self.enterAsyncContext(httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"))
        self.hit = dict(title="Acme Payroll", url="https://acme.example/tender?utm_source=test",
                        snippet="Acme invites proposals for payroll integration.")
        self.finding = dict(index=0, company="Acme", signal=self.hit["snippet"],
                            service=intel.profile()["services"][0])

    async def sample(self):
        return (await self.client.post("/api/prospects/demo")).json()

    async def first(self, status="review"):
        result = await self.client.get("/api/prospects", params={"status": status})
        return result.json()["items"][0]

    async def act(self, row, action, **changes):
        data = {key: row[key] for key in ["subject", "body", "version"]}
        return await self.client.post(f"/api/prospects/{row['id']}/review",
                                      json={**data, "action": action, **changes})

    async def test_repeat_scan_preserves_edits(self):
        self.assertEqual((await self.sample())["added"], 3)
        row = await self.first()
        self.assertIn(row["company"], row["body"])
        self.assertEqual((await self.act(row, "save", body="My own draft")).status_code, 200)
        self.assertEqual((await self.sample())["duplicates"], 3)
        self.assertEqual((await self.first())["body"], "My own draft")
        async with self.sessions() as db:
            self.assertEqual(await db.scalar(select(func.count()).select_from(Proposal)), 0)

    async def test_approve_once_and_handoff(self):
        await self.sample()
        row = await self.first()
        result = (await self.act(row, "approve")).json()
        key = result["deal_id"]
        self.assertEqual((await self.act(row, "approve")).status_code, 409)
        intel_result = (await self.client.get(f"/api/session/{key}/intel")).json()
        self.assertEqual(intel_result["evidence"], row["evidence"])
        decision = (await self.client.get(f"/api/deals/{key}/qualification")).json()
        self.assertEqual(decision["decision"], "Ask first")
        self.assertEqual(decision["service"], row["service"])
        self.assertEqual((await self.client.delete(f"/api/proposals/{key}")).status_code, 200)
        self.assertIsNone((await self.first("dismissed"))["deal_id"])

    async def test_dismiss_restore_and_reject_stale_version(self):
        await self.sample()
        row = await self.first()
        dismissed = (await self.act(row, "dismiss")).json()
        self.assertEqual((await self.act(row, "approve")).status_code, 409)
        restored = (await self.act(dismissed, "restore")).json()
        self.assertEqual(restored["status"], "review")
        self.assertEqual((await self.act(row, "save")).status_code, 409)

    async def test_invalid_attribution_and_unsafe_urls(self):
        lookup = AsyncMock()
        bad = [{**self.finding, **change} for change in [
            {"company": "Acme Global"}, {"signal": "A made up procurement announcement."},
            {"service": "Imaginary service"}, {"index": 1}, {"index": -1}]]
        async with self.sessions() as db:
            result = await intel.discover(db, [self.hit], bad, lookup, "live", "test")
            self.assertEqual(result["rejected"], len(bad))
        lookup.assert_not_awaited()
        with self.assertRaises(ValueError):
            intel.canonical("javascript:alert(1)")

    async def test_live_provider_contract(self):
        calls = []

        def provider(request):
            calls.append(request)
            self.assertEqual(request.headers["X-Subscription-Token"], "test")
            if "freshness" in request.url.params:
                hit = self.hit
            else:
                hit = dict(title="About", url="https://acme.example/about",
                           snippet="Acme builds scheduling software for hotels.")
            return httpx.Response(200, json={"web": {"results": [
                dict(title=hit["title"], description=hit["snippet"], url=hit["url"])]}})

        client = httpx.AsyncClient(transport=httpx.MockTransport(provider))
        with patch.object(settings, "BRAVE_SEARCH_API_KEY", "test"), \
             patch.object(settings, "OPENROUTER_API_KEY", "test"), \
             patch.object(httpx, "AsyncClient", return_value=client), \
             patch.object(intel, "call_llm", AsyncMock(return_value=json.dumps({"findings": [self.finding]}))):
            async with self.sessions() as db:
                self.assertEqual((await intel.live_scan(db))["added"], 1)
        self.assertEqual(len(calls), 2)
        row = await self.first()
        self.assertEqual(row["evidence"]["request"]["url"], "https://acme.example/tender")
        self.assertIn("hotels", row["evidence"]["company"]["quote"])
        self.assertIn("payroll system", row["body"])

    async def test_partial_research_and_tracking_duplicates(self):
        lookup = AsyncMock(side_effect=httpx.ReadTimeout("timeout"))
        async with self.sessions() as db:
            report = await intel.discover(db, [self.hit], [self.finding], lookup, "live", "test")
            self.assertEqual(report["research_failures"], 1)
            repeat = dict(self.hit, url="https://acme.example/tender#details")
            report = await intel.discover(db, [repeat], [self.finding], lookup, "live", "test")
            self.assertEqual(report["duplicates"], 1)
            self.assertIsNone((await db.scalar(select(Prospect))).evidence["company"])
        lookup.assert_awaited_once()

    async def test_missing_key_fails_before_search(self):
        with patch.object(settings, "BRAVE_SEARCH_API_KEY", ""), patch.object(intel, "search") as search:
            async with self.sessions() as db:
                with self.assertRaises(ValueError):
                    await intel.live_scan(db)
            search.assert_not_awaited()
