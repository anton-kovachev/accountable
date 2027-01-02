# Accountable specification

This document describes the whole product as it stands today: what Accountable is for and how it behaves. A change that alters the product updates this document. `docs/TECH_STACK.md` says which technology is used.

## 1. Problem and product

### 1.1 Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### 1.2 The product

Accountable is a business management system: a sales CRM that is meant to grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer. It is not tailored to a specific industry. Think of it as a private Salesforce that does the everyday CRM essentials really well: tracking lead generation, deal progress, won and lost sales, forecast and actual value, and notes and emails around deals and organizations. It should feel sharp, modern and professional, and be a pleasure to use.

It runs locally with one command on Mac, Linux and Windows, supports Chrome and Edge, uses a local SQLite database, and works without an internet connection after installation. It has five sections (Dashboard, Organizations, Contacts, Deals and Pipeline) and a Settings page, and covers organizations, contacts, deals, activities and follow-ups.

### 1.3 Not included

There is no sign-in, user accounts, multiple users, remote access, record of who made a change, dark mode, email, calendar or phone integration, AI feature, currency other than US dollars, report beyond the dashboard, custom field, tag, import, export, configurable pipeline stage, or permanent deletion of records.

### 1.4 Known limitations

1. **Phones cannot connect.** The app is reachable only from the computer it runs on, so "mobile" means narrow screen widths.
2. **Past revenue can change.** Reopening or cancelling a Won deal, or editing its close date or actual value, changes the figures of past months.
3. **First run needs the internet.** Dependencies have to be downloaded once. After that the app runs offline.
4. **Edge is checked by hand.** The automated browser tests use Chrome only.
5. **"From previous" in the funnel is not a win rate.** Deals still open at a stage lower the figure for the next one until they move on.
6. **No database migrations.** A change to the tables needs `npm run seed`, which replaces the data.

## 2. Users and primary workflow

The only user is a salesperson working alone, using the app on their own computer every day. The main workflow is:

1. Open the dashboard and review pipeline value, expected revenue, won revenue, recent activity, and follow-ups.
2. Find or create an organization and its contacts.
3. Create a deal for an organization and main contact.
4. Move the deal through the fixed pipeline as work progresses.
5. Record notes, calls, and emails with optional follow-up dates.
6. Mark follow-ups done, or act on overdue follow-ups.
7. Close a deal as Won or Lost, record actual value for Won deals, and reopen a recently closed deal if necessary.
8. Retire organizations and contacts, and cancel deals, that should no longer appear in normal work, while retaining their history.

## 3. Technical design

### 3.1 Runtime structure

- **Frontend:** Next.js (App Router) with React and TypeScript in `frontend/`.
- **Backend:** Python 3.12 and FastAPI in `backend/`, managed with uv. `pyproject.toml` and `uv.lock` are at the repo root.
- **Database:** SQLite accessed through SQLAlchemy Core. Application queries must not use raw SQL. The one raw statement is the `PRAGMA` that turns on foreign keys.
- **Communication:** JSON over a local HTTP API. The browser calls `/api/...` on the Next.js server, which rewrites the request to FastAPI at `http://127.0.0.1:8000`.

The frontend must not read or write the SQLite file directly. The backend owns persistence, validation, lifecycle rules, and calculated dashboard data.

Next.js serves the user interface only. It does not use Route Handlers, Server Actions, or server-side data fetching. Data is loaded in the browser from the FastAPI backend, so pages do not show cached figures.

The app is opened at `http://localhost:3000`. Both servers listen on `127.0.0.1` only. The Next.js commands pass `-H 127.0.0.1`, because the default is every network interface. Next.js telemetry is turned off. Next.js is also told to show no development indicator and not to write into `AGENTS.md`.

The backend rejects any request other than `GET`, `HEAD` and `OPTIONS` whose `Origin` header is missing or is not the app's own (`http://localhost:3000` or `http://127.0.0.1:3000`, plus the test address during tests), with `403`, so other websites open in the browser cannot alter the data.

The backend and the Next.js proxy also refuse any request whose `Host` header is not `localhost` or `127.0.0.1`, so a website that points its own name at this computer cannot read the data.

The backend's `/docs` and `/redoc` pages are turned off, because they load scripts from the internet. `/openapi.json` is served.

### 3.2 Persistence

The database is `data/accountable.db`. On startup the backend creates any missing folder and tables, and seeds sample data if there are no settings yet. Every change is saved before the API returns success. Each operation is one transaction, and transactions run one at a time. The database enforces foreign keys and basic constraints on values.

