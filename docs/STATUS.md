The project has not yet started. A project-scoped Playwright MCP server is configured in `.mcp.json`.

Brand guidelines are available as the project `brand` skill for UI work.

Repository-scoped Copilot CLI settings are in `.github/copilot/settings.json`.

The MVP intent has been clarified with the salesperson workflow, record fields, soft-retirement rules, deal actual values, responsive browser support, SQLite persistence, and configurable Won/Lost retention.

The MVP specification is now documented in `docs/spec.md`, covering implementation concerns, data model, API, frontend behavior, lifecycle rules, sample data, testing, and acceptance criteria.

The specification has been reviewed and revised: closing and reopening deals, stage history for the sales funnel, activity linking and locking, retirement rules, settings, narrow screens, and colour contrast. `docs/TECH_STACK.md` covers technology choices only. Restoring retired records is in the specification but still needs the user's confirmation.

The frontend framework is now Next.js instead of React with Vite, with FastAPI still the only backend. `docs/spec.md` and `docs/TECH_STACK.md` are updated.

Three design directions for the dashboard and pipeline (Ledger, Stages, Today) are in `docs/mockups/` as HTML files with screenshots. They share sample data from `data.js`.

The chosen design is the Ledger dashboard, the Today pipeline board, and an improved Stages sales funnel. It is in `docs/mockups/final-dashboard.html` and `final-pipeline.html`, and `docs/spec.md` describes it.