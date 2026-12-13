# Clean-history publication status — 13 December 2026

## Standalone showcase

A separate one-commit Git history has been prepared and pushed to [release/clean-showcase](https://github.com/alibilal121/daybook-web/tree/release/clean-showcase), commit `088eb849a20a5175b13c0c0f60ed7af05b01dace`. It contains 19 files: a static landing page, standalone Arabic and English promotional presentations, original project documentation, MIT license, third-party notices, conceptual graphics and verified public-interface screenshots. Both presentations have 11 scenes and run for 42.9 seconds.

Browser checks: desktop and mobile layouts, all images loaded, no horizontal overflow, no page errors, no failed local requests and no automatic external requests. Gitleaks returned zero findings.

**Do not make this existing repository public just because the showcase branch has a clean history.** Its other branches and historical records still require review. Publish the clean showcase to a separate, newly created empty repository; do not merge its unrelated history into the production branch. It is a showcase, not the full application source.

## Private source-review snapshot

The four repositories were inventoried at fixed commits: 6,762 source-tree files. A conservative private review copy retains 1,590 selected original files; 5,172 are excluded or quarantined. The private archive includes license notices and source provenance, for a total of 1,600 files. Its final Gitleaks scan returned zero findings. The source review copy deliberately omits unreviewed assets, internal records, production-specific Firebase configuration, data, scripts and other inputs. It is neither build-complete nor cleared for publication.

A private file-level manifest records selection decisions and SHA-256 hashes. The local private archive is `erydu-private-source-review.tar.gz` (SHA-256 `1b0d0926422409078343e5e3e0f7148c74dcbce526b24ec308bfb1328058b2c6`). Do not upload that archive publicly.

## Rights review

Existing Microsoft Fluent Emoji MIT notices (web and mobile), Noto Arabic font OFL notice (admin), and the MIT notice for the physics inflate component were inspected. Individual asset provenance still requires matching. Other educational media, audio, illustrations, fonts and book material remain excluded from the clean source snapshot unless redistribution rights are established. No blanket MIT claim is made for those assets.

## Next publication gates

1. Create a separate empty repository for the standalone showcase, with no imported private history. Push only its verified clean root commit, verify repository visibility and optionally enable GitHub Pages.
2. Complete provenance and personal-data review for the full source; replace production configuration with documented development-only examples, clear media or provide licensed replacements, and restore only required cleared files.
3. Rebuild and test the resulting full source distribution, including Flutter and authenticated staging workflows. Add CI and secret scanning before changing visibility.
4. Keep existing production repositories private. Security candidate branches remain independent of production deployment.

The official website continued returning HTTP 200. No production deployment, credential changes, deletion of original records, or visibility changes were performed.