The reset command drops and recreates the tables, adds the sample data, and restores the default settings. It keeps the database file, so it also works while the app has it open. There is no reset in the app or the API.

### 3.3 Dates and money

- Event times are stored in UTC. Date-only values are stored as ISO calendar dates.
- "Today" and month boundaries follow the local time of the computer running the app.
- Dates, money, and counts are displayed in the browser's local format, and typed amounts and counts are read the same way. A separator is only accepted where that format puts it, so `12,50` is refused in US English and means 12.50 in German. Numbers use the digits 0 to 9. Probabilities and the two periods in Settings take plain digits only.
- Money is stored and sent as whole US cents.
- A deal's expected revenue is `forecast value x probability / 100`, rounded half up to a whole cent. Totals add up the rounded values, so column totals always match the board total.

### 3.4 Common record fields

Organizations, contacts, deals, and activities have `id`, `created_at`, and `updated_at`. Organizations and contacts also have a nullable `retired_at`, and deals a nullable `cancelled_at`. Activities cannot be retired or deleted.

Retired records and cancelled deals remain in SQLite. Normal lists exclude them unless `include_retired=true` is supplied, or `include_cancelled=true` for deals. They are excluded from the pipeline and dashboard.

### 3.5 Commands and configuration

Node.js 24 or later and uv must be installed first.

| Command | What it does |
|---|---|
| `npm run dev` | Installs anything missing, then starts the backend and frontend together. It is the one command a user needs. |
| `npm test` | Installs anything missing, then runs the backend, frontend, and browser tests. |
| `npm run seed` | Asks for confirmation, then resets the local database to sample data. Only `y` or `yes` confirms. `npm run seed -- --yes` skips the question. |
| `npm run check` | Runs the formatting, lint, type, and layer checks. |

`npm run dev` is a single Node script, so it works the same on Mac, Linux and Windows. It installs Node packages only when a package manifest or lock file has changed, and tries the Python install offline first, so later starts need no network. It refuses to start if port 8000 or 3000 is in use, and stopping either server stops both. The backend does not reload when its code changes. It keeps idle connections for 75 seconds, longer than the Next.js proxy does, so the proxy never reuses a connection that is closing.

Environment variables, used by the tests:

| Variable | Read by | Meaning |
|---|---|---|
| `ACCOUNTABLE_DB_PATH` | Backend | Another database file, absolute or relative to the repo root |
| `ACCOUNTABLE_TEST_ORIGINS` | Backend | Extra allowed origins, separated by commas |
| `API_URL` | Next.js | The backend's address; `http://127.0.0.1:8000` by default |
| `NEXT_DIST_DIR` | Next.js | The build folder; `.next` by default |

### 3.6 Code layout and libraries

Backend and frontend both follow clean architecture: dependencies point inwards only.

| Layer | Holds | May import |
|---|---|---|
| Domain | Records and business rules, with no framework code | Nothing from other layers |
| Application | Use cases, and the interfaces (ports) they need | Domain |
| Infrastructure | Database, clock, and HTTP calls that implement the ports | Application, domain |
| Presentation (`api/` in the backend) | Routes, request and response shapes, screens | Application, domain |

Only the composition roots (`main.py`, `cli/reset.py`, `app/providers.tsx`) import infrastructure to connect it to the ports. The backend's domain and application layers do not import FastAPI, Pydantic, SQLAlchemy, Starlette or Uvicorn. In the frontend, the application layer may use React and TanStack Query, but it never calls `fetch` or draws anything. The pages in `app/` are a few lines that show a view from `presentation/`. import-linter checks the rules in Python, and ESLint in TypeScript.

The frontend uses TanStack Table for tables, TanStack Query for loading data, Recharts for charts, dnd-kit for dragging, React Hook Form with Zod for forms, and Radix UI for dialogs and menus. The sales funnel is drawn by hand, because chart libraries do not give its aligned columns.

## 4. Data model

Surrounding spaces are removed from text, and blank optional text is stored as empty. Text has no maximum length.

### 4.1 Organization

Fields:

- `name` required; names need not be unique
- `address` optional
- `business_type` optional
- `website` optional, not checked for format
- `industry` optional
- `notes` optional
- `average_revenue_5y_cents` optional, zero or more
- `average_employee_count_5y` optional, a whole number, zero or more

An organization has many contacts, deals, and activities. Section 7.1 covers retirement.

### 4.2 Contact

Fields:

