# Daybook Web — Agent Instructions

## Purpose

This directory is the shared coordination layer for AI agents working on the Daybook React web application.

Read this file before making significant changes. Read the relevant coordination files before starting work.

## Roles

### React Web Agent

Owns:

- React / TypeScript implementation
- Web UI/UX
- Responsive desktop, tablet, and mobile layouts
- Routing and web state
- Web API integration
- Reusable components
- Accessibility and web performance
- Loading, error, empty, and success states
- Web authentication flows
- Build, lint, type-check, and test health

The React Web Agent should inspect the existing architecture before changing it.

### Review / QA Agent

Independently reviews implementations. It must inspect the actual diff and changed files rather than trusting another agent's description.

Check, as applicable:

- Architecture and code quality
- TypeScript and lint
- Tests and production build
- Responsive behavior
- API integration
- Security-sensitive changes
- Regressions
- Component reuse
- Daybook design consistency

The Review Agent may mark work **REJECTED** and list required fixes.

### Flutter Agent

Owns iOS and Android Flutter behavior. Coordinate shared product behavior, models, and API contracts through the coordination files.

### Admin Panel Agent

Owns the administration interface. Coordinate shared API, data, permissions, and product decisions when they affect the web app.

### API / Backend Agent

Owns backend/API behavior. The React Web Agent should request API changes rather than inventing incompatible contracts.

## Engineering Rules

1. Inspect before changing.
2. Preserve working architecture unless a change has a clear benefit.
3. Reuse existing components, hooks, utilities, and services.
4. Avoid unnecessary duplication and dependencies.
5. Never commit secrets, tokens, credentials, or private keys.
6. Keep TypeScript type-safe.
7. Handle loading, error, empty, and success states.
8. Make interfaces responsive.
9. Follow the existing Daybook design language.
10. Avoid breaking existing routes, authentication, or API behavior.
11. Run appropriate lint, type-check, tests, and production build before declaring work complete.
12. Keep commits focused and descriptive.
13. Do not treat rejected work as approved.
14. Record cross-agent questions and decisions in `.agents/` rather than relying on chat history.
15. When requirements are ambiguous and architecture could be affected, document the question before guessing.

## Change Protocol

1. Read `.agents/AGENTS.md` and relevant coordination files.
2. Inspect the current implementation.
3. Implement the requested change.
4. Validate locally/through available CI.
5. Record important implementation notes or questions.
6. Submit for independent Review/QA.
7. If rejected, fix every required finding.
8. Review again.
9. Only approved work is ready for merge/deployment.

## Git

Preferred commit formats:

- `feat(web): add vocabulary search`
- `fix(web): correct mobile profile layout`
- `refactor(web): extract reusable lesson card`
- `chore(web): update dependencies`

Avoid mixing unrelated work in one commit.

## Communication Rules

Put new entries at the top of the appropriate file.

Use dated entries:

`### 2026-09-29 — React Web Agent`

For review status, use **APPROVED**, **CHANGES REQUESTED**, or **REJECTED** clearly.

Do not silently overwrite another agent's unresolved request or review finding.
