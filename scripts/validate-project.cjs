const fs = require('node:fs');
const path = require('node:path');

function validateProject(projectRoot) {
  const toolRoot = path.join(path.resolve(projectRoot), 'tools', 'e2e-flow-center');
  const checks = [
    ['package.json', 'Missing package.json'],
    ['project.config.yaml', 'Missing project.config.yaml'],
    ['app/main.jsx', 'Missing app/main.jsx'],
    ['flows', 'Missing flows directory'],
  ];

  return checks
    .filter(([relativePath]) => !fs.existsSync(path.join(toolRoot, relativePath)))
    .map(([, message]) => message);
}

if (require.main === module) {
  const errors = validateProject(process.argv[2] || process.cwd());
  if (errors.length > 0) {
    process.stderr.write(`${errors.join('\n')}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write('E2E Flow Center configuration is valid\n');
  }
}

module.exports = { validateProject };
