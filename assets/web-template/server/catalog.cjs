const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('yaml');
const picomatch = require('picomatch');

function readFlowCatalog(flowsRoot) {
  if (!fs.existsSync(flowsRoot)) return [];
  return fs.readdirSync(flowsRoot)
    .filter(file => file.endsWith('.yaml') || file.endsWith('.yml'))
    .sort()
    .map(file => ({
      ...parse(fs.readFileSync(path.join(flowsRoot, file), 'utf8')),
      sourceFile: file,
    }));
}

function classifyFlows(flows, changedPaths) {
  return flows.map(flow => {
    const paths = Array.isArray(flow.paths) ? flow.paths : [];
    const pathMatch = paths.some(pattern => changedPaths.some(file => picomatch.isMatch(file, pattern)));
    const reasons = [];
    if (pathMatch) reasons.push('path-match');
    if (flow.alwaysRunOnAffected === true) reasons.push('always-run');
    return {
      ...flow,
      reasons,
      affected: reasons.length > 0,
      selectable: flow.enabled === true,
    };
  });
}

module.exports = { readFlowCatalog, classifyFlows };
