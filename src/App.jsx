import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { useLocale } from './contexts/LocaleContext';
import { useSetupStatus, schoolHidden } from './lib/setupStatus';
import PrivateRoute from './components/PrivateRoute';
import PublicRoute from './components/PublicRoute';
import AppShell from './components/AppShell';

const Login = lazy(() => import('./pages/auth/Login'));
const ForgotPassword = lazy(() => import('./pages/auth/PasswordPages').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('./pages/auth/PasswordPages').then((m) => ({ default: m.ResetPassword })));
const ChangePassword = lazy(() => import('./pages/auth/PasswordPages').then((m) => ({ default: m.ChangePassword })));
const ContentPage = lazy(() => import('./pages/legal/ContentPage'));
const Register = lazy(() => import('./pages/auth/Register'));
const LanguagePicker = lazy(() => import('./pages/onboarding/LanguagePicker'));
const Setup = lazy(() => import('./pages/onboarding/Setup'));
const Home = lazy(() => import('./pages/Home'));

const ChatList = lazy(() => import('./pages/chat/ChatList'));
const ChatThread = lazy(() => import('./pages/chat/ChatThread'));
const ContactInfo = lazy(() => import('./pages/chat/ContactInfo'));
const NewChat = lazy(() => import('./pages/chat/NewChat'));
const GroupCreate = lazy(() => import('./pages/chat/GroupCreate'));
const ChatSearch = lazy(() => import('./pages/chat/ChatSearch'));
const StarredMessages = lazy(() => import('./pages/chat/StarredMessages'));

const Courses = lazy(() => import('./pages/learning/Courses'));
const Pro = lazy(() => import('./pages/pro/Pro'));
const CourseDetail = lazy(() => import('./pages/learning/CourseDetail'));
const Lesson = lazy(() => import('./pages/learning/Lesson'));
const Library = lazy(() => import('./pages/library/Library'));
const BookPage = lazy(() => import('./pages/library/BookPage'));
const BookReader = lazy(() => import('./pages/library/BookReader'));
const MyBookReader = lazy(() => import('./pages/library/MyBookReader'));
function BookRedirect() { const { bookId } = useParams(); return <Navigate to={`/library/${bookId}`} replace />; }

const SideQuestPlay = lazy(() => import('./pages/practice/SideQuestPlay'));
const MatchMadness = lazy(() => import('./pages/practice/MatchMadness'));
const SideQuests = lazy(() => import('./pages/practice/SideQuests'));
const Radio = lazy(() => import('./pages/practice/Radio'));
const RadioPlayer = lazy(() => import('./pages/practice/RadioPlayer'));

const SocialHome = lazy(() => import('./pages/social/SocialHome'));
const Friends = lazy(() => import('./pages/social/Friends'));
const Feed = lazy(() => import('./pages/social/Feed'));

const Profile = lazy(() => import('./pages/profile/Profile'));
const UserProfile = lazy(() => import('./pages/profile/UserProfile'));
const Security2FA = lazy(() => import('./pages/profile/Security2FA'));
const PhoneVerify = lazy(() => import('./pages/profile/PhoneVerify'));
const SupportPage = lazy(() => import('./pages/support/Support'));
const Settings = lazy(() => import('./pages/profile/Settings'));
const BlockedUsers = lazy(() => import('./pages/settings/BlockedUsers'));
const SpeakingList = lazy(() => import('./pages/practice/SpeakingList'));
const SpeakingPrompt = lazy(() => import('./pages/practice/SpeakingPrompt'));
const RoleplayList = lazy(() => import('./pages/practice/RoleplayList'));
const RoleplayChat = lazy(() => import('./pages/practice/RoleplayChat'));
const Leaderboard = lazy(() => import('./pages/gamification/Leaderboard'));
const QuestsPage = lazy(() => import('./pages/gamification/Quests'));
const ShopPage = lazy(() => import('./pages/gamification/Shop'));
const Vocabulary = lazy(() => import('./pages/learning/Vocabulary'));
const ReviewHub = lazy(() => import('./pages/review/ReviewHub'));
const VocabReview = lazy(() => import('./pages/learning/VocabReview'));
const HearIt = lazy(() => import('./pages/learning/HearIt'));
const Stories = lazy(() => import('./pages/learning/Stories'));
const Achievements = lazy(() => import('./pages/learning/Achievements'));
const Guidebook = lazy(() => import('./pages/learning/Guidebook'));
const StoryReader = lazy(() => import('./pages/learning/StoryReader'));
const SpeakingReview = lazy(() => import('./pages/practice/SpeakingReview'));
const RoleplaySummary = lazy(() => import('./pages/practice/RoleplaySummary'));
const Compare = lazy(() => import('./pages/social/Compare'));
const SchoolHome = lazy(() => import('./pages/school/SchoolHome'));
const SubjectHome = lazy(() => import('./pages/school/SubjectHome'));
const SchoolLesson = lazy(() => import('./pages/school/Lesson'));
const MockExamList = lazy(() => import('./pages/school/MockExamList'));
const SchoolReviewPage = lazy(() => import('./pages/school/SchoolReviewPage'));
const MockExamRunner = lazy(() => import('./pages/school/MockExamRunner'));
const MockExamResult = lazy(() => import('./pages/school/MockExamResult'));
const AssessmentHistory = lazy(() => import('./pages/school/AssessmentHistory'));
const SkillDetail = lazy(() => import('./pages/school/SkillDetail'));
const MasteryDashboard = lazy(() => import('./pages/school/MasteryDashboard'));
const AdventureWorld = lazy(() => import('./pages/adventure/AdventureWorld'));
const GateChallenge = lazy(() => import('./pages/adventure/GateChallenge'));
const AvatarSelect = lazy(() => import('./pages/adventure/AvatarSelect'));
const AvatarCustomize = lazy(() => import('./pages/adventure/AvatarCustomize'));
const QuestLog = lazy(() => import('./pages/adventure/QuestLog'));
const Inventory = lazy(() => import('./pages/adventure/Inventory'));
const Passport = lazy(() => import('./pages/adventure/Passport'));

