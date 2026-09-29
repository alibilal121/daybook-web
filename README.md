# Daybook Web

Daybook's React web application.

## Agent Coordination

AI agents working on this repository use the `.agents/` directory as the shared coordination system.

- [Agent instructions](.agents/AGENTS.md) — roles, workflow, engineering rules, and how agents should work.
- [Review queue](.agents/REVIEW.md) — Review/QA Agent findings and approval status.
- [Requests](.agents/REQUESTS.md) — questions and requests between agents.
- [Decisions](.agents/DECISIONS.md) — decisions that affect multiple agents or platforms.
- [Known issues](.agents/KNOWN_ISSUES.md) — persistent bugs, technical debt, and important discoveries.

### Core workflow

**Implement → Validate → Review → Fix if rejected → Review again → Approved → Merge/Deploy**

The Review Agent is independent and may reject a change. Do not treat an implementation as approved merely because it builds.

For significant work, agents should update the appropriate coordination file so the next agent can continue without repeating investigation.

Last updated: 2026-09-29
