const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { initializeProject } = require('../scripts/init-project.cjs');
const { addFlow } = require('../scripts/add-flow.cjs');
const { validateProject } = require('../scripts/validate-project.cjs');

function createProject() {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-flow-maintenance-'));
  fs.writeFileSync(path.join(projectRoot, 'package.json'), '{"scripts":{"start":"node server.js"}}');
  initializeProject(projectRoot);
  return projectRoot;
}

test('adds a new flow without overwriting existing flow files', () => {
  const projectRoot = createProject();
  const flowPath = addFlow(projectRoot, { id: 'order-refund', name: 'Order refund' });

  assert.match(fs.readFileSync(flowPath, 'utf8'), /id: order-refund/);
  assert.match(fs.readFileSync(flowPath, 'utf8'), /name: Order refund/);
  assert.throws(() => addFlow(projectRoot, { id: 'order-refund', name: 'Order refund' }), /already exists/);
});

test('validates a generated E2E Flow Center', () => {
  const projectRoot = createProject();

  assert.deepEqual(validateProject(projectRoot), []);

  fs.rmSync(path.join(projectRoot, 'tools', 'e2e-flow-center', 'project.config.yaml'));
  assert.deepEqual(validateProject(projectRoot), ['Missing project.config.yaml']);
});
