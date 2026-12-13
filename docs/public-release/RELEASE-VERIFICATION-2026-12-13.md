# Release verification — 13 December 2026

## Verified in isolated development workspaces

| Component | Production dependency advisories, before → candidate | Build / automated tests |
|---|---|---|
| Backend API | 21 → 6 (all moderate; no high or critical) | 119/119 Jest suites, 761/761 tests passed |
| Learner web | 13 → 0 | Vite build passed (16.05 s); 40/40 Node tests passed after extending the locale test to validate the existing scoped bilingual study translator |
| Admin | 8 → 0 | Vite build passed (6.72 s); functional regression still required |
| Mobile | Not evaluated with Flutter tooling | Flutter SDK and device testing unavailable on the connected server |

Candidate branches and review requests: [API #355](https://github.com/alibilal121/erydu-api/pull/355), [Web #42](https://github.com/alibilal121/daybook-web/pull/42), [Admin #31](https://github.com/alibilal121/daybook-admin/pull/31). Candidates are not deployed or merged.

The live website returned HTTP 200. Anonymous visitors are redirected to sign-in; screenshots of sign-in and registration were captured without learner data. The English animated introduction completed a browser smoke test (11 scenes, 42.9 seconds, no page errors).

## Outstanding publication gates

- [ ] Review historical secret-scanner findings and restrict/rotate genuine credentials where needed. Zero dependency advisories is not a guarantee of application security.
- [ ] Exclude internal account lists and operational records from any public distribution; do not assume removing a current file removes it from Git history. Review personal data in all historical refs, issues and PRs.
- [ ] Verify redistribution rights for educational content, fonts, graphics and audio; retain existing license/attribution files. MIT applies only to eligible original software and documentation.
- [ ] Complete Flutter builds and tests on supported targets, and run authenticated staging regressions for learner and administrator workflows.
- [ ] Prefer a separate clean-history public distribution if private history cannot safely be published. Keep original repositories private until clearance.
- [ ] Validate any deployment after review and maintain a rollback plan. Do not deploy audit workspaces.

No production data, credential values or confidential account identifiers are included in this report. No claim of a full penetration test or rights clearance is made.
