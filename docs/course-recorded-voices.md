# Recorded course voices — 2026-10-04
The web voice selector uses downloaded MP3 packs. Selecting or playing a voice does not request paid TTS.

## Saved inventory
Authoritative server registry: `~/tools/course-audio-voices.json`.
Public playback catalog: `https://erydu.com/course-voices/catalog.json`.
Recording paths: `~/course-recordings/voices/<locale>/<voice-model-variant>/<recording_key>.mp3`.
English's original Matilda pack remains in `~/course-recordings/english-elevenlabs-20261004T131130Z/`.
Text keys are SHA256 of locale and normalized text. A different voice gets a separate variant directory. Existing files are reused; no files are overwritten.

## Default voices
| Locale | Voice | Voice ID | Recordings |
|---|---|---|---:|
| en-US | Matilda | XrExE9yKIg1WjnnlVkGX | 919 |
| zh-CN | James Gao | 4VZIsMPtgggwNg7OXbPY | 205 |
| ko-KR | Chris | PDoCXqBQFGsvfO0hNkEs | 338 |
| ja-JP | Otani | 3JDquces8E8bkmvbh6Bc | 296 |
| tr-TR | Adam | J17lijyP1BHYcM7ld0Rg | 252 |
| es-ES | Lydia | SDVJaMLoJa7wc3s2sn7d | 340 |
| fr-FR | Nicolas | aQROLel5sQbj1vuIVi6B | 285 |
| de-DE | Carola | K75lPKuh15SyVhQC1LrE | 282 |
| ar | Mazen Lawand | rPNcQ53R703tTmtue1AT | 261 |

Model: eleven_multilingual_v2; MP3 44.1 kHz / 128 kbps; stability 0.65, similarity 0.75, speaker boost enabled. Spanish uses Spain voices; Arabic uses Modern Standard Arabic.
Provider credentials stay server-side and are never included in the catalog or browser.

## Adding another pack
1. Read the registry and exact course recording manifest. Use an unused voice/model/settings variant.
2. Check that the batch fits existing credits; do not upgrade or top up.
3. Generate one actual course entry first to initialize a shared voice, then bounded workers. Reuse existing variant files. Only HTTP 429 receives a short backoff; stop on other failures.
4. Verify every file's MP3 stream, decode and public checksum before marking the whole pack complete.
5. Append the verified variant to the registry and atomically publish the catalog. Preserve every previous voice and pack.
6. Never expose partial packs or perform generation when a learner presses Play.

The current runner and request journals are under `~/audio-work/other-languages-elevenlabs-20261004/`. They are private operational files, not repository data.
Catalog packs have `pronunciation_reviewed:false` in the private registry until a native reviewer listens. Automated decoding and source matching do not establish pronunciation quality.

## Learner behavior and validation
A voice selector appears beside lesson playback when multiple complete packs cover that recording. The choice applies to the shared recorded player, including target option audio and vocabulary. Choices are separate per locale, saved locally and through the existing authenticated settings endpoint. Failed account saves retain the device choice and show a message.
Only known recordings are remapped. Unknown recordings retain their original URL. Existing sound settings and answer behavior remain unchanged.
14 focused Node tests and production builds passed. Server build uses GOMAXPROCS=1 to respect the hosting thread limit.
Web backup: `~/backups/web-course-voices-20261004T141132Z/`. Old assets were retained.
Flutter voice selection and native pronunciation review are not implemented by this web change.
