"""Triage incoming software project briefs before paying for proposal generation."""

import json
import sys
from pathlib import Path


sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "api"))
from services.qualification import triage


def main(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    for lead in data["leads"]:
        decision, details = triage(data["profile"], lead)
        print(f"{lead['company']} | {decision}")
        for detail in details:
            print(f"  - {detail}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name("sample.json"))
