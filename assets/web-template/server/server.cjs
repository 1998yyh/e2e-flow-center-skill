const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { parse } = require('yaml');
const { readFlowCatalog, classifyFlows } = require('./catalog.cjs');

const runs = new Map();

function sendJson(response, status, payload) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

function collectChangedPaths(projectRoot, gitBase = 'HEAD~1') {
  const commands = [
    ['diff', '--name-only', gitBase, '--'],
    ['diff', '--cached', '--name-only'],
    ['diff', '--name-only'],
    ['ls-files', '--others', '--exclude-standard'],
  ];
  const paths = new Set();
  for (const args of commands) {
    try {
      const output = execFileSync('git', ['-C', projectRoot, ...args], { encoding: 'utf8' });
      output.split(/\r?\n/).filter(Boolean).forEach(file => paths.add(file.replaceAll('\\', '/')));
    } catch {
      return [];
    }
  }
  return [...paths];
}

function readConfig(toolRoot) {
  const configPath = path.join(toolRoot, 'project.config.yaml');
  return fs.existsSync(configPath) ? parse(fs.readFileSync(configPath, 'utf8')) : {};
}

function flowSpecPath(flow, projectRoot, toolRoot) {
  const root = flow.test?.source === 'external' ? projectRoot : toolRoot;
  return path.resolve(root, flow.test?.spec || '');
}

function runFlow(run, flow, projectRoot, toolRoot) {
  return new Promise(resolve => {
    const specPath = flowSpecPath(flow, projectRoot, toolRoot);
    if (!fs.existsSync(specPath)) {
      run.results.push({ flowId: flow.id, status: 'failed', error: `Test file not found: ${specPath}` });
      resolve();
      return;
    }

    const relativeSpec = path.relative(projectRoot, specPath);
    const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['playwright', 'test', relativeSpec, '--project=chromium'], {
      cwd: projectRoot,
      env: { ...process.env, CI: '1' },
      windowsHide: true,
    });
    run.child = child;
    let output = '';
    child.stdout.on('data', chunk => { output += chunk.toString(); });
    child.stderr.on('data', chunk => { output += chunk.toString(); });
    child.on('close', code => {
      run.child = null;
      run.results.push({ flowId: flow.id, status: code === 0 ? 'passed' : 'failed', output, exitCode: code });
      resolve();
    });
  });
}

async function executeRun(run, flows, projectRoot, toolRoot) {
  run.status = 'running';
  for (const flow of flows) {
    if (run.status === 'cancelled') break;
    run.currentFlow = flow.id;
    await runFlow(run, flow, projectRoot, toolRoot);
  }
  if (run.status !== 'cancelled') {
    run.status = run.results.some(result => result.status === 'failed') ? 'failed' : 'passed';
  }
  run.currentFlow = null;
  run.finishedAt = new Date().toISOString();
  fs.mkdirSync(path.join(toolRoot, 'results'), { recursive: true });
  fs.writeFileSync(path.join(toolRoot, 'results', `${run.id}.json`), JSON.stringify({ ...run, child: undefined }, null, 2));
}

function createServer({ projectRoot, toolRoot, changedPaths } = {}) {
  const resolvedProjectRoot = path.resolve(projectRoot || path.join(toolRoot, '..', '..'));
  const resolvedToolRoot = path.resolve(toolRoot || path.join(resolvedProjectRoot, 'tools', 'e2e-flow-center'));
  const server = http.createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/api/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }
    if (request.method === 'GET' && request.url === '/api/config') {
      sendJson(response, 200, readConfig(resolvedToolRoot));
      return;
    }
    if (request.method === 'GET' && request.url === '/api/flows') {
      const config = readConfig(resolvedToolRoot);
      const changed = changedPaths || collectChangedPaths(resolvedProjectRoot, config.gitBase);
      const flows = classifyFlows(readFlowCatalog(path.join(resolvedToolRoot, 'flows')), changed);
      sendJson(response, 200, { changedPaths: changed, flows });
      return;
    }
    if (request.method === 'PATCH' && request.url.startsWith('/api/flows/')) {
      const flowId = request.url.split('/').pop();
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        try {
          const payload = JSON.parse(body || '{}');
          if (typeof payload.enabled !== 'boolean') throw new Error('enabled must be boolean');
          const flow = readFlowCatalog(path.join(resolvedToolRoot, 'flows')).find(item => item.id === flowId);
          if (!flow) return sendJson(response, 404, { error: 'Flow not found' });
          const flowPath = path.join(resolvedToolRoot, 'flows', flow.sourceFile);
          const document = require('yaml').parseDocument(fs.readFileSync(flowPath, 'utf8'));
          document.set('enabled', payload.enabled);
          fs.writeFileSync(flowPath, String(document), 'utf8');
          sendJson(response, 200, { id: flowId, enabled: payload.enabled });
        } catch (error) {
          sendJson(response, 400, { error: error.message });
        }
      });
      return;
    }
    if (request.method === 'GET' && request.url.startsWith('/api/runs/')) {
      const run = runs.get(request.url.split('/').pop());
      sendJson(response, run ? 200 : 404, run || { error: 'Run not found' });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/runs') {
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        try {
          const payload = JSON.parse(body || '{}');
          const flows = classifyFlows(readFlowCatalog(path.join(resolvedToolRoot, 'flows')), collectChangedPaths(resolvedProjectRoot))
            .filter(flow => payload.mode === 'all' ? flow.enabled : payload.flowIds?.includes(flow.id));
          const run = { id: `${Date.now()}`, mode: payload.mode || 'selected', status: 'queued', results: [], createdAt: new Date().toISOString() };
          runs.set(run.id, run);
          executeRun(run, flows, resolvedProjectRoot, resolvedToolRoot);
          sendJson(response, 202, run);
        } catch (error) {
          sendJson(response, 400, { error: error.message });
        }
      });
      return;
    }
    if (request.method === 'DELETE' && request.url.startsWith('/api/runs/')) {
      const run = runs.get(request.url.split('/').pop());
      if (!run) return sendJson(response, 404, { error: 'Run not found' });
      run.status = 'cancelled';
      if (run.child) run.child.kill();
      sendJson(response, 200, run);
      return;
    }
    response.writeHead(404);
    response.end();
  });
  return server;
}

if (require.main === module) {
  const toolRoot = path.resolve(__dirname, '..');
  const projectRoot = path.resolve(toolRoot, '..', '..');
  const port = Number(process.env.API_PORT || 4184);
  createServer({ projectRoot, toolRoot }).listen(port, () => {
    console.log(`E2E Flow Center API running on http://127.0.0.1:${port}`);
  });
}

module.exports = { collectChangedPaths, createServer };
