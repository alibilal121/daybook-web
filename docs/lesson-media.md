# Lesson feedback and option recordings

Original SVG book-character stickers cover the question, success, mistake and
completion states. They are decorative, static (no flashing or reduced-motion
exception needed), and accompany existing translated feedback.

## Option pronunciation handoff

This change creates no audio and purchases no service. Existing exercise audio
is untouched. Missing option recordings remain silent. Pronunciation is opt-in
per lesson session and also requires the account sound setting to allow audio.
Failure to read settings leaves it disabled.

Add reviewed recordings to the exercise's existing JSON metadata:

```json
{
  "lang": "es-ES",
  "option_audio": [
    {"text": "hola", "lang": "es-ES", "audio_url": "/audio/spanish/hola.mp3", "reviewed": true},
    {"text": "adiós", "lang": "es-ES", "audio_url": "/audio/spanish/adios.mp3", "reviewed": true}
  ]
}
```

The reviewer must verify pronunciation, target locale, exact text, reuse rights,
and public availability. Use HTTPS static MP3/WAV/OGG/M4A/WebM recordings, or
root-relative URLs served by the web origin. API-origin media must use absolute
HTTPS URLs. No synthetic browser fallback or dynamic TTS URL is accepted.

All options must have exactly one reviewed matching record before playback is
enabled; this prevents availability from identifying the correct answer. Text
is NFC-normalized and trimmed for lookup only. Answer IDs, answer text, case,
accents, scoring and progress are unchanged. Repeated word tiles reuse the same
recording. Matching plays only the left (target-language) column, requiring a
recording for each left item. True/false support-language labels are excluded.

Supported renderers: classic multiple-choice/listening/fill-blank, word bank,
matching. Other mini games and Flutter remain separate work. No production
option manifest has been populated or listening verification claimed here.

Translation keys: `lesson.optionAudioOn`, `lesson.optionAudioOff`,
`lesson.optionAudioFailed`. Arabic and English fallback labels are included;
other interface languages require translations in the existing i18n service.

## Unit illustrations

Fifteen original vector scene designs cover 105 known unit IDs: the shared
12-unit Spanish/Turkish/French/German/Arabic/Japanese/Korean syllabi, plus the
older 10-unit English and 11-unit HSK1 sequences. The mapping is explicit in
`src/lib/courseVisuals.js`; unknown and advanced units receive no guessed art.
The visuals sit in unit banners outside graded questions. Existing localized
unit titles provide their meaning, so the SVGs are decorative for accessibility.
They contain no embedded text, flags, generated audio or purchased assets.

All 15 scenes were rendered and visually inspected in a contact sheet. Their
fluent/cultural review, authenticated production layout and mobile device
checks remain unverified. Individual lesson-specific illustrations are still
pending; these covers provide unit-topic context, not 48 distinct lesson scenes.

## Verification limits

Local reconstruction omits unrelated existing public binary assets; do not
deploy its dist directly. GitHub commits preserve the original base tree and
all unchanged assets. Server deployment requires a fresh complete checkout,
backup, build and authenticated lesson checks. Native mobile, real recorded
audio playback and production learner flows require separate verification.
