import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditDeleteSemanticsDocs, formatReport, parseArgs } from '../src/index.js';

const good = readFileSync(new URL('../examples/good.md', import.meta.url), 'utf8');
const bad = readFileSync(new URL('../examples/bad.md', import.meta.url), 'utf8');

test('good delete semantics docs score highly', () => {
  const report = auditDeleteSemanticsDocs(good, { minScore: 90 });
  assert.equal(report.passed, true);
  assert.equal(report.score, 100);
});

test('bad docs fail with recommendations', () => {
  const report = auditDeleteSemanticsDocs(bad, { minScore: 80 });
  assert.equal(report.passed, false);
  assert.ok(report.score < 20);
  assert.ok(report.recommendations.some(r => r.includes('DELETE endpoint')));
});

test('warnings catch delete rough edges', () => {
  const report = auditDeleteSemanticsDocs('DELETE delete soft delete deleted_at child dependency linked PII privacy GDPR erasure.', { minScore: 1 });
  assert.ok(report.warnings.length >= 3);
});

test('formats readable report', () => {
  assert.match(formatReport(auditDeleteSemanticsDocs(bad)), /api-delete-semantics-doctor score/);
});

test('parses args', () => {
  assert.deepEqual(parseArgs(['docs.md', '--min-score', '90', '--json']), { file: 'docs.md', minScore: 90, json: true, help: false, expectFail: false });
});
