# Recorded course playback, no fallback voices

The owner requested empty audio placeholders until approved recordings are
available, with no extra billing. Vocabulary, stories and radio previously
used browser speech forced to zh-CN. The shared lesson player also substituted
browser speech for old StreamElements links. Those fallbacks are removed.

## Behavior

- Vocabulary plays word.audio_url; stories and radio play line.audio_url.
  Missing recordings disable listening buttons; reading still works.
- Real HTTPS or web-root-relative MP3/WAV/OGG/M4A/WebM files are accepted.
  Dynamic TTS URLs, insecure URLs and invalid schemes are not played.
- Account sound settings and the game mute control are respected. Failure to
  fetch settings leaves playback disabled. Unmount/route changes stop clips.
- Shared recording focus prevents overlapping lesson/option/vocabulary audio.
  Slow playback retains its rate. Audio failures are recoverable.
- Missing/unsupported listening URLs use the existing ungraded skip path.
  If a static listening recording fails to play, the lesson also offers that
  skip path; no answer, heart or XP is awarded by an audio failure.
- Studio listen-and-choose no longer synthesizes speakText; it requires an
  actual recording and cannot grade a choice until playback starts successfully.
- Existing database audio links are preserved. This creates, replaces or
  purchases no recording. Quality/licence of old files is not certified here.
- Option playback still requires every eligible option to carry a reviewed
  matching record. Its contract is in docs/lesson-media.md.

## Handoff

Upload approved files through the existing media workflow and populate the
stored word/line/exercise audio_url field; use absolute HTTPS URLs for media
on realtime.erydu.com. Empty values stay empty until the file is reviewed.
Do not paste a TTS-service URL or add a browser voice as a substitute. Radio
and story API storage support for line.audio_url must be verified by the audio
agent before populating it. New missing recordings remain the task in #199.

Translation keys use the existing i18n service with Arabic/English fallbacks:
lesson.audioPending, lesson.optionAudioFailed, lesson.tapToHear.

## Verification

19 Node tests passed, including shared recording focus, slow rate, stale end
callbacks, failed Audio construction, recording URL validation and listening
skip classification. Existing exercise support and speech matching tests pass.
Local production Vite build passed. Live deployment and authenticated playback
are reported separately; no quality claims based only on a file URL.