- `first_name` required
- `last_name` required
- `email` required, a valid address, and unique across all contacts, including retired ones, ignoring capital letters
- `phone` optional
- `occupation` optional
- `organization_id` required, set when the contact is created and never changed
- `status` required: `lead`, `qualified`, or `customer`

A contact belongs to one organization. A lead is a contact with the `lead` status. A duplicate email is refused, with a message that says to restore the contact if the one holding it is retired.

When a person leaves one organization and joins another, the salesperson retires their contact and creates a new one with their email address at the new organization. Their open deals need another main contact first (section 7.1). Activities logged on the old contact stay with it, while a deal's activities follow the deal's current main contact. If the person later returns, the old contact is restored, as it still holds that email address.

### 4.3 Deal

Fields:

- `sale_name` required
- `organization_id` required
- `main_contact_id` required; a contact of the deal's organization, who must be active while the deal is open
- `stage`: `new`, `qualified`, `proposal`, `negotiation`, `won`, or `lost`
- `forecast_value_cents` required, zero or more
- `probability` a whole number from 0 to 100
- `expected_close_date` required; it may be in the past
- `actual_close_date` set when Won or Lost, empty while open; defaults to today and cannot be in the future
- `actual_value_cents` required for Won, zero or more; empty otherwise
- `pipeline_position` for card order within a stage

New, Qualified, Proposal, and Negotiation are the open stages. Won and Lost are the closed stages. The fixed order and default probabilities are:

| Stage | Default probability |
|---|---|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

The defaults are defined in one backend module. A probability set by hand is kept until the stage changes. The probability of a closed deal cannot be set or edited.

A deal can be created at any stage, `new` if none is given. Creating one needs an active organization and contact, even for a closed deal. Creating one as Won needs an actual value. A deal created as Won or Lost gets a stage history entry but no timeline entry.

A deal's other details can be edited unless it is cancelled, including those of a closed deal, to correct mistakes. Changing the organization or main contact needs an active one, and the main contact must belong to the deal's organization. A closed deal may keep an organization or contact that has since been retired.

#### Stage history

Each entry has `id`, `deal_id`, `from_stage` (empty when the deal is created), `to_stage`, and `changed_at`. An entry is written when a deal is created and each time its stage changes. The sales funnel is calculated from this history.

### 4.4 Activity

Fields:

- `kind`: `user`, `stage_change`, or `reopened`
- `type`: `note`, `call`, or `email`; required for `user`, empty for other kinds
- `salesperson_name` required; filled in from settings and editable on `user` activities
- `organization_id`, `contact_id`, `deal_id`: exactly one is set
- `description` required
- `occurred_at` required, with a time zone; defaults to now and may be in the future
- `follow_up_date`, optional, on or after the local date on which the activity happened
- `follow_up_done` boolean, defaults to false

A new `user` activity needs an active organization, an active contact, or an open deal. The app writes `stage_change` and `reopened` entries itself, always linked to the deal, with the current salesperson name and time, and text such as "Moved from Proposal to Negotiation" or "Reopened from Won to Proposal". They cannot be edited.

A `user` activity can be edited while its linked record is active and, for a deal, open. This is worked out from the current state, so restoring a record or reopening a deal makes its activities editable again. Its linked record cannot be changed. Changing or clearing the follow-up date sets it to not done.

A follow-up can be marked done at any time, including on a locked activity. It cannot be marked not done again.

#### Timelines

- A deal shows its own activities.
- A contact shows their own activities and those of deals where they are the main contact.
- An organization shows its own activities and those of its contacts and deals.

Retired contacts and cancelled deals are included in these. Each activity appears once, newest first, and names the record it is linked to.

### 4.5 Settings

Local application settings:

- `salesperson_name`, required; the sample data provides a name
- `closed_deal_retention_days`, default `30`
- `deal_reopening_days`, default `30`

Both periods are positive whole numbers. Settings affect visibility and allowed actions without deleting records. A new name does not change existing activities. Reset restores the defaults.

## 5. Backend API

All endpoints return JSON, except that a refused `Host` gets a plain text `400`. A created record returns `201` and other successes `200`.

| Status | Meaning |
|---|---|
| `400` | Invalid or missing values, including a record named in the body that does not exist |
| `403` | Missing or foreign `Origin` |
| `404` | The record named in the address does not exist |
| `409` | Invalid lifecycle operation, with a clear explanation |

Errors have the shape `{detail, fields, blockers}`: a message, a message for each wrong field, and the deals (`id` and `name`) that block the operation. An unknown address returns only `detail`.