// Old review URLs now live in the Review hub; keep bookmarks and
// notification links working (query string is carried over).
function ToReview({ tab }) {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (tab) params.set('tab', tab);
  const qs = params.toString();
  return <Navigate to={`/review${qs ? `?${qs}` : ''}`} replace />;
}

function RequireLanguage({ children }) {
  const { needsOnboarding } = useLocale();
  const setup = useSetupStatus();
  const loc = useLocation();
  // The server says whether this is a brand-new account; people who already set up (or have learning history) are never asked again.
  // A missing browser-local learning language is not proof this account is new.
  // Enrollment is restored from the API; the account's server-side onboarding
  // status decides whether first-run setup is actually required.
  if (setup?.setupComplete === false) return <Navigate to="/welcome" replace state={{ from: loc.pathname }} />;
  if (!setup && needsOnboarding) return null; // Wait for account status, don't flash setup.
  if (schoolHidden(setup) && loc.pathname.startsWith('/school')) return <Navigate to="/learn" replace />;
  return children;
}

// Everything inside this uses the persistent sidebar
const shell = (el) => <PrivateRoute><RequireLanguage><AppShell /></RequireLanguage></PrivateRoute>;
// ^ but wait — AppShell uses <Outlet>, so children must be nested routes
// Using a wrapper that provides context but renders el directly is cleaner

// Simpler: build with nested <Route element={<AppShell />}>
export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
        <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/settings/password" element={<PrivateRoute><ChangePassword /></PrivateRoute>} />

      {/* Onboarding */}
      <Route path="/welcome" element={<PrivateRoute><Setup /></PrivateRoute>} />
      <Route path="/change-language" element={<PrivateRoute><LanguagePicker isOnboarding={false} /></PrivateRoute>} />

      {/* All these share the AppShell (sidebar + outlet) */}
      <Route
        element={
          <PrivateRoute>
            <RequireLanguage>
              <AppShell />
            </RequireLanguage>
          </PrivateRoute>
        }
      >
        {/* Home tabs (Today / Body / Work); retired Ledger redirects to Profile. */}
        <Route path="/" element={<Home />} />
        <Route path="/body" element={<Home />} />
        <Route path="/ledger" element={<Navigate to="/profile" replace />} />
        <Route path="/work" element={<Home />} />

        {/* Learning */}
        <Route path="/learn" element={<Courses />} />
        <Route path="/pro" element={<Pro />} />
        <Route path="/learn/:courseId" element={<CourseDetail />} />
        <Route path="/lesson/:lessonId" element={<Lesson />} />

        {/* Practice */}
        <Route path="/practice" element={<Navigate to="/review" replace />} />
        <Route path="/practice/mistakes" element={<ToReview tab="mistakes" />} />
        <Route path="/practice/match" element={<MatchMadness />} />
        <Route path="/practice/quests" element={<SideQuests />} />
        <Route path="/practice/quests/:questId" element={<SideQuestPlay />} />
        <Route path="/practice/radio" element={<Radio />} />
        <Route path="/practice/radio/:id" element={<RadioPlayer />} />

        {/* Chat */}
        <Route path="/chat" element={<ChatList />} />
        <Route path="/chat/new" element={<NewChat />} />
        <Route path="/chat/group" element={<GroupCreate />} />
        <Route path="/chat/search" element={<ChatSearch />} />
        <Route path="/chat/starred" element={<StarredMessages />} />

        {/* Social */}
        <Route path="/social" element={<SocialHome />} />
        <Route path="/social/friends" element={<Friends />} />
        <Route path="/social/feed" element={<Feed />} />

        {/* Profile */}

        <Route path="/practice/speaking" element={<SpeakingList />} />
        <Route path="/practice/speaking/:promptId" element={<SpeakingPrompt />} />
        <Route path="/practice/roleplay" element={<RoleplayList />} />
        <Route path="/practice/roleplay/:scenarioId" element={<RoleplayChat />} />
        <Route path="/gamification/leaderboard" element={<Leaderboard />} />
        <Route path="/gamification/quests" element={<QuestsPage />} />
        <Route path="/gamification/shop" element={<ShopPage />} />

        <Route path="/learn/vocabulary" element={<Vocabulary />} />
        <Route path="/review" element={<ReviewHub />} />
        <Route path="/learn/hear-it" element={<HearIt />} />
        <Route path="/learn/review" element={<VocabReview />} />
        <Route path="/learn/stories" element={<Stories />} />
        <Route path="/learn/stories/:storyId" element={<StoryReader />} />
        <Route path="/learn/achievements" element={<Achievements />} />
                <Route path="/legal/:slug" element={<ContentPage />} />
