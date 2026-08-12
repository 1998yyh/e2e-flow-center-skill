const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { readFlowCatalog, classifyFlows } = require('../assets/web-template/server/catalog.cjs');

test('reads flow YAML files and classifies path-affected flows', () => {
  const flowsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-flow-catalog-'));
  fs.writeFileSync(path.join(flowsRoot, 'login.yaml'), [
    'id: user-login',
    'name: User login',
    'enabled: true',
    'alwaysRunOnAffected: true',
    'paths:',
    '  - src/auth/**',
    'test:',
    '  source: external',
    '  spec: tests/auth.spec.js',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(flowsRoot, 'checkout.yaml'), [
    'id: checkout',
    'name: Checkout',
    'enabled: true',
    'paths:',
    '  - src/cart/**',
    '',
  ].join('\n'));

  const flows = readFlowCatalog(flowsRoot);
  const classified = classifyFlows(flows, ['src/auth/session.js']);

  assert.equal(classified.length, 2);
  assert.deepEqual(classified.find(flow => flow.id === 'user-login').reasons, ['path-match', 'always-run']);
  assert.deepEqual(classified.find(flow => flow.id === 'checkout').reasons, []);
});