Request bodies refuse unknown fields. `PATCH` changes only the fields sent, and refuses `null` for a required one. Whole numbers cannot be fractions and are limited to 10^15. An empty `status=`, `stage=` or `include_*=` is invalid, so leave the parameter out.

`search` is trimmed and matches part of a name or other field, ignoring capital letters:

- Organizations: name, industry, and business type.
- Contacts: first and last name (together), email, and organization name.
- Deals: sale name, organization name, and main contact name.

Lists are returned in the order the records were created and are sorted in the browser.

### 5.1 Organizations

- `GET /api/organizations?search=&include_retired=`
- `POST /api/organizations`
- `GET /api/organizations/{id}?include_retired=&include_cancelled=`
- `PATCH /api/organizations/{id}`
- `POST /api/organizations/{id}/retire`
- `POST /api/organizations/{id}/restore`

The detail response includes the linked contacts and a summary of the linked deals. `include_retired=true` adds retired contacts, and `include_cancelled=true` adds cancelled deals. A detail request returns the record itself even when it is retired or cancelled.

### 5.2 Contacts

- `GET /api/contacts?search=&status=&include_retired=`
- `POST /api/contacts`
- `GET /api/contacts/{id}?include_cancelled=`
- `PATCH /api/contacts/{id}`
- `POST /api/contacts/{id}/retire`
- `POST /api/contacts/{id}/restore`

A contact includes `organization_name`, and the detail response a summary of the deals where they are the main contact. A `PATCH` that changes `organization_id` returns `409`.

Retiring or restoring a record that is already in that state changes nothing.

### 5.3 Deals and pipeline

- `GET /api/deals?search=&stage=&include_cancelled=`
- `POST /api/deals`
- `GET /api/deals/{id}`
- `PATCH /api/deals/{id}`
- `POST /api/deals/{id}/cancel`
- `POST /api/deals/{id}/restore`
- `POST /api/deals/{id}/move`
- `POST /api/deals/{id}/reopen`
- `GET /api/pipeline`

A deal includes `organization_name`, `main_contact_name`, `main_contact_retired`, `is_late`, `can_reopen` and `pipeline_position`. A cancelled deal is never late or open to reopening. The detail response adds `stage_history`, oldest first.

`PATCH` cannot change `stage`. Stages change only through `/move` and `/reopen`. A different probability on a closed deal returns `409`. A cancelled deal returns `409` on `PATCH`, `/move` and `/reopen`.

`POST /move` accepts:

- `stage`: the target stage.
- `before_deal_id`: where the card goes. Left out means the top of the column, `null` means the bottom, and a deal ID means above that card, which must be a deal in the target stage that is not cancelled.
- `actual_value_cents`: required when moving a deal into Won.
- `actual_close_date`: optional when moving to Won or Lost.

A move can reorder a card within its column, move it between open stages, or close it. A reorder changes only the position. It keeps the probability and `updated_at`, writes no history or timeline entry, and accepts no value or date. Moving a closed deal to another column returns `409`.

`POST /reopen` accepts an open stage, a new expected close date (today or later), and an optional `before_deal_id`, which works as it does for `/move`. Reopening an open deal, one past the reopening period, or one whose organization or main contact is retired returns `409`.

`POST /cancel` works at any stage. Cancelling and restoring write no history or timeline entry, and repeating either changes nothing.

`POST /restore` has an optional body with `main_contact_id`, used when the deal is open and its main contact is retired. It is then required and must be an active contact of the deal's organization. Without it the request returns `409` and the deal stays cancelled. The new contact and the restore are saved in one transaction. Sending it in any other case returns `400`. Restoring an open deal of a retired organization returns `409`. A closed deal can be restored even if its organization or contact is retired.

Each stage change, its history entry, its timeline entry, and the new positions are saved in one transaction.

The pipeline response has a column for each of the six stages and `open_totals`. Each column has its `stage`, its ordered `cards`, `totals` (count, forecast value and expected revenue of the visible cards) and `actual_value_cents` (Won only). Open totals count open deals only.

### 5.4 Activities

- `GET /api/activities?record_type=&record_id=`
- `POST /api/activities`
- `PATCH /api/activities/{id}`
- `POST /api/activities/{id}/complete-follow-up`

The list endpoint returns the timeline described in section 4.4, newest first. Each activity has `id`, `kind`, `type`, `salesperson_name`, `record_type`, `record_id`, `record_name`, `description`, `occurred_at`, `follow_up_date`, `follow_up_done` and `editable`.