<Route path="/learn/guidebook/:unitId" element={<Guidebook />} />

        
        <Route path="/practice/speaking/review" element={<SpeakingReview />} />
        <Route path="/practice/roleplay/:scenarioId/summary/:sessionId" element={<RoleplaySummary />} />
        <Route path="/practice/roleplay/:scenarioId/summary" element={<RoleplaySummary />} />
        <Route path="/social/compare/:userId" element={<Compare />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/u/:userId" element={<UserProfile />} />
        <Route path="/profile/security" element={<Security2FA />} />
        <Route path="/profile/phone" element={<PhoneVerify />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/blocked" element={<BlockedUsers />} />
              {/* School curriculum */}
          <Route path="/school"                          element={<PrivateRoute><SchoolHome /></PrivateRoute>} />
          <Route path="/school/subjects/:gradeId/:subjectId" element={<PrivateRoute><SubjectHome /></PrivateRoute>} />
          <Route path="/school/books/:bookId" element={<BookRedirect />} />
          {/* Library: the learner's books, one book's page, and the reader (works with or without School) */}
          <Route path="/library" element={<Library />} />
          <Route path="/library/mine/:id" element={<MyBookReader />} />
          <Route path="/library/:bookId" element={<BookPage />} />
          <Route path="/library/:bookId/read/:lessonId?" element={<BookReader />} />
          <Route path="/school/lessons/:lessonId"        element={<SchoolLesson />} />
          <Route path="/school/review" element={<SchoolReviewPage />} />
                    <Route path="/school/mock-exams"                     element={<PrivateRoute><MockExamList /></PrivateRoute>} />
          <Route path="/school/mock-exams/:assessmentId/runner" element={<PrivateRoute><MockExamRunner /></PrivateRoute>} />
          <Route path="/school/mock-exams/:assessmentId/result" element={<PrivateRoute><MockExamResult /></PrivateRoute>} />
          <Route path="/school/exam-history" element={<PrivateRoute><AssessmentHistory /></PrivateRoute>} />
          <Route path="/school/skills/:skillId" element={<PrivateRoute><SkillDetail /></PrivateRoute>} />
          <Route path="/school/mastery"                  element={<PrivateRoute><MasteryDashboard /></PrivateRoute>} />

          {/* Adventure game.
              A cube on the world map opens /adventure/book/<cube id>.
              There is deliberately no /adventure/location route any more —
              the book map IS the location screen. */}
          <Route path="/adventure"                 element={<AdventureWorld />} />
          <Route path="/adventure/gate/:lessonId"  element={<GateChallenge />} />
          <Route path="/adventure/avatar-select"   element={<AvatarSelect />} />
          <Route path="/adventure/avatar"          element={<AvatarCustomize />} />
          <Route path="/adventure/quests"          element={<QuestLog />} />
          <Route path="/adventure/inventory"       element={<Inventory />} />
          <Route path="/adventure/passport"        element={<Passport />} />

      </Route>

      {/* Chat thread — full screen, no sidebar */}
      <Route
        path="/chat/:id"
        element={
          <PrivateRoute>
            <RequireLanguage>
              <ChatThread />
            </RequireLanguage>
          </PrivateRoute>
        }
      />
        <Route path="/chat/:id/info" element={<ContactInfo />} />

      <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
      </Suspense>
  );
}

function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-emerald-600" />
    </div>
  );
}
