# E2E Flow Center Skill Design

## Goal

Provide a reusable Codex skill that generates and maintains a project-local E2E Flow Center web application. The generated application presents core Playwright flows, analyzes Git changes, collects user-approved AI test plans, runs selected or full flow suites, and retains local evidence.

## Boundaries

The skill is a generator and maintainer. It is not the runtime product. It bundles a web application template and scripts, then writes project-owned output to `tools/e2e-flow-center`.

## Generated Layout

```text
target-project/
├─ tools/e2e-flow-center/
│  ├─ app/
│  ├─ server/
│  ├─ flows/
│  ├─ mocks/
│  ├─ results/
│  ├─ project.config.yaml
│  └─ package.json
└─ tests/e2e/
```

The generated subproject has independent dependencies and does not alter the target root package manifest or lockfile. It uses relative target-project references.

## Initialization and Maintenance

Initialization detects a Node project, copies missing template assets, creates `tests/e2e`, and validates the generated layout. Later operations may add flows, mocks, or verified configuration changes. They do not overwrite existing project-owned files; upgrades require a preview and user approval.

## Runtime Behavior

The web application owns the flow YAML, local mock fixtures, result artifacts, and frontend/server code. It runs Chromium flows serially, supports affected, selected, all, and failed-flow runs, and permits cancellation.

Git path matches, always-run flows, and manual selections form the deterministic baseline. AI indexes eligible project source and proposes evidence-backed additions, but it cannot remove deterministic selections or create arbitrary commands. The user approves the plan before execution. AI failure leaves deterministic execution available.

Mocking uses local JSON and Playwright request interception. An unmatched request is reported as `needs-mock` and can be converted into a fixture draft without contacting real services.
