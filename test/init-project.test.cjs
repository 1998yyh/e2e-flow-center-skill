const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { initializeProject } = require('../scripts/init-project.cjs');

function createDemoProject() {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-flow-skill-'));
  fs.writeFileSync(
    path.join(projectRoot, 'package.json'),
    JSON.stringify({ scripts: { start: 'node server.js' } }, null, 2),
  );
  fs.writeFileSync(path.join(projectRoot, 'server.js'), 'console.log("demo");\n');
  return projectRoot;
}

test('initializes a standalone E2E Flow Center in a Node project', () => {
  const projectRoot = createDemoProject();

  const output = initializeProject(projectRoot);
  const toolRoot = path.join(projectRoot, 'tools', 'e2e-flow-center');

  assert.equal(output.toolRoot, toolRoot);
  assert.ok(fs.existsSync(path.join(toolRoot, 'package.json')));
  assert.ok(fs.existsSync(path.join(toolRoot, 'index.html')));
  assert.ok(fs.existsSync(path.join(toolRoot, 'server', 'server.cjs')));
  assert.ok(fs.existsSync(path.join(toolRoot, 'flows', 'login.yaml')));
  assert.ok(fs.existsSync(path.join(projectRoot, 'tests', 'e2e')));
  assert.match(
    fs.readFileSync(path.join(toolRoot, 'project.config.yaml'), 'utf8'),
    /root: \.\.\/\.\./,
  );
});

test('does not overwrite an existing flow when initialized again', () => {
  const projectRoot = createDemoProject();
  const flowPath = path.join(projectRoot, 'tools', 'e2e-flow-center', 'flows', 'login.yaml');

  initializeProject(projectRoot);
  fs.writeFileSync(flowPath, 'id: custom-login\nname: Custom login\n');
  initializeProject(projectRoot);

  assert.equal(fs.readFileSync(flowPath, 'utf8'), 'id: custom-login\nname: Custom login\n');
});