A blank salesperson name on a new activity is taken from settings. `PATCH` can change only `type`, `description`, `salesperson_name`, `occurred_at` and `follow_up_date`. Completing an activity with no follow-up returns `409`.

### 5.5 Dashboard and settings

- `GET /api/dashboard`
- `GET /api/settings`
- `PATCH /api/settings`

The dashboard endpoint returns everything the landing page needs in one response, so the figures agree with each other: `headline`, `funnel` (each step with its `from_previous`), `lost`, `months` (12, oldest first, empty ones included), `follow_ups` (`overdue`, `today`, `upcoming`) and `recent_activity`.

## 6. Frontend design

The design is shown in `docs/mockups/final-dashboard.html` and `docs/mockups/final-pipeline.html`, each with a screenshot beside it. It combines the Ledger dashboard, the Today pipeline board, and an improved version of the Stages sales funnel. The mockups show the look and layout. Their data is made up, and where they differ from this document, this document applies.

Every screen is sharp, modern and professional, and works in Chrome and Edge on desktop and mobile widths. The app is light mode only.

### 6.1 Shared layout

A responsive shell with navigation for Dashboard, Organizations, Contacts, Deals, Pipeline, and Settings. The navigation runs across the top of the page, with the Accountable name on the left, and the salesperson's name and today's date on the right. The current section is marked with a Midnight pill, also on its detail pages. On small screens the navigation wraps to its own row. A "Skip to content" link comes first. Every page's tab title is "Accountable", and the icon is a funnel.

The shell is the root layout. The pages are:

| Route | Page |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/[id]` | Organization list and detail |
| `/contacts`, `/contacts/[id]` | Contact list and detail |
| `/deals`, `/deals/[id]` | Deal list and detail |
| `/pipeline` | Pipeline board |
| `/settings` | Settings |

Any other address, including a detail address whose ID is not a positive whole number, shows "Page not found" with a link to the dashboard. An ID with no record shows the server's message with "Try again".

Components that load data or respond to the user, including tables, charts, and the board, are client components.

Below 768px wide:

- Tables become a list of cards with the same actions. The search box stays, and a sort menu replaces the headings.
- Recent activity stacks each row's values and hides its headings.
- The board scrolls sideways, one column at a time. It also scrolls at any width too narrow for six columns.
- Forms have one column.
- Dashboard panels stack in this order: headline figures, follow-ups, funnel, charts, recent activity.

The brand guidelines in the project's `brand` skill take priority over any general design guidance:

- Light background: `#F0F4F5`
- White rounded panels and cards
- Midnight ink: `#073B4C`
- Sea Green: `#06D6A0`
- Marigold: `#FFC145`
- Coral: `#F78C6B`
- Cerulean: `#118AB2`
- Raspberry: `#EF476F`

Use Instrument Sans for headings and body text, Instrument Serif only for a restrained accent, and JetBrains Mono for money, counts, dates, and identifiers where useful. The font files are bundled with the app and loaded with `next/font/local`. Do not use `next/font/google`, which downloads them. Panels have rounded corners and no decorative one-edge borders. Avoid excessive gradients. Labels and actions use plain business English.

Money is always displayed with a US dollar sign, placed and written as the browser's locale does for US dollars, such as `US$12,500` in British English. Whole dollars show no decimals. Use accessible contrast and visible focus states. Charts must have text labels or summaries so the information is not available only through color.

#### Text contrast

Sea Green, Marigold, and Coral fills take Midnight text. White on Cerulean or Raspberry is only for large text (24px, or 19px bold). Small text uses these darker shades, which pass 4.5:1 with white or as text on white and the page background:

| Colour | Darker shade |
|---|---|
| Sea Green | `#047857` |
| Marigold | `#8A5A00` |
| Coral | `#A8431F` |
| Cerulean | `#0D6E8D` |
| Raspberry | `#C42A50` |

#### Stage colours

New is Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, and Won Raspberry. Lost is a muted Midnight tint, `#5F7A86`. Every stage is also named in text.

### 6.2 Dashboard

From top to bottom, the dashboard shows:

