A project-scoped Playwright MCP server is configured in `.mcp.json`.

Brand guidelines are available as the project `brand` skill for UI work.

Repository-scoped Copilot CLI settings are in `.github/copilot/settings.json`.

The MVP intent has been clarified with the salesperson workflow, record fields, soft-retirement rules, deal actual values, responsive browser support, SQLite persistence, and configurable Won/Lost retention.

The MVP specification is now documented in `docs/spec.md`, covering implementation concerns, data model, API, frontend behavior, lifecycle rules, sample data, testing, and acceptance criteria.

The specification has been reviewed and revised: closing and reopening deals, stage history for the sales funnel, activity linking and locking, retirement rules, settings, narrow screens, and colour contrast. `docs/TECH_STACK.md` covers technology choices only. Restoring retired records and cancelled deals is confirmed.

The frontend framework is now Next.js instead of React with Vite, with FastAPI still the only backend. `docs/spec.md` and `docs/TECH_STACK.md` are updated.

Three design directions for the dashboard and pipeline (Ledger, Stages, Today) are in `docs/mockups/` as HTML files with screenshots. They share sample data from `data.js`.

The chosen design is the Ledger dashboard, the Today pipeline board, and an improved Stages sales funnel. It is in `docs/mockups/final-dashboard.html` and `final-pipeline.html`, and `docs/spec.md` describes it.

The implementation plan is in `docs/plan.md`, with the code laid out in clean architecture layers. Phase 0 is done: the gaps are settled and written into `docs/intent.md` and `docs/spec.md`. Deals are cancelled rather than retired, and contacts have a required unique email and never change organization.

## Running the app

Install Node.js 24 or later and uv first.

- `npm run dev` starts both servers. Open `http://localhost:3000`.
- `npm test` runs the backend, frontend, and browser tests.
- `npm run seed` restores the sample data after asking. `npm run seed -- --yes` skips the question.

## Phase 1: skeleton and commands (done)

The root commands, the FastAPI app with its `Origin` check, the Next.js shell with empty pages, and the three test setups are in place. BE-17, FE-10, and E2E-01 pass, and `npm run check` reports no errors. A clean copy of the files that git would include started with `npm run dev`. The frontend layer rules were checked by breaking them on purpose.

The font files are in `frontend/src/fonts/` with their licences.

## Phase 2: data, rules, and sample data (done)

All tables, the clock, the stage, money, and date rules, seeding, and reset are in place. BE-01 to BE-07 pass, with 67 backend tests and 92% line coverage. black, ruff, mypy strict, and the backend layer rules report no errors. There are no API endpoints for the data yet.

Run `npm run seed` after any later change to the tables, as there is no migration tool.

## Phase 3: organizations and contacts (done)

Both can be listed, searched, sorted, added, edited, retired, and restored, in the API and in the web app, with detail pages for each. Narrow screens show cards in place of tables. BE-08 to BE-11, FE-01 to FE-03, and E2E-02 to E2E-04 pass.

Both ways of starting the backend now pass `--timeout-keep-alive 75` to uvicorn. With the 5 second default, the Next.js proxy sometimes reused a connection the backend was closing, and the request failed.

Deal links open a placeholder until Phase 4. Timelines arrive in Phase 6.

## Phase 4: deals and settings (done)

Deals can be listed, searched, added, edited, moved between stages, closed as Won or Lost, reopened, cancelled, and restored, with a detail page showing the stage history. The settings page changes the salesperson's name and the two periods, and the header shows the name. BE-12 to BE-16, FE-04 to FE-06, and E2E-05 to E2E-07 pass.

Menus use `@radix-ui/react-dropdown-menu`.

## Phase 5: pipeline board (done)

The board has a column per stage with totals and cards. Cards can be dragged between and within columns, by mouse, touch, or keyboard, and every card also has Move to or Reopen. Dropping on Won or Lost, or dragging a closed card back, asks first. BE-18, BE-19, FE-07, and E2E-08 to E2E-11 pass. Touch dragging has not been tried by hand.

Dragging uses `@dnd-kit`. E2E-01 now expects the board's heading to be the summary sentence, as the spec describes.

## Phase 6: activities and follow-ups (done)

Organization, contact, and deal pages show a timeline that rolls up the entries of linked records, including stage changes. Activities can be added and edited, follow-ups marked done, and entries are locked when a deal closes or a record is retired or cancelled. BE-20 to BE-22, FE-08, E2E-12, and E2E-13 pass.

The stage history section of the deal page now has its own label, so that E2E-06 and E2E-08 can tell it apart from the timeline.

## Phase 7: dashboard (done)

The home page shows the headline figures, sales funnel, follow-ups, two monthly charts, and recent activity. BE-23 to BE-25, FE-09, E2E-14, and E2E-15 pass, and the page was compared with `mockups/final-dashboard.png`.

Charts use `recharts`. The root `package.json` lists `react-is`, because without it npm gave recharts an old version that does not match React 19.

E2E-15 found that long names and very large amounts could widen a page. The tables, headline figures, and funnel columns were fixed.

## Phase 8: polish and verification (two checks outstanding)

An accessibility scan of every screen and dialog at desktop and phone widths found no contrast failures. It did find a skipped heading level on the narrow list screens, which is fixed. The one remaining note is that the Move to menu is drawn outside the page's landmarks. Every control can be reached by keyboard with a visible focus, and dialogs keep focus and give it back. No page scrolls sideways from 320px to 1920px.

The dashboard and board were compared with the mockups at 1440px, 900px and 390px, using the mockups' data and date. They match apart from three intended differences: closed cards show Reopen, as the spec asks; on phones the funnel shape is a little narrower so its headings stay inside the panel; and chart amounts are 11px where months are close together, so they do not run into each other. The comparison led to fixes in button and menu size, chart proportions and labels, and the dashboard layout at middle widths.

The accessibility scan was repeated at all three widths after these changes, with no contrast or heading failures. Besides the menu note above, it reports that the Move to button's spoken name ("Move <deal> to") does not contain its visible text as one phrase, which can matter for voice control. This is not changed.

`npm test` passes (235 backend tests at 98% coverage, 112 frontend, 15 browser) and `npm run check` reports no errors.

### Manual checks

Browser checks were driven by scripts, with screenshots checked by eye. Nobody has used the app by hand.

| Check | Result |
|---|---|
| Fresh clone on Linux | Done, using a copy of the files git would include and empty npm and uv caches. `npm run dev` was the only command. |
| Second start with the network off | Done. The app and all three fonts loaded. |
| Data after refresh and restart, `npm run seed` | Done. |
| `npm test` while the app is running | Done. The app's data was unchanged. |
| Every section and action, console clean | Done in Chrome and Edge. |
| Edge and Chrome, desktop and narrow widths | Done. Chrome on Linux and Edge on Windows, both headless. |
| Keyboard access | Done. |
| Touch drag on the board | Emulated touch only, in Chrome and Edge. Not tried on a touch screen. |
| Windows: `npm run dev`, `npm test`, `npm run seed` | Done on native Windows, with other port numbers (see below). One time zone test is skipped on Windows. Stopping with Ctrl+C was not tried. |
| Mac: `npm run dev`, `npm test`, `npm run seed` | Not done. No Mac was available. |

On this machine Windows refused ports 3000, 8000, 3100, and 8100 although no process was listening on them. This may come from WSL's mirrored networking, but that is not confirmed. The ports were changed in a temporary copy only.

## Next

- Run `npm run dev`, `npm test`, and `npm run seed` on a Mac.
- Try dragging a card on a touch screen.