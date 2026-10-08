import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {Bell, BellOff, BellRing, Globe, Sun, Moon, Monitor,
  Volume2, VolumeX, Target, User, Lock, LogOut,
  ChevronRight, Mail, Shield, Info, ExternalLink,
  Check, Sparkles, GraduationCap, ChevronDown, ChevronLeft,
  Trash2, AlertTriangle, X, Loader2,
  MessageCircle, Search, Eye, BarChart2, Circle, Clock } from 'lucide-react';
import WeeklyGoal from '../../components/WeeklyGoal';
import api from '../../api/client';
import { schoolApi } from '../../api/school';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useTheme } from '../../contexts/ThemeContext';
import { usePush } from '../../lib/push/PushProvider';
import { languageLabel } from '../../i18n/languages';

export default function Settings() {
  const navigate = useNavigate();
  const { t } = useLocale();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const { lang, setLang, learningLang, setLearningLang } = useLocale();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const { status: pushStatus, register: registerPush } = usePush();

  const [settings, setSettings] = useState({
    sound: true,
    dailyGoal: 3 });
  const [dailyGoalInput, setDailyGoalInput] = useState(3);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [privacy, setPrivacy] = useState({
    whoCanMessage: 'everyone',
    whoCanSearch: 'everyone',
    showInSearch: true,
    whoCanSeeStats: 'everyone',
    showOnlineStatus: true,
  });
  const [timeFormat, setTimeFormatState] = useState(
    () => localStorage.getItem('chat_time_format') || '24h'
  );
  const setTimeFormat = (v) => {
    setTimeFormatState(v);
    try { localStorage.setItem('chat_time_format', v); } catch (_) {}
  };
  const [enablingPush, setEnablingPush] = useState(false);

  // Danger zone — account deletion
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletionStatus, setDeletionStatus] = useState(null);

  useEffect(() => {
    api.get('/users/me/deletion-status')
      .then(r => setDeletionStatus(r.data))
      .catch(() => {});
  }, []);

  // ── Study Level management ──
  const [grades, setGrades] = useState([]);
  const [currentGrade, setCurrentGrade] = useState(null);
  const [showGradePicker, setShowGradePicker] = useState(false);
  const [changingGrade, setChangingGrade] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('grade');
  const [pendingGrade, setPendingGrade] = useState(null);
  const [currentBranch, setCurrentBranch] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branchesByGrade, setBranchesByGrade] = useState({});

  useEffect(() => {
    Promise.all([
      schoolApi.listGrades(lang).catch(() => []),
      schoolApi.myCurriculum().catch(() => null),
      schoolApi.listBranches(null, lang).catch(() => []),
    ]).then(([g, c, b]) => {
      const __byGrade = {};
      (Array.isArray(b) ? b : []).forEach(br => {
        if (!br || !br.grade_id) return;
        if (!__byGrade[br.grade_id]) __byGrade[br.grade_id] = [];
        __byGrade[br.grade_id].push(br);
      });
      setBranchesByGrade(__byGrade);
      const arr = Array.isArray(g) ? g : [];
      setGrades(arr);
      if (c && c.grade_id) {
        const gr = arr.find(function(x){ return x.id === c.grade_id; });
        setCurrentGrade(gr || { id: c.grade_id, name_ar: c.grade_id, name_en: c.grade_id });
        if (c.branch_id) setCurrentBranch((Array.isArray(b) ? b : []).find(x => x.id === c.branch_id) || null);
      }
    });
  }, [lang]);

  const handleChangeGrade = async (gradeId) => {
    if (!gradeId) { setShowGradePicker(false); return; }

    let brs = (branchesByGrade && branchesByGrade[gradeId]) || [];
    if (brs.length === 0) {
      try { brs = (await schoolApi.listBranches(gradeId, lang)) || []; } catch { brs = []; }
    }

    if (Array.isArray(brs) && brs.length > 0) {
      setBranches(brs);
      setPendingGrade(gradeId);
      return;
    }

    if (currentGrade && gradeId === currentGrade.id) {
      setShowGradePicker(false);
      return;
    }

    await submitEnroll(gradeId, null);
  };

  const submitEnroll = async (gradeId, branchId) => {
    setChangingGrade(true);
    try {
      await schoolApi.enroll(gradeId, branchId);
      toast.success(lang === 'ar' ? 'تم تحديث المرحلة الدراسية' : 'Study level updated');
      const gr = grades.find(g => g.id === gradeId);
      if (gr) setCurrentGrade(gr);
      if (branchId) {
        const allBranches = Object.values(branchesByGrade).flat();
        setCurrentBranch(allBranches.find(b => b.id === branchId) || null);
      } else {
        setCurrentBranch(null);
      }
      setOpen(false);
    } catch (err) {
      toast.error(lang === 'ar' ? 'تعذر تغيير المرحلة' : 'Failed to change level');
    } finally {
      setChangingGrade(false);
    }
  };

  useEffect(() => {
    api.get('/settings')
      .then(r => {
        const s = r.data || {};
        setSettings({
          sound: s.sound !== false,
          dailyGoal: s.daily_goal || 3 });
        setDailyGoalInput(s.daily_goal || 3);
        setPrivacy({
          whoCanMessage: s.privacy_who_can_message || 'everyone',
          whoCanSearch: s.privacy_who_can_search || 'everyone',
          showInSearch: s.privacy_show_in_search !== false,
          whoCanSeeStats: s.privacy_who_can_see_stats || 'everyone',
          showOnlineStatus: s.privacy_show_online_status !== false,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const savePrivacy = async (key, value) => {
    try {
      await api.post('/settings', { key, value });
    } catch {
      toast.error(t('auto.failed'));
    }
  };

  const handleLogout = () => {
    if (!confirm(t('auto.sign_out_of_daybook'))) return;
    logout();
    nav('/login', { replace: true });
  };

  const toggleSound = async () => {
    const next = !settings.sound;
    setSettings({ ...settings, sound: next });
    try {
      await api.post('/settings', { key: 'sound', value: next });
      toast.success(next ? t('settings.soundOnToast') : t('settings.soundOffToast'));
    } catch {
      setSettings({ ...settings, sound: !next });
      toast.error(t('auto.failed'));
    }
  };

  const saveDailyGoal = async () => {
    const goal = Math.max(1, Math.min(20, dailyGoalInput));
    setSaving(true);
    try {
      await api.post('/settings', { key: 'daily_goal', value: goal });
      setSettings({ ...settings, dailyGoal: goal });
      setDailyGoalInput(goal);
      toast.success(t('auto.daily_goal_saved'));
    } catch {
      toast.error(t('auto.failed'));
    } finally {
      setSaving(false);
    }
  };

  const enablePush = async () => {
    setEnablingPush(true);
    try {
      await registerPush();
      if (Notification.permission === 'granted') {
        toast.success(t('auto.notifications_enabled'));
      } else if (Notification.permission === 'denied') {
        toast.error(t('auto.permission_denied_check_browser_settings'));
      } else {
        toast.info(t('auto.request_sent'));
      }
    } catch (err) {
      toast.error(t('auto.failed_to_enable_notifications'));
    } finally {
      setEnablingPush(false);
    }
  };

  const pushGranted = pushStatus === 'granted' || (typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const pushDenied = pushStatus === 'denied' || (typeof Notification !== 'undefined' && Notification.permission === 'denied');

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1100px] px-4 py-6 pb-24 sm:px-6 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10 lg:px-10">
          <SettingsIndex
            items={[
              ['notifications', t('auto.notifications')],
              ['account', t('auto.account')],
              ['preferences', t('auto.preferences')],
              ['privacy', t('settings.privacy')],
              ['language', t('auto.language')],
              ['appearance', t('auto.appearance')],
              ['about', t('auto.about')],
              ['danger', t('auto.danger_zone') || 'Danger zone'],
            ]}
          />
          <div className="min-w-0 max-w-3xl space-y-6">

          {/* ═══ Notifications ═══ */}
          <Section id="notifications" title={t('auto.notifications')}>
            <Row
              icon={pushGranted ? <BellRing size={18} className="text-emerald-600" />
                  : pushDenied ? <BellOff size={18} className="text-rose-500" />
                  : <Bell size={18} className="text-zinc-400" />}
              label={t('settings.pushNotifications')}
              sub={
                pushGranted
                  ? t('settings.pushEnabledSub')
                  : pushDenied
                  ? t('settings.pushBlockedSub')
                  : t('settings.pushPromptSub')
              }
              right={
                pushGranted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    <Check size={11} strokeWidth={3} />{t('auto.on')}</span>
                ) : pushDenied ? (
                  <span className="text-xs font-medium text-rose-500 bg-rose-50 px-2.5 py-1 rounded-full">{t('auto.blocked')}</span>
                ) : (
                  <button
                    onClick={enablePush}
                    disabled={enablingPush}
                    className="px-3 h-9 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 active:scale-[0.98] transition disabled:opacity-50"
                  >
                    {enablingPush ? t('settings.enabling') : t('settings.enable')}
                  </button>
                )
              }
            />
          </Section>

          {/* ═══ Account ═══ */}
          <Section id="account" title={t('auto.account')}>
            <Row
              icon={<User size={18} className="text-zinc-400" />}
              label={t('settings.username')}
              sub={user?.username || '—'}
            />
            <Row
              icon={<Mail size={18} className="text-zinc-400" />}
              label={t('settings.email')}
              sub={user?.email || '—'}
            />
            <ActionRow
              icon={<Lock size={18} className="text-zinc-400" />}
              label={t('settings.changePassword')}
              sub={t('settings.changePasswordSub')}
              onClick={() => nav('/forgot-password')}
            />
          </Section>

          {/* ═══ Preferences ═══ */}
          <Section id="preferences" title={t('auto.preferences')}>
            <ToggleRow
              icon={settings.sound
                ? <Volume2 size={18} className="text-emerald-600" />
                : <VolumeX size={18} className="text-zinc-400" />}
              label={t('settings.soundEffects')}
              sub={settings.sound ? t('settings.soundOnSub') : t('settings.soundOffSub')}
              value={settings.sound}
              onToggle={toggleSound}
            />

            <div className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
                  <Target size={18} className="text-zinc-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-zinc-900">{t('auto.daily_goal')}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{t('auto.lessons_to_complete_each_day')}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 5, 10].map(n => (
                  <button
                    key={n}
                    onClick={() => setDailyGoalInput(n)}
                    className={`flex-1 h-10 rounded-lg border-2 text-sm font-semibold transition ${
                      dailyGoalInput === n
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {dailyGoalInput !== settings.dailyGoal && (
                <button
                  onClick={saveDailyGoal}
                  disabled={saving}
                  className="w-full mt-3 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {saving ? t('settings.saving') : t('settings.saveGoal')}
                </button>
              )}
            </div>
            <div className="border-t border-zinc-100"><WeeklyGoal editable /></div>
          </Section>

          {/* ═══ Privacy ═══ */}
          <Section id="privacy" title={t('settings.privacy')}>
            <SelectRow
              icon={<MessageCircle size={18} className="text-zinc-400" />}
              label={t('settings.whoCanMessage')}
              sub={t('settings.whoCanMessageSub')}
              value={privacy.whoCanMessage}
              onChange={v => {
                setPrivacy({ ...privacy, whoCanMessage: v });
                savePrivacy('privacy_who_can_message', v);
              }}
            />
            <SelectRow
              icon={<Search size={18} className="text-zinc-400" />}
              label={t('settings.whoCanSearch')}
              sub={t('settings.whoCanSearchSub')}
              value={privacy.whoCanSearch}
              onChange={v => {
                setPrivacy({ ...privacy, whoCanSearch: v });
                savePrivacy('privacy_who_can_search', v);
              }}
            />
            <ToggleRow
              icon={<Eye size={18} className="text-zinc-400" />}
              label={t('settings.showInSearch')}
              sub={t('settings.showInSearchSub')}
              value={privacy.showInSearch}
              onToggle={() => {
                const next = !privacy.showInSearch;
                setPrivacy({ ...privacy, showInSearch: next });
                savePrivacy('privacy_show_in_search', next);
              }}
            />
            <SelectRow
              icon={<BarChart2 size={18} className="text-zinc-400" />}
              label={t('settings.whoCanSeeStats')}
              sub={t('settings.whoCanSeeStatsSub')}
              value={privacy.whoCanSeeStats}
              onChange={v => {
                setPrivacy({ ...privacy, whoCanSeeStats: v });
                savePrivacy('privacy_who_can_see_stats', v);
              }}
            />
            <ToggleRow
              icon={<Circle size={18} className="text-zinc-400" />}
              label="Show online status"
              sub="Let others see when you're online and your last seen time"
              value={privacy.showOnlineStatus}
              onToggle={() => {
                const next = !privacy.showOnlineStatus;
                setPrivacy({ ...privacy, showOnlineStatus: next });
                savePrivacy('privacy_show_online_status', next);
              }}
            />
          </Section>

          {/* ═══ Language ═══ */}
          <Section id="language" title={t('auto.language')}>
            <Row
              icon={<Globe size={18} className="text-zinc-400" />}
              label={t('settings.interfaceLanguage')}
              sub={lang === 'ar' ? 'العربية' : 'English'}
              right={
                <select
                  value={lang}
                  onChange={e => setLang(e.target.value)}
                  className="text-sm font-medium text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 h-9 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="en">{t('auto.english')}</option>
                  <option value="ar">العربية</option>
                </select>
              }
            />
            <ActionRow
              icon={<Sparkles size={18} className="text-zinc-400" />}
              label={t('settings.learningLanguage')}
              sub={learningLang ? languageLabel(learningLang, lang) : t('settings.notSet')}
              onClick={() => nav('/change-language')}
            />
          </Section>

          {/* ═══ Appearance ═══ */}
          <Section id="appearance" title={t('auto.appearance')}>
            <div className="p-4">
              <div className="text-sm font-semibold text-zinc-900 mb-3">{t('auto.theme')}</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light',  Icon: Sun,     label: t('settings.themeLight') },
                  { id: 'dark',   Icon: Moon,    label: t('settings.themeDark') },
                  { id: 'system', Icon: Monitor, label: t('settings.themeSystem') },
                ].map(({ id, Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => setThemeMode(id)}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-lg border-2 transition ${
                      themeMode === id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.75} />
                    <span className="text-xs font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border-t border-zinc-100">
              <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
                <Clock size={18} className="text-zinc-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-zinc-900">Time format</div>
                <div className="text-xs text-zinc-500 mt-0.5">How message times are displayed</div>
              </div>
              <select
                value={timeFormat}
                onChange={e => setTimeFormat(e.target.value)}
                className="text-sm font-medium text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 h-9 focus:border-emerald-600 focus:outline-none"
              >
                <option value="24h">24-hour</option>
                <option value="12h">12-hour</option>
              </select>
            </div>
          </Section>

                    <Section title={lang === 'ar' ? 'المرحلة الدراسية' : 'Study Level'}>
          <button
            onClick={() => {
              if (open && step === 'grade') { setOpen(false); }
              else { setOpen(true); setStep('grade'); setPendingGrade(null); }
            }}
            className="w-full flex items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-zinc-50"
          >
            <GraduationCap size={18} className="text-emerald-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-zinc-800">
                {lang === 'ar' ? 'المرحلة الحالية' : 'Current level'}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {currentGrade
                  ? [
                      lang === 'ar' ? currentGrade.name_ar : currentGrade.name_en,
                      currentBranch ? (lang === 'ar' ? currentBranch.name_ar : currentBranch.name_en) : null
                    ].filter(Boolean).join(' · ')
                  : (lang === 'ar' ? 'غير محدد — اضغط للاختيار' : 'Not set — tap to choose')}
              </div>
            </div>
            <ChevronDown
              size={18}
              className={`text-zinc-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </button>

          {open && (
            <div className="border-t border-zinc-100 bg-zinc-50/70">
              {step === 'grade' && (
                <ul className="py-1">
                  {(!grades || grades.length === 0) && (
                    <li className="px-5 py-6 text-center text-xs text-zinc-400">
                      {lang === 'ar' ? 'لا توجد مراحل متاحة' : 'No levels available'}
                    </li>
                  )}
                  {(grades || []).map(g => {
                    const isCurrent = currentGrade && currentGrade.id === g.id;
                    const hasBranch = (branchesByGrade?.[g.id] || []).length > 0;
                    return (
                      <li key={g.id}>
                        <button
                          disabled={changingGrade}
                          onClick={async () => {
                            const brs = branchesByGrade?.[g.id] || [];
                            if (brs.length > 0 && !isCurrent) {
                              setPendingGrade(g.id);
                              setStep('branch');
                            } else if (isCurrent) {
                              setOpen(false);
                            } else {
                              await submitEnroll(g.id, null);
                            }
                          }}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-start transition hover:bg-white disabled:opacity-50 ${isCurrent ? 'bg-emerald-50/60' : ''}`}
                        >
                          <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                            <span className={`text-sm ${isCurrent ? 'font-semibold text-emerald-800' : 'font-medium text-zinc-800'}`}>
                              {lang === 'ar' ? g.name_ar : g.name_en}
                            </span>
                            {hasBranch && (
                              <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                                {lang === 'ar' ? 'فرع' : 'Branch'}
                              </span>
                            )}
                            {isCurrent && (
                              <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-600">
                                {lang === 'ar' ? 'الحالية' : 'Current'}
                              </span>
                            )}
                          </div>
                          <ChevronRight size={14} className="text-zinc-300 shrink-0" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {step === 'branch' && (
                <ul className="py-1">
                  <li>
                    <button
                      onClick={() => { setStep('grade'); setPendingGrade(null); }}
                      className="w-full flex items-center gap-2 px-5 py-2.5 text-start text-xs text-zinc-500 hover:text-zinc-800 hover:bg-white transition"
                    >
                      <ChevronLeft size={14} />
                      {lang === 'ar' ? 'رجوع' : 'Back'}
                    </button>
                  </li>
                  {(branchesByGrade?.[pendingGrade] || []).map(b => {
                    const isCurrentB = currentBranch && currentBranch.id === b.id;
                    return (
                      <li key={b.id}>
                        <button
                          disabled={changingGrade}
                          onClick={() => submitEnroll(pendingGrade, b.id)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-start transition hover:bg-white disabled:opacity-50 ${isCurrentB ? 'bg-emerald-50/60' : ''}`}
                        >
                          <div className={`flex-1 text-sm ${isCurrentB ? 'font-semibold text-emerald-800' : 'font-medium text-zinc-800'}`}>
                            {lang === 'ar' ? b.name_ar : b.name_en}
                          </div>
                          <ChevronRight size={14} className="text-zinc-300 shrink-0" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </Section>

{/* ═══ About ═══ */}
          <Section id="about" title={t('auto.about')}>
            <Row
              icon={<Info size={18} className="text-zinc-400" />}
              label={t('settings.version')}
              sub="Daybook Web v1.0"
            />
          </Section>

          {/* ═══ Danger Zone ═══ */}
          <Section id="danger" title={t('auto.danger_zone') || 'Danger zone'}>
            <div className="flex flex-col gap-3">
              {deletionStatus?.pending ? (
                <div className="rounded-xl border border-warning/40 bg-warning/10 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle size={18} className="text-ink shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-ink">
                        {t('auto.deletion_pending') || 'Deletion pending'}
                      </div>
                      <div className="text-xs text-ink mt-1">
                        {t('auto.deletion_scheduled') || 'Your account is scheduled for deletion on'}{' '}
                        <strong>{new Date(deletionStatus.scheduled_at).toLocaleDateString()}</strong>
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            await api.post('/users/me/cancel-delete');
                            toast.success(t('auto.deletion_cancelled') || 'Deletion cancelled');
                            setDeletionStatus({ pending: false });
                          } catch { toast.error('Failed to cancel'); }
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                      >
                        <Check size={12} /> {t('auto.cancel_deletion') || 'Cancel deletion'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Trash2 size={18} className="text-rose-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-rose-900">
                        {t('auto.delete_account') || 'Delete account'}
                      </div>
                      <div className="text-xs text-rose-700/80 mt-1">
                        {t('auto.delete_account_help') || 'Permanently delete your account and all your data. You have 30 days to change your mind.'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    <Trash2 size={13} /> {t('auto.delete_account') || 'Delete account'}
                  </button>
                </div>
              )}
            </div>
          </Section>

          {/* ═══ Sign out ═══ */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-5 py-4 rounded-xl bg-white border border-zinc-200 text-start transition-colors hover:bg-red-50 group"
          >
            <LogOut
              size={18}
              strokeWidth={1.75}
              className="text-zinc-400 group-hover:text-red-600 transition-colors shrink-0"
            />
            <div className="flex-1">
              <div className="text-sm font-medium text-zinc-700 group-hover:text-red-700 transition-colors">{t('auto.sign_out')}</div>
              <div className="text-xs text-zinc-400">{t('auto.youll_be_returned_to_the_login_page')}</div>
            </div>
          </button>

          {/* Footer */}
          <div className="text-center text-xs text-zinc-400 pt-2 pb-4">{t('auto.made_with_by_eryducom')}</div>

          </div>
        </div>
              

      {showDeleteModal && (
        <DeleteAccountModal
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            setShowDeleteModal(false);
            logout();
            navigate('/');
          }}
        />
      )}
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Sub-components
// ═══════════════════════════════════════════════════════

function DeleteAccountModal({ onClose, onDeleted }) {
  const { t } = useLocale();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (confirm !== 'DELETE') return toast.error(t('auto.type_delete_to_confirm') || 'Type DELETE to confirm');
    if (!password) return toast.error(t('auto.password_required') || 'Password is required');
    setBusy(true);
    try {
      const res = await api.post('/users/me/delete', { password, confirm });
      const when = res.data.scheduled_at
        ? new Date(res.data.scheduled_at).toLocaleDateString()
        : '30 days';
      toast.success(`${t('auto.account_will_be_deleted_on') || 'Account will be deleted on'} ${when}`);
      onDeleted?.();
    } catch (err) {
      toast.error(err.response?.data?.error || t('auto.delete_failed') || 'Failed to delete');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-zinc-200 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <AlertTriangle size={18} />
          </span>
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-zinc-900">
              {t('auto.delete_account') || 'Delete account'}
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {t('auto.delete_account_grace') || '30-day grace period. Log in within 30 days to cancel.'}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-100">
            <X size={16} className="text-zinc-500" />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider block mb-1">
              {t('auto.your_password') || 'Your password'}
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoFocus
              className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider block mb-1">
              {t('auto.type_delete') || 'Type DELETE to confirm'}
            </label>
            <input
              type="text"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="DELETE"
              className="w-full h-10 px-3 border border-zinc-200 rounded-lg text-sm font-mono tracking-widest"
            />
          </div>

          <div className="rounded-lg bg-warning/10 border border-warning/40 p-3 text-xs text-ink">
            <strong>{t('auto.what_happens') || 'What happens:'}</strong>
            <ul className="mt-1 list-disc list-inside space-y-0.5">
              <li>{t('auto.grace_bullet') || 'Your account is deactivated immediately.'}</li>
              <li>{t('auto.grace_bullet_2') || 'Log in within 30 days to cancel.'}</li>
              <li>{t('auto.grace_bullet_3') || 'After 30 days, everything is permanently deleted.'}</li>
            </ul>
          </div>
        </form>

        <div className="p-4 border-t border-zinc-200 flex justify-end gap-2 bg-zinc-50/60 rounded-b-2xl">
          <button onClick={onClose} className="px-4 h-10 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-sm">
            {t('common.cancel') || 'Cancel'}
          </button>
          <button
            onClick={submit}
            disabled={busy || confirm !== 'DELETE'}
            className="inline-flex items-center gap-1.5 px-5 h-10 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-40"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {busy ? (t('auto.deleting') || 'Deleting…') : (t('auto.delete_my_account') || 'Delete my account')}
          </button>
        </div>
      </div>
    </div>
  );
}

// Desktop-only index of the sections; highlights the one in view and scrolls to the clicked one.
function SettingsIndex({ items }) {
  const [active, setActive] = useState(items[0]?.[0]);
  useEffect(() => {
    const els = items.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-10% 0px -70% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const go = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setActive(id);
  };
  return (
    <nav aria-label="Settings" className="sticky top-6 hidden h-fit lg:block">
      <ul className="space-y-0.5">
        {items.map(([id, label]) => (
          <li key={id}>
            <button
              onClick={() => go(id)}
              aria-current={active === id ? 'true' : undefined}
              className={`w-full rounded-lg px-3 py-2 text-start text-sm font-semibold transition ${
                active === id ? 'bg-emerald-50 text-emerald-700' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800'
              } ${id === 'danger' ? 'mt-3 border-t border-zinc-200 pt-3' : ''}`}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Section({ id, title, children }) {
  return (
    <div id={id} className="scroll-mt-6">
      <div className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400 mb-2 px-1">
        {title}
      </div>
      <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function Row({ icon, label, sub, right }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900">{label}</div>
        {sub && <div className="text-xs text-zinc-500 mt-0.5 truncate">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

function ActionRow({ icon, label, sub, onClick, external }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-4 hover:bg-zinc-50 transition text-start group"
    >
      <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0 group-hover:bg-white transition">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900">{label}</div>
        {sub && <div className="text-xs text-zinc-500 mt-0.5 truncate">{sub}</div>}
      </div>
      {external ? (
        <ExternalLink
          size={14}
          className="text-zinc-300 group-hover:text-zinc-500 shrink-0 transition"
        />
      ) : (
        <ChevronRight
          size={16}
          className="text-zinc-300 group-hover:text-zinc-500 group-hover:translate-x-0.5 transition-all shrink-0"
        />
      )}
    </button>
  );
}

function ToggleRow({ icon, label, sub, value, onToggle }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900">{label}</div>
        {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
      </div>
      <button
        onClick={onToggle}
        aria-checked={value}
        role="switch"
        dir="ltr"
        className={`w-11 h-6 rounded-full transition-colors shrink-0 relative ${
          value ? 'bg-emerald-600' : 'bg-zinc-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
            value ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function SelectRow({ icon, label, sub, value, onChange }) {
  const { t } = useLocale();
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900">{label}</div>
        {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
      </div>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-sm font-medium text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 h-9 focus:border-emerald-600 focus:outline-none"
      >
        <option value="everyone">{t('settings.everyone')}</option>
        <option value="friends">{t('auto.friends')}</option>
        <option value="nobody">{t('settings.nobody')}</option>
      </select>
    </div>
  );
}

function dateShort() {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const d = new Date();
  return `${days[d.getDay()]} · ${d.getDate()} ${months[d.getMonth()]}`;
}
