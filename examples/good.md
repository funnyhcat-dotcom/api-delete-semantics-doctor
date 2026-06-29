# Delete semantics

Delete behavior is documented per resource so clients know whether data is soft deleted, hard deleted, restorable, or permanently purged.

## DELETE endpoints

| Method | Endpoint | Behavior | Success status | Repeated delete |
|---|---|---|---|---|
| DELETE | `/v1/projects/{id}` | soft delete with `deleted_at` tombstone | `204 No Content` | `204 No Content` for idempotency |
| DELETE | `/v1/files/{id}` | async hard delete because blobs may be large | `202 Accepted` | returns same job while pending |
| DELETE | `/v1/audit-events/{id}` | not allowed | `409 Conflict` | `409 Conflict` |

DELETE requests do not require a request body. Clients may include an optional `reason` field only on endpoints that explicitly document it.

```bash
curl -X DELETE 'https://api.example.com/v1/projects/prj_123' \
  -H 'Authorization: Bearer TOKEN'
```

```http
HTTP/1.1 204 No Content
```

## Soft delete, hard delete, and restore

Projects use soft delete. The API sets `deleted_at`, hides the project from default list responses, and keeps a tombstone for idempotent retries. Owners can restore the project for 30 days with `POST /v1/projects/{id}/restore`. After the retention grace period, a background purge performs hard delete and removes recoverable data from primary storage.

Files use async hard delete. A successful request returns `202 Accepted` with a delete job URL. Clients poll the operation until the status is `succeeded`, `failed`, or `pending`.

```json
{
  "id": "deljob_123",
  "status": "pending",
  "resource_id": "file_123",
  "operation": "hard_delete"
}
```

## Idempotency and status codes

DELETE is idempotent. Retrying after a network timeout is safe. Repeated delete of a soft-deleted resource returns `204 No Content` while the tombstone exists. After permanent purge, lookup may return `410 Gone` for 30 days, then `404 Not Found` when no tombstone remains.

- `204 No Content`: delete completed or was already deleted idempotently.
- `200 OK`: only used by endpoints that return a deletion receipt.
- `202 Accepted`: async deletion started or is still pending.
- `404 Not Found`: resource never existed or tombstone expired.
- `410 Gone`: resource was deleted and a tombstone is still visible.
- `409 Conflict`: dependent resources block deletion.

## Cascade, dependencies, and conflicts

Project deletion cascades to child API keys only after they are revoked. Linked invoices and audit events are retained for compliance. If a project has active dependent jobs, deletion returns `409 Conflict` with details and no partial cascade occurs.

```json
{
  "error": {
    "code": "delete_conflict",
    "message": "Project has active child jobs",
    "details": [{ "field": "jobs", "reason": "dependent resources must finish before delete" }]
  }
}
```

## Authorization, audit log, and privacy

Only owners or admins with the `project:delete` permission can delete a project inside their tenant/workspace scope. Every deletion writes an audit log event with actor, role, timestamp, request id, deleted_by, resource id, reason, and source IP. Privacy requests for PII erasure follow GDPR data deletion rules: personal data is purged from primary systems within 30 days and from backups according to the retention schedule.

## Compatibility

Changing soft delete to hard delete, changing `204` to `404` for repeated deletes, or adding a new cascade target is a breaking change. Such changes require a new API version, migration guide, and deprecation window.
