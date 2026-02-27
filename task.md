
Read the CLAUDE.md file. Set up the full monorepo:

1. Frontend: Run `npx create-next-app@latest web --yes` to create the Next.js app. 
   Then cd into web and run `npx shadcn@latest init`. Then install motion, recharts, 
   lucide-react. Create all the route groups and placeholder pages as defined in 
   CLAUDE.md. Create lib/api.ts, lib/ws.ts, lib/sse.ts with basic structure.

2. Backend: Create the Python FastAPI backend in /api with the full folder structure 
   from CLAUDE.md. Set up SQLite with async SQLAlchemy. Create all database models. 
   Create main.py with CORS for localhost:3000. Create requirements.txt.

3. Create /data/sample_rfps/ and /data/demo_cache/ directories.

Don't build any features yet — just scaffold with placeholder pages and a health 
check endpoint. Make sure both can start: frontend on localhost:3000, backend on 
localhost:8000.