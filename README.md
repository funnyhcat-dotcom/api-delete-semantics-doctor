# api-delete-semantics-doctor

A tiny zero-dependency CLI that grades API documentation for delete behavior. It helps teams avoid the classic integration mess around soft delete, hard delete, `204` vs `404`, restore windows, cascade rules, and audit/compliance expectations.

## Why people use it

Delete endpoints look simple until customers ask:

- Is deletion soft or permanent?
- Is `DELETE` idempotent?
- Should a repeated delete return `204`, `404`, or `410`?
- Can the object be restored?
- What happens to child resources?
- Is there an audit log and privacy retention policy?

`api-delete-semantics-doctor` turns those questions into a repeatable score.

## Run

```bash
npx api-delete-semantics-doctor docs/delete.md
npx api-delete-semantics-doctor README.md --min-score 90
npx api-delete-semantics-doctor docs/delete.md --json
```

No dependencies. Node.js 18+.

## What it checks

- `DELETE` endpoint paths and request shape
- Soft delete vs hard delete
- Idempotency, retries, and repeated deletes
- Status codes: `204`, `200`, `202`, `404`, `410`, `409`
- Async deletion jobs and polling
- Restore/undo windows and retention periods
- Cascade/dependency behavior and conflicts
- Authorization, tenant/workspace ownership, and scopes
- Audit logs with actor/reason/request id
- Privacy, PII erasure, GDPR, purge, and backup retention
- Concrete curl, HTTP, and JSON examples
- Error response shape
- Compatibility/versioning when semantics change

## CLI

```text
api-delete-semantics-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
