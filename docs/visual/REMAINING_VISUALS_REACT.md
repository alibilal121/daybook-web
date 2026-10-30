# Erydu remaining 3D visuals — React source audit

**Audited:** 2026-10-12. **Status:** candidate inventory, not proof every icon is decorative.
**Protected:** sidebar, bottom bar, app-bar notification/search controls and their existing styling.
**Completed earlier:** first batch for hearts, rewards, chat picker and chat reactions; files marked *partial* can still have unconverted icons.
**Data protection:** never replace lesson diagrams, user media, course cover images, logo/branding or user-supplied emoji content.

## Candidate summary

- Dart/JSX files reviewed: 212
- Screen/widget files with candidate lines: 105
- Candidate source lines (not individual icon assets): 360
- Files with existing Erydu 3D usage AND more candidates: 6
- Protected navigation-related source files flagged: 0

## File-by-file review checklist

Legend: *partial* = already has some 3D art. *protected* = do not touch navigation icons; inspect only unrelated decorative areas.

### 01-rewards-gamification

- [ ] `src/pages/gamification/Leaderboard.jsx` — 7 candidate lines; e.g. 8: emoji; 13: emoji; 44: Trophy; 59: Users; 119: Users; 177: Flame; 185: Star
- [ ] `src/pages/gamification/Quests.jsx` — 7 candidate lines [partial]; e.g. 40: Target; 49: CheckCircle2; 53: Sparkles; 54: emoji; 68: Target; 103: emoji; 146: Gift
- [ ] `src/components/gamification/StreakWagerCard.jsx` — 5 candidate lines; e.g. 65: Flame; 69: emoji; 74: emoji; 93: CheckCircle2; 127: Gem
- [ ] `src/pages/learning/Achievements.jsx` — 4 candidate lines; e.g. 44: Trophy; 87: Trophy; 125: Lock; 154: emoji
- [ ] `src/pages/gamification/Shop.jsx` — 2 candidate lines [partial]; e.g. 22: emoji; 163: Gem
- [ ] `src/components/gamification/StreakRepairBanner.jsx` — 1 candidate lines; e.g. 56: Gem

### 02-learning-school

