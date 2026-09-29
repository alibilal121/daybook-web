# Daybook Web — React Web Agent

## Purpose

This repository is the **Daybook React Web application**.

The primary role of the **Daybook React Web Agent** is to build, maintain, improve, debug, and review the web application while preserving the existing architecture and product consistency.

The React Web Agent may work with the repository through GitHub and should treat this file as a shared communication and handoff document between AI agents.

---

## Agent Roles

### React Web Agent

Owns the web application:

- React / TypeScript implementation
- Web UI and UX
- Responsive desktop, tablet, and mobile layouts
- Web routing
- Web state management
- API integration from the web client
- Reusable web components
- Accessibility
- Web performance
- Error, loading, and empty states
- Web-specific authentication flows
- Build and lint/type-check health

The React Web Agent should inspect the existing code before making architectural changes.

### Review / QA Agent

The Review Agent is an independent reviewer.

It should **not assume that an implementation is correct because another agent created it**.

It should inspect:

- Git diff
- Changed files
- Existing architecture
- TypeScript
- Lint
- Tests
- Production build
- Responsive behavior
- API integration
- Security-sensitive changes
- Regressions
- Reuse of existing components
- Daybook design consistency

The Review Agent may **reject changes** and write required fixes in the communication section below.

### Flutter Agent

Owns the iOS and Android Flutter application.

When a web implementation depends on shared product behavior, API contracts, data models, or feature decisions, communicate those dependencies here.

### Admin Panel Agent

Owns the Daybook administration interface.

Communicate API, data-model, permissions, or product dependencies here when they affect the web application.

### API / Backend Agent

Owns backend/API behavior.

The React Web Agent should request backend/API changes rather than silently inventing incompatible API behavior.

---

## Engineering Rules

1. **Inspect before changing.**
2. Preserve working architecture unless there is a clear reason to improve it.
3. Reuse existing components, utilities, hooks, and services where appropriate.
4. Do not duplicate functionality unnecessarily.
5. Do not expose secrets, API keys, private credentials, or tokens in source code.
6. Keep TypeScript strict and type-safe.
7. Handle loading, error, empty, and success states.
8. Make UI responsive across desktop, tablet, and mobile.
9. Follow the existing Daybook design language.
10. Avoid unnecessary dependencies.
11. Avoid breaking existing routes, authentication, or API behavior.
12. Run the appropriate lint, type-check, test, and production build commands before declaring a change complete.
13. Keep commits focused and descriptive.
14. Do not merge or push a change marked **REJECTED** by the Review Agent until the requested fixes are addressed.
15. If a requirement is unclear, record the question below instead of guessing when the decision could affect architecture or other platforms.

---

## Agent Communication

This section is a shared handoff area.

Agents should add new entries at the **top** of the relevant section and include the date.

### Requests / Questions for the React Web Agent

_Add requests here for the React Web Agent._

### Requests / Questions from the React Web Agent

_Add questions here when the React Web Agent needs another agent to make a decision or change._

### Review Agent Findings

_Add review findings here. Use APPROVED or REJECTED clearly._

### Decisions

_Record decisions that affect multiple agents or platforms._

### Known Problems / Technical Debt

_Record known issues that should not be rediscovered repeatedly._

---

## Change Protocol

For a significant feature:

1. React Web Agent inspects the current implementation.
2. React Web Agent implements the change.
3. React Web Agent runs validation.
4. Review Agent independently reviews the diff and validation results.
5. If rejected, React Web Agent fixes the findings.
6. Review Agent reviews again.
7. Only an approved change should be considered ready for merge/deployment.

For backend/API changes:

1. API Agent documents the contract here.
2. React Web Agent implements against the documented contract.
3. Review Agent verifies the integration.

---

## Git Guidelines

Use focused commits.

Preferred commit formats:

- feat(web): add vocabulary search
- fix(web): correct mobile profile layout
- refactor(web): extract reusable lesson card
- chore(web): update dependencies

Avoid mixing unrelated features or large unrelated refactors into the same commit.

---

## Current Agent Status

**React Web Agent:** Active  
**Review Agent:** Independent review required  
**Repository:** alibilal121/daybook-web  
**Default branch:** main

Last updated: 2026-09-29
