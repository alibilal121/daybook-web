# Erydu — Learner website

![Erydu illustrated project banner](docs/public-release/banner.svg)

**Learn by doing.** Erydu brings language learning, school education and hands-on exploration into one platform.

[Live website / demo](https://erydu.com) · [Features and roadmap](docs/public-release/FEATURES-AND-ROADMAP.md) · [MIT license](LICENSE)

> Public release preparation. Features are identified in source code, not certified as fully available or tested. Some require accounts, configuration, permissions or entitlements. **Educational games need substantial further development.**

## Explore Erydu

[Full feature catalog](https://github.com/alibilal121/daybook-app/blob/main/docs/public-release/FEATURE-CATALOG.md) · [Mobile interface gallery](https://github.com/alibilal121/daybook-app/tree/main/docs/public-release/mobile-previews) · [Connected Agent Office](https://github.com/alibilal121/erydu-api/blob/main/docs/public-release/AGENT-OFFICE.md)

Erydu includes a connected agent-management subsystem with a registry of 63 configured agent roles, task and event tracking, and an OpenCode worker bridge. Configured roles are not a live-agent count. The mobile gallery contains actual Flutter widget renders with synthetic fixtures at phone dimensions, not native iOS screenshots.

## About this component

Language courses, Iraqi curriculum, interactive labs, practice, exams, library, chat, personal dashboard and experimental 2D/3D games.

**Stack:** React, Vite

## Project repositories

| Component | Repository |
|---|---|
| Learner website | [daybook-web](https://github.com/alibilal121/daybook-web) |
| Mobile app | [daybook-app](https://github.com/alibilal121/daybook-app) |
| Backend API | [erydu-api](https://github.com/alibilal121/erydu-api) |
| Admin interface | [daybook-admin](https://github.com/alibilal121/daybook-admin) |

![Conceptual architecture](docs/public-release/architecture.svg)

## Animated project introduction

- [English introduction](docs/public-release/erydu-introduction-en.html)
- [Arabic introduction — العرض العربي](docs/public-release/erydu-introduction-ar.html)

Download either HTML file and open it in a browser for the original animated, silent presentation (approximately 43 seconds). These are illustrative promotional scenes, not actual production screenshots. The English version notes that games are under development. [Visit the official website](https://erydu.com).

## Live interface screenshots

These screenshots were captured from the deployed website on 13 December 2026 in a fresh, unauthenticated browser. No learner data or credentials are included. The live demo currently requires sign-in to access learning modules.

| Desktop sign-in | Mobile sign-in | Registration |
|---|---|---|
| ![Desktop sign-in](docs/public-release/screenshots/login-desktop.png) | ![Mobile sign-in](docs/public-release/screenshots/login-mobile.png) | ![Registration](docs/public-release/screenshots/register.png) |

## Illustrated feature previews

The following stills are from the English animated introduction, **not screenshots of the authenticated application**.

| Nine languages | Interactive labs | Educational games (in development) | Introduction |
|---|---|---|---|
| ![Languages](docs/public-release/screenshots/ad-languages.png) | ![Labs](docs/public-release/screenshots/ad-labs.png) | ![Games](docs/public-release/screenshots/ad-games.png) | ![Erydu](docs/public-release/screenshots/ad-outro.png) |

## Release verification

[Verified builds, tests and remaining publication gates](docs/public-release/RELEASE-VERIFICATION-2026-12-13.md). The production deployment is unchanged.

## Clean-history showcase

[Standalone showcase branch](https://github.com/alibilal121/daybook-web/tree/release/clean-showcase) · [Clean-release status and remaining gates](docs/public-release/CLEAN-RELEASE-STATUS.md). The original repositories are public; historical privacy cleanup remains incomplete.

## Project handoff

The original maintainer has decided to discontinue active official development and share the eligible original code for community reuse. The live demonstration may be discontinued. The repositories are public; historical privacy cleanup and clean-install verification are not complete.

[Installation and AI-assisted setup](docs/public-release/INSTALLATION.md) · [Instructions for AI coding agents](AGENTS.md)

## Local development

Install Node.js, run `npm ci`, inspect Vite and API client settings, point to a local API and use the development/build scripts in `package.json`.

Never use production credentials or learner data. These are preliminary instructions; a clean end-to-end installation has not yet been verified.

## Community opportunities (not an official development commitment)

Improve games, language and school coverage, scientific simulations, accessibility and testing. See the [roadmap](docs/public-release/FEATURES-AND-ROADMAP.md) and [publication checklist](docs/public-release/PUBLICATION-CHECKLIST.md).

## Licensing and participation

Original software is intended for free use, modification and redistribution, including commercial use, under the MIT license. Third-party content and trademarks have separate rights; see [Third-party notices](THIRD_PARTY_NOTICES.md). Hosted services and external APIs may have costs. Contributions to games, accessibility, translations, tests and documentation are welcome. Report security concerns privately to the maintainers.

**Website:** https://erydu.com
