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

## Remaining imagery work

Course and lesson scene illustrations are still pending. Use original reusable
assets with a consistent style, explicit lesson-topic mapping, localized alt
text, and a fluent review of cultural/semantic accuracy. Do not show a correct
answer through an illustration in a graded question. Keep target words
separate from interface-language titles and explanatory text.

## Verification limits

Local reconstruction omits unrelated existing public binary assets; do not
deploy its dist directly. GitHub commits preserve the original base tree and
all unchanged assets. Server deployment requires a fresh complete checkout,
backup, build and authenticated lesson checks. Native mobile, real recorded
audio playback and production learner flows require separate verification.
