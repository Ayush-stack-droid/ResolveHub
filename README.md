# ResolveHub

ResolveHub is a MERN application for reporting and tracking IT incidents. A requester can follow an issue from the first report to resolution. An administrator can prioritize the queue, assign an owner, and record progress in one place.

## Live Demo

🌐 [Launch ResolveHub](https://resolvehub-9qqz.onrender.com)

[API Health Check](https://resolvehub-9qqz.onrender.com/api/health)

Users can register a new account to explore the application.

The application is hosted on Render's free tier.
The initial request may take some time after inactivity.

![ResolveHub dashboard with ticket counts, status distribution and recent incidents](screenshots/02-dashboard.png)

## Try the local demo

Use Node.js 24 and npm. Run these commands from the directory containing the root `package.json`, `client`, and `server`. The first run needs internet access for packages and the MongoDB binary.

```sh
npm ci
npm run demo
```

Open **http://localhost:5000** and use the temporary administrator credentials printed in the terminal. On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution is restricted.

The demo starts an isolated MongoDB process with 12 fictional tickets. Stopping it discards changes. To keep records across restarts, use [persistent setup](#persistent-setup).

### Walkthrough

1. Sign in as the administrator, filter the queue by priority and open a ticket.
2. Assign it to yourself, change its status to **In Progress** and post a comment. Check the activity history and **My queue**.
3. Resolve the ticket and check the dashboard totals.
4. Sign out and register a requester. Create a ticket and compare the requester's view with the administrator's queue.

[Sign in](screenshots/01-login.png) · [Ticket list](screenshots/03-ticket-list.png) · [Ticket details](screenshots/04-ticket-detail.png) · [New ticket](screenshots/05-new-ticket.png) · [Mobile dashboard](screenshots/06-mobile-dashboard.png)

## Permissions and workflow

| Action | Requester | Administrator |
| --- | --- | --- |
| Create tickets | Yes | Yes |
| Read tickets and dashboard statistics | Own tickets | All tickets |
| Edit details or delete | Own open tickets | All tickets |
| Assign owners and change status | No | Yes |
| Comment | Own tickets unless closed | All tickets unless closed |

The usual workflow is **Open → In Progress → Resolved → Closed**. Administrators can also resolve or close tickets directly, return a resolved ticket to investigation and reopen a closed ticket. Only administrators can be assigned tickets.

Search matches the ticket code, title or description. Filters include status, category and priority. Pagination and sorting run on the server. The dashboard calculates completion as the share of tickets marked Resolved or Closed.

## Architecture

This npm workspace contains a React client, an Express API and shared ticket rules.

| Location | Responsibility |
| --- | --- |
| `client/src` | React, React Router, Fetch API client, authentication context and responsive CSS |
| `shared/ticketRules.js` | Statuses, priorities, categories and permitted status transitions |
| `server/src/routes` and `middleware` | Express routes, JWT verification and administrator checks |
| `server/src/controllers` and `utils` | Zod request validation, ownership checks, ticket updates and error responses |
| `server/src/models` | Mongoose schemas, indexes and MongoDB persistence |
| `server/tests` and `docs/smoke.mjs` | Node test runner, Supertest and Playwright |

A ticket references its creator and optional assignee. It embeds comments and recent activity so a single ticket view can show the conversation and history. The API checks permissions on each protected request and scopes dashboard queries to the current user. Passwords are hashed with bcrypt. Public registration creates requesters only.

See the [REST API reference](docs/API.md) for endpoints, example requests and response codes.

## Persistent setup

1. Start local MongoDB or configure MongoDB Atlas. For Atlas, allow your development machine's public IP and create a database user with read/write access to the intended database. Keep database credentials separate from the application administrator account.
2. Run `npm ci` if dependencies are not installed. If `server/.env` does not already exist, copy `server/.env.example` to `server/.env`.
3. Configure the following values in that private file. Keep it out of Git.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Local example `mongodb://127.0.0.1:27017/resolvehub` or an Atlas URI with `/resolvehub` before the query string |
| `JWT_SECRET` | A unique random secret of at least 32 characters |
| `PORT` | `5000` for the default Vite proxy |
| `CLIENT_ORIGIN` | `http://localhost:5173` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Initial administrator details for seeding. Choose a unique password of 8–72 ASCII characters |
| `SEED_DEMO` | `false` by default. Set to `true` only to load 12 example tickets in a development database |
| `USE_GOOGLE_DNS` | Optional. Leave disabled unless the local network cannot resolve Atlas SRV records and Google Public DNS is permitted |

Generate a JWT secret locally and save it privately.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Stop any running demo before starting the development servers.

```sh
npm run seed
npm run dev
```

The seed command creates the administrator if absent and preserves an existing administrator's password. Vite serves the frontend at **http://localhost:5173** and proxies API requests to Express. Check **http://localhost:5000/api/health** for database connectivity.

To verify persistence, create a ticket, record its ID, stop the servers and run `npm run dev` again. Sign in and look up the same ID without reseeding.

For a single-server build, run `npm run build` followed by `npm start`. Express serves the compiled UI and API on port 5000 by default.

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

The Windows verification run passed all **21 API integration tests**, lint, the production build and the Chromium smoke test. The audit reported zero known vulnerabilities in that run. The browser test uses a temporary database and regenerates the screenshots. The separate Atlas restart check confirmed that a newly created ticket persisted.

[Verification report](docs/TESTING.md) · [GitHub Actions workflow](.github/workflows/ci.yml)

## AI development experience

ChatGPT assisted with the initial implementation, debugging, test examples and documentation. I used Code0 in VS Code for five activities and checked the results through manual workflows and automated tests.

| Code0 activity | Decision and outcome |
| --- | --- |
| Application walkthrough | Compared the described ticket lifecycle with the working UI |
| Windows debugging | Verified Code0's platform checks in both test launchers |
| Dependency review | Applied the recommended upgrades manually and reran the audit and tests |
| Maintainability review | Consolidated duplicated ticket rules into a shared module |
| Test design | Added five boundary and consistency tests, bringing the suite to 21 |

[Detailed Code0 activities and independent checks](docs/CODE0-EXPERIENCE.md)

## Known limitations

- The application has one workspace. All administrators can see its tickets.
- JWTs expire after eight hours. Sign-out clears the token from the current tab. There is no server-side token revocation or password reset.
- Tickets retain the latest 100 activity entries and accept up to 100 comments. Deleting a ticket also deletes its embedded history.
- Browser verification covered Chromium. The automated tests use temporary databases. Atlas persistence was checked manually.
