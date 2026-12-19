# ResolveHub verification report

The Windows run used Node.js 24.15.0 and npm 11.12.1. Commands were run from the project root.

| Check | Observed result |
| --- | --- |
| `npm.cmd test` | 21 passed, 0 failed, 0 skipped in 5.47 seconds |
| `npm.cmd run lint` | ESLint completed without reported errors |
| `npm.cmd run build` | Vite compiled 1,603 modules in 2.98 seconds |
| `npm.cmd run test:e2e` | Chromium workflow passed and generated screenshots |
| `npm.cmd audit` | Zero reported vulnerabilities at the time of the check |
| Atlas restart check | A newly created ticket remained available after restarting the development servers |

## API coverage

The Node test runner and Supertest exercise Express with an isolated MongoDB process. The original 16 cases cover health, registration, password hashing, sign-in, JWT rejection, ownership, administrator access, ticket creation, editing, assignment, deletion, comments, filtering, sorting, dashboard counts and malformed requests.

Five additional cases verify the following behavior.

| Scenario | Expected and observed behavior |
| --- | --- |
| Ticket field limits | Accept a title of 120 characters and description of 3,000. Reject 121 or 3,001 with HTTP 400 |
| Closed ticket transition | Reject Closed → Resolved with HTTP 400 and preserve status, activity count and document version |
| Concurrent registration | Return one HTTP 201 and one HTTP 409 for two simultaneous requests using the same email. Store one account |
| Comment limit | Accept 2,000 characters and reject 2,001 with HTTP 400. Store only the accepted comment |
| Pagination | Reject pages 0 and 10,001. Accept page 10,000 with an empty result and correct count when only one ticket exists |

## Browser and persistence checks

The Playwright smoke script checks sign-in, dashboard rendering, filtering, search, assignment, status updates, comments, the assigned queue, creation, reload, deletion, registration, requester scope and mobile navigation. Run the production build first. The script regenerates the screenshots using fictional data.

The Atlas check was separate. The development server used persistent storage. After creating a ticket and restarting the server, the same ticket was still available. This check confirms persistence across that restart. It does not test backup recovery.

## Environment findings

- The Windows MongoDB process rejected a Unix-specific startup flag. The test launchers now omit that flag on Windows.
- A mobile hotspot refused an Atlas SRV lookup. A process-level DNS override enabled seeding. Network-specific DNS settings should remain optional.
- The included GitHub Actions workflow runs lint, build and API tests. Its hosted execution and other browsers were outside this verification run.
