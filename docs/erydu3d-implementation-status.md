# Erydu 3D artwork rollout — 2026-10-12

## User-approved scope
Replace non-navigation app-owned product/decorative iconography with high-quality 3D imagery in React and Flutter. Use premium 3D chat emoji artwork but retain Unicode message/reaction payloads. Exclude sidebar, bottom navigation, and app-bar notification/search icons. Preserve product logic, user-uploaded photos, teaching diagrams, logos, backend reward logic and existing unrelated changes.

## Finished: assets
- Bundled ~37 reusable Microsoft Fluent Emoji 3D icons, plus 265+ chat emoji sprites in Flutter and React; MIT license and source provenance included.
- Included graceful native emoji fallback for missing upstream sprites.
- React static artwork deployed to /path/to/local/workspace/public_html/erydu3d/ and tested via public HTTP 200.

## Finished: Flutter source
- Introduced lib/widgets/brand/erydu_3d_art.dart and asset registration.
- Out-of-hearts image and 10-heart row, lesson header, gamification strip, XP/streak/combo badges, results, streak calendar, gem store, league art.
- Chat picker, quick reactions, displayed reactions upgraded to 3D while retaining Unicode payload.
- Flutter scoped analyzer clean; 67 existing tests passed; 2 additional asset tests passed.

## Finished: React source (NOT LIVE until built/deployed)
- Introduced src/components/ui/EryduArt.jsx.
- Upgraded out-of-hearts hero, empty-heart row, lesson header, learning home and courses reward strip, chat emoji picker/reactions, quests and shop.
- Modified JSX files parsed successfully with Babel.
- React Vite production build exhausted shared hosting process resources and was stopped; DO NOT deploy an unverified compiled bundle.

## Still pending
- Full visual migration across remaining adventure, school, marketplace, social, progress and empty-state screens from the original 234-entry registry.
- Broader chat inline emoji rendering in plain-text message bodies (picker and reactions are already updated).
- User review of glossy 3D art direction and replacement of any third-party 3D sprites with custom Erydu artwork as desired.
- iOS/Android actual-device smoke test; browser screenshots light/dark, narrow widths, Arabic RTL; performance review.
- React production build in an appropriate build environment, then controlled deploy.

## Safeguards
- Do not replace excluded sidebar, bottom bar, or app-bar search/notification icons.
- Do not remove other pending Git changes. No blanket reset/checkout.
- Bundled icons have no production runtime dependency on jsDelivr or GitHub.
- MIT license text is included with the bundled artwork.

## Current React deployment status (supersedes older notes)
- 2026-10-12: production Vite build passed with GOMAXPROCS=1, minification enabled.
- Live index.html atomically switched to /assets/index-Be2Miioc.js. Previous entry backed up under /path/to/local/workspace/backups/react-hybrid-*.
- Shared 65 core + 290 emoji WebP assets deployed at /erydu3d/bundled/v58114a5a06ae/ (same as Flutter).
- Live HTTPS checks: index, JS, CSS, icons, heroes and emoji HTTP 200. No core-art API runtime dependency.
