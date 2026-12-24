import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { filterUnauthorizedDestructiveOperations } from '../artifacts/api-server/src/lib/landscape-ai-policy.ts';

const serverRoute = readFileSync(new URL('../artifacts/api-server/src/routes/landscape-ai.ts', import.meta.url), 'utf8');
const chatComponent = readFileSync(new URL('../artifacts/ayoub-ai/src/pages/landscape-ai-chat.tsx', import.meta.url), 'utf8');

const destructiveOperations = [
  { type: 'remove_item', itemId: 'tree-1' },
  { type: 'clear_layout' },
];

test('an addition request cannot authorize unrequested deletion or full-layout clearing', () => {
  const safe = filterUnauthorizedDestructiveOperations('أضف شجرة زيتون واحدة', [], destructiveOperations);
  assert.deepEqual(safe, []);
});

test('an explicit item deletion authorizes removal but not clearing the whole plan', () => {
  const safe = filterUnauthorizedDestructiveOperations('احذف شجرة الزيتون', [], destructiveOperations);
  assert.deepEqual(safe.map(({ type }) => type), ['remove_item']);
});

test('a full clear requires an explicit full-layout request', () => {
  const explicit = filterUnauthorizedDestructiveOperations('امسح المخطط بالكامل', [], destructiveOperations);
  assert.deepEqual(explicit.map(({ type }) => type), ['remove_item', 'clear_layout']);
  const vague = filterUnauthorizedDestructiveOperations('حسّن شكل المخطط', [], destructiveOperations);
  assert.deepEqual(vague, []);
});

test('a negated removal request never authorizes deletion', () => {
  const safe = filterUnauthorizedDestructiveOperations('لا تحذف شجرة الزيتون ولا تمسح المخطط', [], destructiveOperations);
  assert.deepEqual(safe, []);
});

test('asking whether the layout can be cleared is not an instruction to clear it', () => {
  const safe = filterUnauthorizedDestructiveOperations('هل يمكن مسح المخطط بالكامل؟', [], destructiveOperations);
  assert.deepEqual(safe, []);
});

test('a short yes authorizes only an immediately preceding explicit clear question', () => {
  const previousQuestion = [{ role: 'assistant', content: 'هل تريد مسح المخطط بالكامل؟' }];
  const safe = filterUnauthorizedDestructiveOperations('نعم', previousQuestion, destructiveOperations);
  assert.deepEqual(safe.map(({ type }) => type), ['clear_layout']);
  const staleQuestion = [...previousQuestion, { role: 'user', content: 'لا' }];
  const stale = filterUnauthorizedDestructiveOperations('نعم', staleQuestion, destructiveOperations);
  assert.deepEqual(stale, []);
});

test('a yes to a specific deletion question does not authorize a full-layout clear', () => {
  const previousQuestion = [{ role: 'assistant', content: 'هل تريد حذف شجرة الزيتون؟' }];
  const safe = filterUnauthorizedDestructiveOperations('نعم', previousQuestion, destructiveOperations);
  assert.deepEqual(safe.map(({ type }) => type), ['remove_item']);
});

test('the system prompt executes with practical assumptions and the client supports per-operation application', () => {
  assert.match(serverRoute, /The currentMessage is the only request that authorizes a new edit/);
  assert.match(serverRoute, /Never emit clear_layout unless the current request explicitly asks/);
  assert.match(serverRoute, /remove or replace that target/);
  assert.match(serverRoute, /Never ask clarifying questions/);
  assert.match(serverRoute, /smallest practical, visually coherent default/);
  assert.doesNotMatch(serverRoute, /ask one concise, specific clarifying question/);
  assert.match(serverRoute, /\/images\/edits/);
  assert.match(serverRoute, /OPENAI_DIRECT_BASE_URL/);
  assert.match(serverRoute, /storage\.from\("site-images"\)/);
  assert.match(serverRoute, /PLANNING_ASSUMPTIONS/);
  assert.match(serverRoute, /modelAskedAQuestion = \/\[\?؟\]\//);
  assert.doesNotMatch(serverRoute, /اذكر العنصر الذي تريد حذفه/);
  assert.match(chatComponent, /filter\(\(operation, index\) => selectedOperationIndexes\.includes\(index\)\)/);
  assert.match(chatComponent, /getLandscapePlanSignature\(quote\)/);
  assert.match(chatComponent, /useState<number\[]>\(\[\]\)/);
  assert.match(chatComponent, /pendingPlanSignature !== getLandscapePlanSignature\(quote\)/);
  assert.doesNotMatch(chatComponent, /applyOperations\(result\.operations\)/);
  assert.match(chatComponent, /applyOperations\(selectedOperations\)/);
  assert.match(serverRoute, /filterUnauthorizedDestructiveOperations\(message, history, validated\.data\.operations\)/);
});
