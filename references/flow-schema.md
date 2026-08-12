# Flow Schema

Each file in `tools/e2e-flow-center/flows/` defines one business flow.

```yaml
id: user-login
name: User login
description: Verify a user can register and sign in.
category: authentication
enabled: true
alwaysRunOnAffected: true
steps:
  - id: open-login
    title: Open the login page
test:
  source: external
  projectRoot: ../..
  spec: tests/auth.spec.js
paths:
  - public/**
tags:
  - smoke
```

`id`, `name`, `enabled`, `test`, and `paths` are required. `test.source` is `external` when the Playwright spec belongs to the business project. `paths` use project-relative glob patterns. Use `alwaysRunOnAffected: true` only for foundational flows.
