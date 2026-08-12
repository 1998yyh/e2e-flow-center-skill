const fs = require('node:fs');
const path = require('node:path');

function normalizeId(id) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error('Flow id must use lowercase letters, digits, and hyphens');
  }
  return id;
}

function addFlow(projectRoot, { id, name }) {
  const flowId = normalizeId(id);
  const flowPath = path.join(path.resolve(projectRoot), 'tools', 'e2e-flow-center', 'flows', `${flowId}.yaml`);

  if (fs.existsSync(flowPath)) {
    throw new Error(`Flow ${flowId} already exists`);
  }

  const content = [
    `id: ${flowId}`,
    `name: ${name}`,
    'description: Add a business-flow description.',
    'category: uncategorized',
    'enabled: true',
    'alwaysRunOnAffected: false',
    'steps:',
    '  - id: first-step',
    '    title: Describe the first business step',
    'test:',
    '  source: external',
    '  projectRoot: ../..',
    `  spec: tests/e2e/${flowId}.spec.js`,
    'paths: []',
    'tags: []',
    '',
  ].join('\n');

  fs.writeFileSync(flowPath, content, 'utf8');
  return flowPath;
}

if (require.main === module) {
  const [, , projectRoot = process.cwd(), id, ...nameParts] = process.argv;
  if (!id || nameParts.length === 0) {
    throw new Error('Usage: node add-flow.cjs <project-root> <flow-id> <flow-name>');
  }
  process.stdout.write(`${addFlow(projectRoot, { id, name: nameParts.join(' ') })}\n`);
}

module.exports = { addFlow };
