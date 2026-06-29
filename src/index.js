const CHECKS = [
  { id: 'delete-method', points: 8, message: 'Documents DELETE endpoints and request shape.', test: t => /(DELETE|delete endpoint|delete route|remove)/i.test(t) && /(\/v\d+\/|endpoint|resource|path|id)/i.test(t) },
  { id: 'soft-hard-delete', points: 10, message: 'Explains soft delete vs hard delete.', test: t => /(soft delete|hard delete|permanent delete|deleted_at|tombstone|trash|archive)/i.test(t) },
  { id: 'idempotency', points: 9, message: 'Explains idempotency and repeated deletes.', test: t => /(idempotent|idempotency|repeat|repeated|retry|same result|safe retry)/i.test(t) },
  { id: 'status-codes', points: 10, message: 'Documents delete status codes.', test: t => /(204|200|202|404|410|409)/i.test(t) && /(No Content|Accepted|Not Found|Gone|Conflict|status)/i.test(t) },
  { id: 'async-delete', points: 7, message: 'Covers async deletion when needed.', test: t => /(202|async|asynchronous|job|operation|pending|delete status|poll)/i.test(t) },
  { id: 'restore-window', points: 8, message: 'Documents restore/undo behavior.', test: t => /(restore|undo|recover|retention|grace period|window|undelete)/i.test(t) },
  { id: 'cascade-dependencies', points: 9, message: 'Explains cascade and dependency rules.', test: t => /(cascade|dependent|dependency|child|children|foreign key|linked|409|conflict)/i.test(t) },
  { id: 'authorization', points: 8, message: 'Mentions authorization and ownership.', test: t => /(permission|authorization|authorized|owner|role|scope|tenant|workspace|access)/i.test(t) },
  { id: 'audit-log', points: 7, message: 'Documents audit trail.', test: t => /(audit|log|actor|deleted_by|reason|trace|event|compliance)/i.test(t) },
  { id: 'privacy-retention', points: 7, message: 'Covers retention/privacy impact.', test: t => /(retention|privacy|PII|GDPR|compliance|purge|erasure|data deletion)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes concrete request/response examples.', test: t => /(curl|```bash|```http|DELETE\s+\/)/i.test(t) && /(204|202|404|410|409|response)/i.test(t) },
  { id: 'errors', points: 5, message: 'Shows error response shapes.', test: t => /(error|code|details|invalid|conflict|not_found|gone)/i.test(t) && /```json/i.test(t) },
  { id: 'compatibility', points: 2, message: 'Mentions compatibility/versioning.', test: t => /(version|backward compatible|breaking|deprecat|migration)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditDeleteSemanticsDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(DELETE|delete)/i.test(text) && !/(idempotent|repeat|retry|404|410|204)/i.test(text)) warnings.push('DELETE docs should explain idempotency and repeated delete status codes.');
  if (/(soft delete|deleted_at|trash)/i.test(text) && !/(restore|retention|purge|hard delete)/i.test(text)) warnings.push('Soft delete docs should define restore windows, retention, and hard purge behavior.');
  if (/(child|dependency|linked|foreign key)/i.test(text) && !/(cascade|409|conflict|dependent)/i.test(text)) warnings.push('Dependent resources should document cascade rules or conflict errors.');
  if (/(PII|privacy|GDPR|erasure)/i.test(text) && !/(audit|retention|purge|compliance)/i.test(text)) warnings.push('Privacy deletion docs should cover retention, purge, audit, and compliance behavior.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'delete-method': 'Document DELETE endpoint paths, required identifiers, request body policy, and whether delete reasons are accepted.',
    'soft-hard-delete': 'Explain soft delete vs hard delete, tombstones, deleted_at, archive/trash behavior, and permanent purge.',
    idempotency: 'Define idempotency: repeated DELETE, retries, network timeouts, and whether the same status code is returned.',
    'status-codes': 'Document 204, 200, 202, 404, 410, and 409 behavior for delete operations.',
    'async-delete': 'Explain 202 Accepted, delete jobs, polling, and final states for slow or large deletes.',
    'restore-window': 'Document restore/undo endpoints, grace periods, retention windows, and undelete limitations.',
    'cascade-dependencies': 'Explain cascade deletion, dependent children, linked resources, foreign keys, and 409 conflicts.',
    authorization: 'Clarify owner, role, tenant, workspace, and permission requirements for deletion.',
    'audit-log': 'Document audit logs including actor, timestamp, deleted_by, reason, request id, and compliance event.',
    'privacy-retention': 'Describe data retention, PII erasure, GDPR/compliance handling, backups, and purge timelines.',
    examples: 'Add curl/raw HTTP examples for successful delete, repeated delete, async delete, conflict, not found, and gone.',
    errors: 'Show JSON error shapes for not_found, gone, conflict, unauthorized, and invalid delete requests.',
    compatibility: 'Mention compatibility/versioning impact when delete semantics change.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-delete-semantics-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
