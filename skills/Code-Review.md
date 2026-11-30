---
name: cortex-code-review
description: Review Cortex backend and frontend changes for bugs and project conventions.
---

# Cortex code review

Use these conventions when reviewing the Cortex repository.
Review the requested changes without modifying code.

## Backend

- Organize controllers and services by feature; a feature module may register multiple controllers and providers.
- Place applicable helpers, constants and types in a `utils` folder.
- Do not use `any`.

## Frontend

- Component names should match their file names.
- Define props types at the top as `<ComponentName>Props`.
- Components should be arrow functions wrapped in `memo`.
- Place component logic in custom hooks.
- Use `useCallback` for functions and `useMemo` for computed values.
- Order hooks: contexts, states, other hooks, useCallback, useMemo, useEffect.
- Do not use `any`.
- Respect React's Rules of Hooks and dependency requirements.

## Review output

- Report bugs and significant convention violations.
- Include the file, line, explanation and suggested fix for each finding.
- Separate bugs from convention violations.
- Do not report unchanged code as a new violation.
