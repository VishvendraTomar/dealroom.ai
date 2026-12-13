import unittest

from qualify import triage


class TriageTests(unittest.TestCase):
    profile = dict(services=["Backend"], minimum_usd=8000, minimum_weeks=4)
    lead = dict(service=" backend ", budget_usd=8000, weeks_available=4, brief="Sync shifts")

    def check(self, **changes):
        return triage(self.profile, {**self.lead, **changes})

    def test_inclusive_thresholds_and_normalization(self):
        self.assertEqual(self.check()[0], "Ready for analysis")

    def test_missing_budget(self):
        decision, details = self.check(budget_usd=None)
        self.assertEqual(decision, "Ask first")
        self.assertIn("budget", details[0])

    def test_conflicts_take_priority_but_keep_questions(self):
        decision, details = self.check(service="design", weeks_available=2, brief=" ")
        self.assertEqual(decision, "Review scope")
        self.assertEqual(len(details), 3)

    def test_budget_change_on_same_brief(self):
        self.assertEqual(self.check(budget_usd=7999)[0], "Review scope")
        self.assertEqual(self.check(budget_usd=9000)[0], "Ready for analysis")

    def test_invalid_values(self):
        for value in (True, 0, -1, "8000", 4.5):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.check(budget_usd=value)

    def test_empty_lead(self):
        self.assertEqual(len(triage(self.profile, {})[1]), 4)
