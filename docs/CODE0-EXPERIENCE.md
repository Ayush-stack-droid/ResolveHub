# Code0 development experience

I used Code0 in VS Code with GitHub Copilot CLI. ChatGPT also assisted with the initial application, troubleshooting, implementation examples, tests and documentation. The following entries distinguish recommendations, edits and independent checks.

## 1. Understand the application

**Code0 contribution.** I asked for a read-only walkthrough of the React pages, Express endpoints, MongoDB relationships and authentication flow. Code0 explained how role-based ticket lists and dashboard totals relate to the current user.

**Independent check and outcome.** I compared that explanation with my manual walkthrough of administrator login, ticket creation, editing, assignment, priority and status changes, filtering, comments, deletion, logout and requester registration. I used the walkthrough to identify which behaviors to verify in the API tests. This activity required no code changes.

## 2. Fix Windows test startup

**Code0 contribution.** After resolving a MongoDB startup failure in the demo, I asked Code0 to check both automated test launchers for the same Unix-only option. It added a platform check in `server/tests/api.test.js` and `docs/smoke.mjs` to omit `--nounixsocket` on Windows.

**Independent check and outcome.** I ran `npm.cmd test`, `node --check docs/smoke.mjs`, installed Chromium with Playwright and ran `npm.cmd run test:e2e`. All 16 tests present at that stage and the browser workflow passed on Windows.

## 3. Review and update dependencies

**Code0 contribution.** Code0 reviewed five npm audit findings and proposed upgrades. Its automated task could not find the local checkout. I used its dependency recommendations and applied the changes manually.

**Independent check and outcome.** I installed Mongoose 9.13.6, Zod 4.6.7 and mongodb-memory-server 12.1.0 in the server workspace. I reran the audit, API tests, build, lint and end-to-end workflow. The audit count fell from four critical and one high finding to zero reported findings. All 16 tests present at this stage passed.

## 4. Consolidate ticket rules

**Code0 contribution.** A read-only review identified duplicate rules, a large ticket detail component and a controller with several responsibilities. I chose to consolidate the duplicated rules because the UI and API both depend on them. I deferred the broader component and service changes.

**Independent check and outcome.** I moved statuses, priorities, categories and transitions into `shared/ticketRules.js` and re-exported them through the client and server constants modules. Display helpers stayed in the client. Lint, build, all 16 existing API tests and the browser smoke test passed after the change.

## 5. Expand integration tests

**Code0 contribution.** Code0 reviewed the existing suite and proposed five additional cases covering maximum ticket field lengths, invalid transitions from Closed, simultaneous registrations, comment length and pagination bounds.

**Independent check and outcome.** I added the cases to `server/tests/api.test.js` and ran the full suite on Windows. All 21 tests passed with no failures or skips. Lint, build and the Chromium workflow passed. The audit reported zero vulnerabilities in that run.

See the [verification report](TESTING.md) for the observed results and test boundaries.
