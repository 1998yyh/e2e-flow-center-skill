const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { createServer } = require('../assets/web-template/server/server.cjs');

function getJson(port, route) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}${route}`, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(body) }));
    }).on('error', reject);
  });
}

test('serves the configured flow catalog through the API', async () => {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-flow-api-project-'));
  const toolRoot = path.join(projectRoot, 'tools', 'e2e-flow-center');
  fs.mkdirSync(path.join(toolRoot, 'flows'), { recursive: true });
  fs.writeFileSync(path.join(toolRoot, 'flows', 'login.yaml'), [
    'id: user-login',
    'name: User login',
    'enabled: true',
    'paths:',
    '  - src/auth/**',
    '',
  ].join('\n'));

  const server = createServer({ projectRoot, toolRoot, changedPaths: ['src/auth/login.js'] });
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;

  const result = await getJson(port, '/api/flows');
  server.close();

  assert.equal(result.status, 200);
  assert.equal(result.body.flows[0].id, 'user-login');
  assert.deepEqual(result.body.flows[0].reasons, ['path-match']);
});