- [ ] `src/pages/school/Lesson.jsx` — 11 candidate lines; e.g. 192: Trophy; 197: emoji; 225: Zap; 234: Gem; 256: Gem; 310: Trophy; 345: Compass; 436: Trophy, Target
- [ ] `src/components/lesson-renderer/languageGames.jsx` — 7 candidate lines; e.g. 18: emoji; 22: emoji; 85: emoji; 131: emoji; 186: Heart; 188: emoji; 344: emoji
- [ ] `src/components/lesson-renderer/InteractiveBlocks.jsx` — 6 candidate lines; e.g. 47: emoji; 58: emoji; 65: emoji; 193: emoji; 333: emoji; 421: emoji
- [ ] `src/pages/learning/Courses.jsx` — 6 candidate lines [partial]; e.g. 18: Trophy; 169: emoji; 175: emoji; 181: emoji; 197: GraduationCap; 243: BookOpen
- [ ] `src/components/lesson-renderer/wordGames.jsx` — 5 candidate lines; e.g. 150: emoji; 182: emoji; 184: emoji; 237: Heart; 239: emoji
- [ ] `src/pages/practice/SpeakingReview.jsx` — 5 candidate lines; e.g. 82: Mic; 91: Mic; 118: CheckCircle2; 164: Volume2; 172: Star
- [ ] `src/components/lesson-renderer/arcadeGames.jsx` — 4 candidate lines; e.g. 78: emoji; 80: Heart; 105: emoji; 174: emoji
- [ ] `src/pages/learning/CourseDetail.jsx` — 4 candidate lines; e.g. 153: emoji; 194: Lock; 200: BookOpen; 210: BookOpen
- [ ] `src/pages/learning/Guidebook.jsx` — 4 candidate lines; e.g. 48: BookOpen; 58: BookOpen; 70: Star; 123: BookOpen
- [ ] `src/pages/learning/Vocabulary.jsx` — 4 candidate lines; e.g. 28: emoji; 72: BookMarked; 186: Volume2; 205: CheckCircle2
- [ ] `src/components/lesson-renderer/pictureGames.jsx` — 3 candidate lines; e.g. 59: emoji; 74: emoji; 165: emoji
- [ ] `src/components/school/renderers/StepSolverRenderer.jsx` — 3 candidate lines; e.g. 57: emoji; 58: emoji; 84: emoji
- [ ] `src/pages/learning/LessonView.jsx` — 3 candidate lines; e.g. 63: emoji; 117: emoji; 120: emoji
- [ ] `src/pages/school/SchoolHome.jsx` — 3 candidate lines; e.g. 184: GraduationCap; 256: Star; 258: BookOpen
- [ ] `src/pages/school/SubjectHome.jsx` — 3 candidate lines; e.g. 268: BookOpen; 335: Sparkles; 350: Target
- [ ] `src/components/learning/SavedCoursesMenu.jsx` — 2 candidate lines; e.g. 86: emoji; 94: emoji
- [ ] `src/components/lesson-renderer/BlockRenderer.jsx` — 2 candidate lines; e.g. 132: emoji; 154: emoji
- [ ] `src/components/lesson-renderer/logicGames.jsx` — 2 candidate lines; e.g. 161: emoji; 246: emoji
- [ ] `src/components/lesson-renderer/quickChecks.jsx` — 2 candidate lines; e.g. 59: emoji; 60: emoji
- [ ] `src/components/school/renderers/MultipleChoiceRenderer.jsx` — 2 candidate lines; e.g. 52: emoji; 53: emoji
- [ ] `src/components/school/renderers/TimedMockRenderer.jsx` — 2 candidate lines; e.g. 23: emoji; 51: emoji
- [ ] `src/pages/learning/LearningHome.jsx` — 2 candidate lines [partial]; e.g. 27: emoji; 53: emoji
- [ ] `src/pages/learning/Lesson.jsx` — 2 candidate lines [partial]; e.g. 681: emoji; 788: emoji
- [ ] `src/pages/learning/StoryReader.jsx` — 2 candidate lines; e.g. 57: BookOpen; 70: Volume2
- [ ] `src/pages/school/AssessmentHistory.jsx` — 2 candidate lines; e.g. 27: emoji; 32: emoji
- [ ] `src/pages/school/MasteryDashboard.jsx` — 2 candidate lines; e.g. 56: Target; 77: Target
- [ ] `src/pages/school/MockExamList.jsx` — 2 candidate lines; e.g. 143: Trophy; 151: CheckCircle2
- [ ] `src/pages/school/PurchasedBookHome.jsx` — 2 candidate lines; e.g. 43: emoji; 62: BookOpen
- [ ] `src/pages/school/ReviewQueue.jsx` — 2 candidate lines; e.g. 100: CheckCircle2; 119: PartyPopper
- [ ] `src/components/learn/LessonButton.jsx` — 1 candidate lines; e.g. 78: Star
- [ ] `src/components/learning/StoryAudio.jsx` — 1 candidate lines; e.g. 13: Volume2
- [ ] `src/components/learning/StoryCard.jsx` — 1 candidate lines; e.g. 21: Lock, BookOpen
- [ ] `src/components/lesson-renderer/LessonLayoutRenderer.jsx` — 1 candidate lines; e.g. 194: emoji
- [ ] `src/components/lesson-renderer/gameKit.jsx` — 1 candidate lines; e.g. 190: Star
- [ ] `src/components/lesson/SlowAudioButton.jsx` — 1 candidate lines; e.g. 44: Volume2
- [ ] `src/components/lesson/SpeakExercise.jsx` — 1 candidate lines; e.g. 93: Mic
- [ ] `src/pages/learning/CourseView.jsx` — 1 candidate lines; e.g. 91: emoji
- [ ] `src/pages/learning/Stories.jsx` — 1 candidate lines; e.g. 44: BookOpen
- [ ] `src/pages/profile/SchoolLevelSetting.jsx` — 1 candidate lines; e.g. 114: GraduationCap
- [ ] `src/pages/school/MockExamResult.jsx` — 1 candidate lines; e.g. 93: Target

### 03-chat-reactions

- [ ] `src/pages/chat/StarredMessages.jsx` — 6 candidate lines; e.g. 86: Star; 117: emoji; 118: emoji; 119: emoji; 120: emoji; 129: Star
- [ ] `src/pages/chat/ChatList.jsx` — 4 candidate lines; e.g. 28: Star; 210: Users; 401: Star; 487: Star
- [ ] `src/pages/chat/ChatSearch.jsx` — 4 candidate lines; e.g. 177: emoji; 178: emoji; 179: emoji; 180: emoji
- [ ] `src/pages/chat/ChatThread.jsx` — 4 candidate lines; e.g. 880: Star; 965: Star; 1043: emoji; 1286: Mic
- [ ] `src/components/chat/MessageBubble.jsx` — 3 candidate lines [partial]; e.g. 14: emoji; 290: Star; 390: Star
- [ ] `src/pages/chat/NewChat.jsx` — 3 candidate lines; e.g. 77: Users; 163: emoji; 167: MessageCircle
- [ ] `src/pages/chat/ContactInfo.jsx` — 2 candidate lines; e.g. 181: Users; 242: Users
- [ ] `src/pages/chat/GroupCreate.jsx` — 2 candidate lines; e.g. 183: Users; 215: emoji
- [ ] `src/components/chat/ChatAvatar.jsx` — 1 candidate lines; e.g. 43: Users
- [ ] `src/components/chat/ChatPickerSheet.jsx` — 1 candidate lines; e.g. 113: Users

