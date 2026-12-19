# REST API reference

Development base URL: `http://localhost:5000/api`. JSON request/response; protected endpoints require `Authorization: Bearer <token>`.

| Method | Path                  | Access                        | Success                           |
| ------ | --------------------- | ----------------------------- | --------------------------------- |
| GET    | /health               | Public                        | 200 (503 if database unavailable) |
| POST   | /auth/register        | Public                        | 201                               |
| POST   | /auth/login           | Public                        | 200                               |
| GET    | /auth/me              | Authenticated                 | 200                               |
| GET    | /auth/team            | Admin                         | 200                               |
| GET    | /tickets              | Authenticated; scoped         | 200                               |
| GET    | /tickets/stats        | Authenticated; scoped         | 200                               |
| POST   | /tickets              | Authenticated                 | 201                               |
| GET    | /tickets/:id          | Owner or admin                | 200                               |
| PATCH  | /tickets/:id          | Owner of open ticket or admin | 200                               |
| POST   | /tickets/:id/comments | Owner or admin, not closed    | 201                               |
| DELETE | /tickets/:id          | Owner of open ticket or admin | 204                               |

## Requests

Register: `{"name":"Demo Requester","email":"requester@example.test","password":"CreateYourOwnPassword"}`. Registration always creates a requester (role cannot be chosen).

Login: `{"email":"requester@example.test","password":"CreateYourOwnPassword"}`. Both auth endpoints return `{user,token}`.

Create ticket:

```json
{
  "title": "VPN connection fails",
  "description": "The VPN client returns a timeout error while connecting.",
  "category": "Network",
  "priority": "High"
}
```

Create returns `{ticket}`, with code, MongoDB ID, requester, comments, activity, and status Open. Status and assignee are not accepted on creation.

Update: send only changed fields. Admin can send `{"status":"In Progress","assignee":"<admin MongoDB ObjectId>"}`. Send `null` to remove assignment. Valid transitions: Open -> In Progress/Resolved/Closed; In Progress -> Open/Resolved/Closed; Resolved -> In Progress/Closed; Closed -> Open.

Comment: `{"body":"Investigating the VPN logs."}`.

List parameters: `search`, `status`, `priority`, `category`, `completion=1` (Resolved or Closed), `assigned=me|unassigned`, `sort=newest|oldest|updated`, `page=1`, `limit=8` (max 50). Returns `{items,total,page,pages}`.

Statistics: returns `{total,status,priority,recent}` for accessible tickets.

Categories: Infrastructure, Network, Application, Security, Access, Other. Priorities: Low, Medium, High, Critical.

## Error format

```json
{
  "message": "Please check the submitted information.",
  "details": [{ "field": "title", "message": "String must contain at least 5 character(s)" }]
}
```

Common statuses: 400 invalid request, 401 invalid or expired session, 403 insufficient permissions, 404 missing/inaccessible ticket, 409 duplicate or state conflict, 413 oversized request, 429 too many auth requests, 500 unexpected failure. API never returns password hashes or stack traces.