1. **Headline figures:** "Open pipeline" (forecast value), "Expected revenue", "Won this month" (actual value) and "Deals won this month". Figures are large, in JetBrains Mono, side by side in one panel.
2. **Sales funnel and follow-ups**, side by side, with the funnel the wider of the two. At 1100px wide and below, each takes the full width.
3. **Monthly charts** for the last 12 months, including this one: a line chart, "Won revenue by month", and a bar chart, "Deals won by month". Points and bars are labelled with their values, shortened for revenue (such as `$18.5k`). A line chart value that would overlap another is left out, and on narrow screens every other month may be labelled on the line chart and the month axes. Screen readers get each month's exact figure.
4. **Recent activity:** the latest 10 entries, including stage changes and reopenings, as a table of date, type, record (a link), and description.

The funnel is the pipeline visual. It has a step for New, Qualified, Proposal, Negotiation, and Won. Each step shows the number and forecast value of deals that reached it, across all deals that are not cancelled:

- A deal reaches the highest open stage in its history, and all the stages before it. A deal with no open stage in its history counts in New.
- Only deals that are Won now count in the Won step, and they count in every step before it.
- The number and forecast value of Lost deals are shown with the funnel.

It is drawn as a funnel shape, one band per step in the stage colour:

- Each band narrows from a top width in proportion to its number of deals to a bottom width in proportion to the next step's. The Won band keeps its width. A very small step keeps a minimum width so that it can still be seen.
- The bands share the height of the panel, with a thin gap between them.
- Beside the shape, aligned in columns with headings, are the stage name, the number of deals, the forecast value, and "From previous".
- "From previous" is the step's number of deals as a whole percentage of the step before, rounded half up. It is empty for New, and when the step before has no deals.
- No text sits inside the bands.
- On narrow screens, the forecast value moves under the number of deals, and the shape stays.

The follow-up list shows every follow-up not yet done, grouped as Overdue, Today, and Upcoming, soonest first. Empty groups are left out. Each shows its date, description and record, and can be marked done there. Recent activity and follow-ups leave out entries linked directly to a retired organization or contact, or a cancelled deal, until it is restored.

The page updates after changes that affect its figures.

### 6.3 Tables

| Table | Columns | Actions |
|---|---|---|
| Organizations | Name, Industry, Business type, Average revenue, Employees | Edit, Retire |
| Contacts | Name, Organization, Email, Phone, Status | Edit, Retire |
| Deals | Sale, Organization, Main contact, Stage, Forecast value, Probability, Close date (actual, else expected) | Edit, Move to or Reopen, Cancel deal |

Each has:

- A search box that filters as the user types.
- Headings that sort ascending or descending, by the first column to start with. Text sorts ignoring capitals, with numbers in numeric order, and empty values come last. Stages sort in pipeline order. The narrow-screen sort menu offers each column "low to high" and "high to low".
- An add action.
- An include switch: "Include retired", or "Include cancelled" on deals.
- Empty, loading and error states. The empty message says whether there are no records or none match.

Names link to detail pages, as does the organization on the Contacts and Deals tables. Rows are marked Retired, Cancelled or Late. A retired or cancelled row offers only Restore. A closed deal past the reopening period has no Move to or Reopen. Search, filters and sorting reset on leaving the page.

The Contacts table also has a status filter, "All statuses" to start with.

Retire and cancel confirmations explain linked-record effects before the user confirms. A blocked retirement then lists the open deals in the way, with links, and says to close or cancel them first. In the deal confirmation the buttons are Cancel deal and Keep deal, so that "Cancel" never means two things.

If an open deal's main contact is retired, restoring it first asks for a new one from the organization's active contacts, with the buttons Restore deal and Keep cancelled. If the organization has no active contact, the dialog says to add one first and links to the Contacts page. If the organization is retired, it says to restore that first. Other restores happen at once.

### 6.4 Detail pages

Organization, contact, and deal pages have a link back to their list, the record's fields ("Not recorded" for blank ones), linked records, and a newest-first timeline. Active records offer Edit and Retire or Cancel deal. Retired and cancelled ones are tagged and offer Restore. Active records and open deals show an Add activity action.

- **Organization:** industry, business type, address, website (as plain text), average revenue, average employees and notes; its contacts (name, email, status, with "Include retired"); and its deals (with "Include cancelled").
- **Contact:** organization, email, phone, occupation and status; and the deals where they are the main contact (with "Include cancelled").
- **Deal:** organization and main contact (tagged if retired), stage, forecast value, probability, expected or actual close date, actual value when present, whether it is late (open) or can be reopened (closed), and its stage history, oldest first. Open deals offer Move to, and closed deals offer Reopen while the period lasts.

Linked deal tables show sale, stage, forecast value and close date. They have sorting, where stages sort by name, but no search or row actions.

