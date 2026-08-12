---
name: e2e-flow-center
description: Create and maintain a project-local E2E Flow Center web application with Playwright flow catalogs, local mocks, Git impact analysis, and AI-assisted test planning. Use when Codex needs to initialize the E2E Flow Center in a project, add a core E2E flow, create a mock fixture, or validate the generated E2E testing setup.
---

# E2E Flow Center

Create the web application under `tools/e2e-flow-center` in the target project. Keep the generated application as project-owned code; this skill only initializes and incrementally maintains it.

## Initialize

1. Inspect the target project's `package.json`, available start script, Playwright configuration, and test directories.
2. Run `node scripts/init-project.cjs <project-root>`.
3. Update `tools/e2e-flow-center/project.config.yaml` with the verified startup command, base URL, health URL, and relevant test path. Use relative paths.
4. Run `node scripts/validate-project.cjs <project-root>`.
5. Install the generated subproject dependencies and run its build before claiming initialization is complete.

The initializer copies only missing files. Do not overwrite an existing flow, mock, configuration, or application file. Explain conflicts and ask before a deliberate replacement.

## Add a Flow

1. Identify the business outcome, existing Playwright spec, relevant code paths, and mock endpoints.
2. Run `node scripts/add-flow.cjs <project-root> <flow-id> <flow-name>`.
3. Replace the generated placeholder description, steps, spec, paths, and tags with verified project details.
4. Add the required local JSON fixtures under `tools/e2e-flow-center/mocks/`.
5. Run the relevant Playwright test and the generated application's validation command.

Use lowercase hyphenated flow IDs. Keep `enabled` explicit. Set `alwaysRunOnAffected` only for a small set of foundational smoke flows.

## Maintain

Keep the generated web app self-contained. It owns its `package.json`, frontend, local API, flow YAML, mocks, and run artifacts. The business project owns its Playwright test files.

When updating the template, show the affected generated files first. Apply changes only after approval and never silently replace project-owned modifications.

## Runtime Rules

- Run flows serially with Chromium in the first version.
- Block unmatched mock API requests and report `needs-mock`; never silently use a real backend.
- Treat AI output as a reviewable plan. The AI may select registered enabled flows, but the local server constructs the final Playwright command after user confirmation.
- Preserve Git path matches and always-run flows even when AI makes different recommendations.
- Keep secrets out of flow YAML, fixtures, and AI prompts.

Read [flow-schema.md](references/flow-schema.md) when creating or reviewing flow definitions.