### 04-adventure-games

- [ ] `src/pages/adventure/AdventureWorld.jsx` — 11 candidate lines; e.g. 1211: emoji; 1226: emoji; 1253: emoji; 1277: emoji; 1278: emoji; 1279: emoji; 1280: emoji; 1281: emoji
- [ ] `src/pages/adventure/GateChallenge.jsx` — 5 candidate lines; e.g. 199: emoji; 202: emoji; 244: emoji; 306: emoji; 332: emoji
- [ ] `src/pages/adventure/BookMap.jsx` — 4 candidate lines; e.g. 209: Star; 270: Lock; 387: Lock; 441: Star
- [ ] `src/pages/adventure/QuestLog.jsx` — 3 candidate lines; e.g. 56: emoji; 124: emoji; 214: emoji
- [ ] `src/pages/adventure/AvatarCustomize.jsx` — 2 candidate lines; e.g. 212: emoji; 465: emoji
- [ ] `src/pages/adventure/Inventory.jsx` — 2 candidate lines; e.g. 54: emoji; 66: emoji
- [ ] `src/game3d/ValleyWorld.jsx` — 1 candidate lines; e.g. 870: Sparkles
- [ ] `src/pages/adventure/SoundPicker.jsx` — 1 candidate lines; e.g. 174: emoji

### 05-marketplace-library

- [ ] `src/pages/library/BookPage.jsx` — 4 candidate lines; e.g. 78: emoji; 84: Headphones; 101: BookOpen; 179: Lock
- [ ] `src/pages/library/Library.jsx` — 3 candidate lines; e.g. 130: emoji; 132: Headphones; 140: BookOpen
- [ ] `src/pages/library/BookReader.jsx` — 2 candidate lines; e.g. 151: Lock; 183: Lock

### 06-social-profile

- [ ] `src/pages/profile/Profile.jsx` — 21 candidate lines; e.g. 305: Zap; 312: Trophy; 354: GraduationCap; 356: BookOpen; 362: Flame; 364: Snowflake; 366: Award; 368: Crown
- [ ] `src/pages/profile/UserProfile.jsx` — 19 candidate lines; e.g. 62: emoji; 240: Users; 258: MessageCircle; 329: Flame; 331: Zap; 333: Gem; 335: Award; 361: Lock
- [ ] `src/pages/social/Friends.jsx` — 13 candidate lines; e.g. 128: Users; 143: Users; 165: Users; 188: Users; 231: Flame; 234: Star; 322: Flame; 325: Star
- [ ] `src/pages/profile/Settings.jsx` — 6 candidate lines; e.g. 206: Lock; 212: ShieldCheck; 227: Volume2; 235: Target; 263: Sparkles; 288: MessageCircle
- [ ] `src/pages/social/SocialHome.jsx` — 5 candidate lines; e.g. 16: emoji; 38: Users; 49: MessageCircle; 64: Users; 82: MessageCircle
- [ ] `src/pages/social/Compare.jsx` — 3 candidate lines; e.g. 88: Users; 110: Sparkles; 177: Sparkles
- [ ] `src/pages/profile/Security2FA.jsx` — 1 candidate lines; e.g. 104: ShieldCheck
- [ ] `src/pages/profile/StudyLevelSheet.jsx` — 1 candidate lines; e.g. 92: GraduationCap

### 07-practice