Each timeline entry shows its type (or "Stage change" or "Reopened"), record, date and time, salesperson, description, and any follow-up date, with a Done tag or a Mark done action. A `user` activity that is locked is marked as read-only, and still offers Mark done. An unlocked one can be edited.

### 6.5 Pipeline board

One column for each stage. Above the board, a heading sentence gives the number of open deals, their forecast value, and their expected revenue, next to an Add deal action.

Each column is a white panel headed by the stage name, a bar in the stage colour, and its totals: Forecast, Expected and, for Won, Actual. An empty column has no totals. Each column ends with an Add deal action.

Each card shows sale name (a link), organization, forecast value, probability, and close date, and a Won card also shows its actual value. A bar under the forecast value, in the stage colour, compares it with the largest forecast value on the board. The bar is decoration only, as the value is written above it. Late deals have a Raspberry marker and the word "Late".

Support:

- Dragging between open columns changes stage and probability.
- Dropping within a column keeps the exact card position.
- Adding a deal from a column starts it in that stage.
- Dropping a card on Won opens a dialog for actual value (filled in with the forecast value) and close date (filled in with today). Cancel puts the card back.
- Dropping a card on Lost asks for confirmation and a close date.
- Dropping a closed card on an open column opens the reopen dialog for that stage, and the reopened card stays where it was dropped. Outside the reopening period, or on the other closed column, the card goes back with a short explanation.

New and restored deals, deals reopened without dragging, and deals moved with Move to go to the top of the column.

Cards can be dragged by mouse, by touch after a short press (a swipe scrolls), or by keyboard: Space or Enter picks up and drops, arrow keys move, and Escape cancels. Moves are announced to screen readers, and focus follows the card. The target column is highlighted while dragging. A moved card shows in its new place at once and goes back if the move is refused. Open cards also have a Move to menu listing every other stage, and closed cards have Reopen while the period lasts, so changing stage never depends on dragging.

### 6.6 Forms and dialogs

Forms open in dialogs. Closing one discards what was typed. Forms validate required fields before submission and display API validation beside the relevant field. Save is disabled while sending. Failed saves keep the user's input and show the error.

- **Organization:** the fields in section 4.1. Average revenue is typed in dollars, with up to two decimals.
- **Contact:** the fields in section 4.2, with status Lead to start with and only active organizations to choose from. The edit form shows the organization but does not change it.
- **Deal:** sale name, organization, main contact, forecast value and expected close date. Only active organizations and their active contacts can be chosen, plus the deal's current ones marked "(retired)". Changing the organization clears the main contact. Stage can be chosen only when adding, and is New or the column's stage to start with. Probability is shown for open stages only, and may be left blank when adding to use the stage's. Closed stages show the actual close date, and Won the actual value. The edit form does not change the stage.
- **Activity:** type (Note to start with), date and time (now), salesperson (from settings), description, and an optional follow-up date. The record is the one whose page it is.
- **Reopen:** stage (New, or the column dropped on) and a new expected close date. It explains that the actual date and value are cleared and the stage's probability applies.
- **Lost:** the close date (today), with a warning that activities will be locked.
- **Settings:** "Your name", "Days closed deals stay on the board" and "Days closed deals can be reopened", with one Save settings button.

Retiring, cancelling, closing and reopening ask for confirmation. Moving between open stages, marking a follow-up done and most restores do not.

### 6.7 Loading, errors and messages

A page shows "Loading..." while it waits. A failed load shows the server's message with "Try again", or says that the server cannot be reached. Failed requests are not retried automatically. If a reload fails, lists and detail pages keep their content with the error above it, the dashboard and timelines show the error in place of their content, and the board and Settings keep what they had without a message.

Data is reloaded after every change, whether it succeeded or not, and when the window regains focus.

A successful change shows a short message for five seconds at the bottom right, such as "Contact added." or "Settings saved.". Reordering a card shows none. A failed move or follow-up shows its error there.

## 7. Lifecycle rules

### 7.1 Retirement and cancellation

Organizations and contacts are retired. Deals are cancelled, and the screens call them Cancelled. Neither is deletion. The API records `retired_at` or `cancelled_at`, and restoring clears it. Retiring or cancelling a record never changes the records linked to it.

Cancelled is not a pipeline stage. A cancelled deal keeps its stage and returns to it when restored. Lost is a sale that did not happen and still counts in the figures. Cancelled is a deal that no longer counts at all.

