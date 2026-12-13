"""Fictional provider responses for a reproducible demo."""

from services.intel import discover

SAMPLES = [
    ("Cedar Shifts", "Payroll integration pilot",
     "We are seeking a partner to export approved timesheets to payroll and handle corrections.",
     "Cedar Shifts coordinates temporary staff across hospitality venues.", "Enterprise Solutions"),
    ("Orbit Care", "Weekend rostering",
     "Orbit Care invites proposals for shift scheduling with last-minute replacement approvals.",
     "Orbit Care runs a network of home care teams.", "Enterprise Solutions"),
    ("Birch Works", "Invoice approvals",
     "We need a vendor to automate invoice approvals and flag duplicate submissions.",
     "Birch Works manages purchasing for independent retailers.", "AI/ML Integration"),
]


async def demo_scan(db):
    hits, findings, facts = [], [], {}
    for i, (company, project, signal, fact, service) in enumerate(SAMPLES):
        site = "https://" + company.lower().replace(" ", "") + ".example"
        hits.append({"title": project, "snippet": f"{company} — {signal}", "url": site + "/request"})
        findings.append({"index": i, "company": company, "signal": signal, "service": service})
        facts[company] = [{"url": site + "/about", "snippet": fact}]

    async def lookup(company):
        return facts[company]

    return await discover(db, hits, findings, lookup, "demo", "Fictional sample requests")