- [ ] `src/pages/practice/SpeakingList.jsx` — 9 candidate lines; e.g. 49: Mic; 64: Mic; 69: CheckCircle2; 77: Headphones; 106: Mic; 157: Mic; 160: CheckCircle2; 201: Target
- [ ] `src/pages/practice/RadioPlayer.jsx` — 6 candidate lines; e.g. 121: Headphones; 144: Headphones; 193: Headphones; 218: Volume2; 231: CheckCircle2; 232: Sparkles
- [ ] `src/pages/practice/RoleplaySummary.jsx` — 6 candidate lines; e.g. 67: MessageCircle; 69: Sparkles; 84: Trophy; 94: Star; 107: Sparkles; 149: MessageCircle
- [ ] `src/pages/practice/SideQuestPlay.jsx` — 6 candidate lines; e.g. 150: Target; 178: Trophy, Target; 189: Sparkles; 271: CheckCircle2; 340: Volume2; 386: CheckCircle2
- [ ] `src/pages/practice/MatchMadness.jsx` — 4 candidate lines; e.g. 114: Zap; 130: emoji; 135: Zap; 162: Zap
- [ ] `src/pages/practice/RoleplayList.jsx` — 4 candidate lines; e.g. 18: emoji; 124: Lock, emoji; 148: Target; 154: Sparkles
- [ ] `src/pages/practice/SideQuests.jsx` — 4 candidate lines; e.g. 39: Target; 75: Target; 158: Zap; 163: Sparkles
- [ ] `src/pages/practice/SpeakingPrompt.jsx` — 3 candidate lines; e.g. 128: CheckCircle2; 186: Volume2; 198: Mic
- [ ] `src/pages/practice/PracticeHub.jsx` — 1 candidate lines; e.g. 62: emoji
- [ ] `src/pages/practice/Radio.jsx` — 1 candidate lines; e.g. 82: Headphones

### 08-dashboard-decorations-only

- [ ] `src/components/dashboard/LedgerTab.jsx` — 9 candidate lines; e.g. 36: Star; 41: Flame; 46: Trophy; 51: Target; 65: GraduationCap; 70: BookOpen; 77: Star; 82: Trophy
- [ ] `src/components/dashboard/TodayTab.jsx` — 7 candidate lines; e.g. 295: Zap; 312: CheckCircle2; 321: Target; 406: Sparkles; 421: Compass; 422: BookOpen; 430: Users
- [ ] `src/components/dashboard/WorkTab.jsx` — 4 candidate lines; e.g. 72: Sparkles; 99: Target; 135: emoji; 144: emoji
- [ ] `src/components/dashboard/ContinueReading.jsx` — 2 candidate lines; e.g. 65: BookOpen; 68: Headphones

### 09-onboarding

- [ ] `src/pages/onboarding/Setup.jsx` — 3 candidate lines; e.g. 158: emoji; 166: GraduationCap; 167: BookOpen
- [ ] `src/pages/onboarding/LanguagePicker.jsx` — 1 candidate lines; e.g. 77: emoji

### 10-other-states

- [ ] `src/components/pro/ManualPay.jsx` — 3 candidate lines; e.g. 83: MessageCircle; 112: MessageCircle; 134: MessageCircle
- [ ] `src/components/TopNav.jsx` — 2 candidate lines; e.g. 31: emoji; 61: emoji
- [ ] `src/App.jsx` — 1 candidate lines; e.g. 211: Library
- [ ] `src/components/ErrorBoundary.jsx` — 1 candidate lines; e.g. 23: emoji
- [ ] `src/components/NewUserNotices.jsx` — 1 candidate lines; e.g. 67: Sparkles
- [ ] `src/components/WeeklyGoal.jsx` — 1 candidate lines; e.g. 33: BookOpen
- [ ] `src/components/clips/HearItPanel.jsx` — 1 candidate lines; e.g. 107: emoji
- [ ] `src/components/learn/UnitBanner.jsx` — 1 candidate lines; e.g. 24: BookOpen
- [ ] `src/components/pro/DailyLimit.jsx` — 1 candidate lines; e.g. 16: emoji
- [ ] `src/components/pro/ProBanner.jsx` — 1 candidate lines; e.g. 20: Sparkles
- [ ] `src/components/reader/AudioPlayer.jsx` — 1 candidate lines; e.g. 46: Headphones
- [ ] `src/components/ui/EryduArt.jsx` — 1 candidate lines; e.g. 7: emoji
- [ ] `src/pages/auth/TwoFAChallengeModal.jsx` — 1 candidate lines; e.g. 51: ShieldCheck
- [ ] `src/pages/pro/Pro.jsx` — 1 candidate lines; e.g. 45: Sparkles

## Definition of done per screen

1. Verify which tokens are truly decorative before replacing; preserve functional accessibility, icon hit targets and semantics.
2. Use bundled 3D artwork from the common asset registry, or commission original art when a generic emoji asset looks cheap or mismatched.
3. Verify 24/48/96px clarity, dark/light, small device widths, Arabic RTL and high text scaling.
4. Chat payloads remain Unicode text and existing messages/reactions continue to render.
5. Run analyzer/tests (Flutter) or JSX parse/build (React). No deployment before an actual production build and visual smoke test.
6. Add completed replacements to an asset manifest; do not call the app-wide migration complete solely because this checklist has been generated.