| Record | When it cannot be retired | What the confirmation says |
|---|---|---|
| Organization | It has an open deal | Its contacts and closed deals stay. No new contacts or deals can be added to it. |
| Contact | They are the main contact of an open deal | Their closed deals stay and still show their name. |
| Deal | Never | It leaves the board, totals, and dashboard, including won revenue if it was Won. |

All three confirmations also say that the record's activities are locked and its follow-ups are hidden from the dashboard. A blocked retirement returns `409` and lists the open deals in the way. A cancelled deal does not block retirement.

A retired organization or contact, or a cancelled deal, is read-only until restored. It cannot be chosen in forms or receive new activities. The contacts of a retired organization are not retired with it, so they can still be edited and receive activities. Restoring an open deal, or reopening a closed one, needs an active organization and main contact. If the main contact of a cancelled open deal has been retired, the salesperson chooses a new one as part of restoring it (section 5.3). If the main contact of a closed deal has been retired, the salesperson edits the deal to choose another before reopening it.

### 7.2 Closed deals

Closing a deal sets the actual close date, adds a timeline entry, and locks its activities.

A closed card stays on the board while today is no later than the actual close date plus the retention period. After that it leaves the board only. It is still listed on the Deals page, on its linked records, and in the dashboard figures.

### 7.3 Reopening

A closed deal can be reopened while today is no later than the actual close date plus the reopening period. This does not depend on whether its card is still on the board.

The user chooses an open stage and a new expected close date. Reopening clears the actual close date and actual value, applies the stage's default probability, and adds an entry such as "Reopened from Won to Proposal".

### 7.4 Late deals and follow-ups

A deal is late when it is open, not cancelled, and its expected close date is before today. A follow-up is overdue when its date is before today and it is not done.

## 8. Sample data

Sample data gives every screen something to show the first time the app starts: 12 organizations across several industries, two contacts for each (between them at all three statuses), and 42 deals in every stage, including wins and losses from past months, future and late deals, a reopened deal, skipped stages and some probabilities set by hand. Activities include upcoming and overdue follow-ups, and every deal has stage history. Nothing is retired or cancelled. Email addresses and phone numbers are made up. The salesperson is Sam Carter.

Dates are set relative to the day of seeding, so late deals, follow-ups, and monthly charts stay meaningful. Otherwise the data is the same every time.

## 9. Testing and quality gates

`npm test` must pass, with at least 80% backend line coverage, and `npm run check` must report no errors (black, ruff, mypy strict, ESLint, the TypeScript check, and both sets of layer rules).

### 9.1 Backend tests

pytest covers:

- Schema creation and deterministic seeding.
- CRUD validation for each record type.
- Search, filtering, include-retired, and include-cancelled behavior.
- Expected revenue, funnel, and dashboard calculations.
- Stage transitions, default probabilities, and stage history.
- Position updates within and between pipeline columns, including reorders that leave probability and timeline unchanged.
- Won/Lost rules, actual value rules, retention, and reopening.
- Rejected changes: stage through `PATCH`, moving a closed deal, blocked retirement, a duplicate email, a change of a contact's organization, restoring a deal without a new main contact when the old one is retired, and a missing or foreign `Origin`.
- Activity editability, timeline roll-up, and marking a locked follow-up done.
- Reset and settings behavior.

### 9.2 Frontend tests

Vitest covers:

- Form validation and API error display.
- Money, date, probability, late-deal, and follow-up formatting.
- Dashboard view-model calculations.
- Pipeline move payloads and rendered totals.
- Retire, cancel, restore, close, and reopen UI states.
- Table sorting.

### 9.3 Browser tests

Playwright Test runs in `e2e/` with the installed Google Chrome. The tests reset a database of their own (`data/e2e/accountable.db`) and start the application themselves, on ports 3100 and 8100. They never reuse a server that is already running. A test fails on any console error it did not expect, or any request that leaves the computer.

The frontend is tested as a production build (`next build`, then `next start`), because Next.js allows only one dev server per project. The build is made with the test backend's address, since rewrites are fixed at build time.

They cover a salesperson's journey:

1. Start with seeded data on the dashboard.
2. Search, add, edit, retire or cancel, include, and restore records.
3. Add an activity and follow-up, then mark the follow-up done.
4. Move a deal across stages and verify probability, order, totals, and timeline.
5. Close a deal as Won with actual value and verify dashboard changes.
6. Reopen a closed deal with a new close date.
7. Verify responsive layouts at desktop and mobile widths.

Passing tests is not enough to call a change done. Use what it affects in a real browser, in Chrome and Edge, check each screen by eye and keyboard access for important actions, and confirm the console has no errors.
