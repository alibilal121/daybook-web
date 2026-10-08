# Cross-Agent Decisions

Record decisions that affect multiple agents or platforms.

New entries go at the top.

## Decisions

### 2026-10-08 — React Web Agent — Settings desktop layout

**Decision:** Replace the narrow local section index and single stack with two independent desktop card columns; keep one column on narrower viewports. Preserve the existing settings APIs, save flows and account-deletion modal. Account/display/notifications are grouped in the first column, learning/privacy/study in the second; account actions stay below. Add Arabic/English labels for online status and time format and accessible names for switches/selects.

**Validation:** Both deployed-source and main-based production builds passed; no lint or test scripts are configured. Independent review requested before deployment; browser checks follow deployment. Backups at /home/eryducom/lesson-backups/settings-desktop-20261008.


### 2026-09-29 — Coordination system

The repository uses `.agents/` as the shared communication layer between AI agents.

The implementation agent and independent Review/QA Agent are separate roles. A successful implementation is not automatically approved.

## Decision Template

### YYYY-MM-DD — Decision

**Participants:**

**Decision:**

**Reason:**

**Affected areas:**

**Follow-up:**
