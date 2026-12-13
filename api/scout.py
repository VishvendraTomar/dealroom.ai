"""Run one bounded discovery pass from a scheduler, or poll at a fixed interval."""

import argparse
import asyncio
import json
import sys

from models.database import async_session, init_db
from services.intel import live_scan
from services.sample_prospects import demo_scan


async def main(args):
    await init_db()
    while True:
        try:
            async with async_session() as db:
                print(json.dumps(await (demo_scan if args.demo else live_scan)(db)), flush=True)
        except Exception as error:
            print(f"Discovery failed ({type(error).__name__}). Check provider keys, limits and connectivity.",
                  file=sys.stderr, flush=True)
            if not args.every_hours:
                return 1
        if not args.every_hours:
            return 0
        await asyncio.sleep(args.every_hours * 3600)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", help="Use fictional results without network calls")
    parser.add_argument("--every-hours", type=int, choices=range(1, 169), metavar="1..168")
    sys.exit(asyncio.run(main(parser.parse_args())))
