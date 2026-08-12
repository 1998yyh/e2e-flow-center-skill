const fs = require('node:fs');
const path = require('node:path');

const templateRoot = path.resolve(__dirname, '..', 'assets', 'web-template');

function copyMissing(source, target) {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      copyMissing(path.join(source, entry), path.join(target, entry));
    }
    return;
  }

  if (!fs.existsSync(target)) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
}

function initializeProject(projectRoot) {
  const resolvedProjectRoot = path.resolve(projectRoot);
  const toolRoot = path.join(resolvedProjectRoot, 'tools', 'e2e-flow-center');

  if (!fs.existsSync(path.join(resolvedProjectRoot, 'package.json'))) {
    throw new Error(`Expected a Node project at ${resolvedProjectRoot}`);
  }

  copyMissing(templateRoot, toolRoot);
  fs.mkdirSync(path.join(resolvedProjectRoot, 'tests', 'e2e'), { recursive: true });

  return { toolRoot };
}

if (require.main === module) {
  const projectRoot = process.argv[2] || process.cwd();
  const { toolRoot } = initializeProject(projectRoot);
  process.stdout.write(`E2E Flow Center initialized at ${toolRoot}\n`);
}

module.exports = { initializeProject };
