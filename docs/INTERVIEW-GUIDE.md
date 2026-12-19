# ResolveHub — explain your project

## 60-second walkthrough

ResolveHub is a small MERN application for IT support. Requesters create incidents with a title, description, priority and category. Administrators see a global queue, assign ownership and manage the ticket lifecycle. Both can add comments to accessible, non-closed tickets. The dashboard gets aggregated ticket counts from MongoDB, rather than hard-coded statistics. React handles navigation, forms and loading/error states; Express validates requests, enforces ownership, applies business rules and stores data with Mongoose.

## Questions you should be able to answer

1. **Why MERN?** JavaScript is shared across UI and API, Express provides REST routing, MongoDB supports the user and ticket documents, and React renders a reactive interface.
2. **Why is passwordHash excluded?** Passwords are hashed with bcrypt at cost 12; the original password is never stored. Mongoose omits the hash unless the login handler explicitly requests it. The JSON transform also strips it.
3. **Authentication vs authorization?** JWT proves identity, the middleware rereads the current role from MongoDB, and scopeFor/getAccessible restrict tickets. Server permissions, not hidden UI buttons, prevent cross-user access.
4. **Where is the JWT stored?** In the browser's sessionStorage, or in a Bearer token API client. It expires after eight hours. This is convenient for an assessment but production should consider HttpOnly same-site cookies and stronger session controls.
5. **Why validation twice?** Zod validates the API request early and provides structured errors, while Mongoose validates persistence constraints. Strict payloads prevent unexpectedly accepted fields.
6. **Explain route -> controller -> database.** The router authenticates then calls the named controller; the controller validates and applies authorization/business logic; Mongoose performs the query and populates safe user details; Express serializes the response.
7. **Why embed comments and activity?** For a small incident tracker, embedded arrays simplify reading a ticket with its history. Limits protect document size, but larger deployments should use separate collections and durable audit records.
8. **How do search and pagination work?** Search escapes regex metacharacters before partial matching. The validated query filters status, priority, category and assignment. Stable sort with _id, skip, and limit provide pagination.
9. **How are dashboard counts produced?** The stats endpoint applies the same role scope, then uses MongoDB aggregation group stages by status/priority to build counts.
10. **What happens when two users edit simultaneously?** Mongoose optimistic concurrency checks the document version; an overlapping write can produce 409, which prompts refresh/retry.
11. **How did you test?** API integration tests use Supertest and an isolated real MongoDB process; the browser smoke script uses Playwright with a seeded temporary MongoDB, and checks actual React workflows. Verify the saved results and run the commands yourself.
12. **What would you improve for production?** Email verification, password reset, durable sessions with revocation, per-team authorization, pagination for comments, full-text indexes, observability, backups and immutable audit history.

## Suggested demo flow

1. Run the local demo or set up your own MongoDB and seed a demo workspace.
2. Sign in as admin. Show real dashboard counts, change a filter, search a title.
3. Create a ticket, assign it, move to In Progress, comment, then resolve it.
4. Register a requester. Show they cannot see admin tickets or update administrative fields.
5. Show the API test summary, folder structure, and actual Code0 notes. Explain choices in your own words.
