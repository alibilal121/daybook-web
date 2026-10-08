import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {Bell, BellOff, BellRing, Globe, Sun, Moon, Monitor,
  Volume2, VolumeX, Target, User, Lock, LogOut,
  ChevronRight, Mail, Info,
  Check, Sparkles,
  Trash2, AlertTriangle, X, Loader2,
  ShieldCheck, Smartphone, MessageCircle, Search, Eye, BarChart2, Circle, Clock } from 'lucide-react';
import WeeklyGoal from '../../components/WeeklyGoal';
import api from '../../api/client';
import SchoolLevelSetting from './SchoolLevelSetting';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useTheme } from '../../contexts/ThemeContext';
import { usePush } from '../../lib/push/PushProvider';
import { languageLabel } from '../../i18n/languages';
import './Settings.css';

export default function Settings() {
  const navigate = useNavigate();
  const { t } = useLocale();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const { lang, setLang, learningLang } = useLocale();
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
    <div className="settings-page h-full flex flex-col">
      <main className="flex-1 overflow-y-auto">
        <div className="settings-layout">
          <header className="settings-heading">
            <h1>{t('nav.coherent.settings')}</h1>
            <p>{t('settings.desktop.subtitle')}</p>
          </header>
<div className="settings-shell">
<SettingsNav />
<div className="settings-list">
<Section id="account" title={t('settings.rows.account')}>
            <Row
              icon={<User size={18} className="text-zinc-400" />}
              label={t('settings.username')}
              right={<span className="settings-value" dir="auto">{user?.username || '—'}</span>}
            />
            <Row
              icon={<Mail size={18} className="text-zinc-400" />}
              label={t('settings.email')}
              right={<span className="settings-value" dir="auto">{user?.email || '—'}</span>}
            />
            <ActionRow
              icon={<Lock size={18} className="text-zinc-400" />}
              label={t('settings.changePassword')}
              sub={t('settings.changePasswordSub')}
              onClick={() => nav('/settings/password')}
            />
            <ActionRow
              icon={<ShieldCheck size={18} className="text-zinc-400" />}
              label={t('profile.twoFactor', { defaultValue: 'Two-factor authentication' })}
              sub={t('profile.twoFactorSub', { defaultValue: 'Extra security for your account' })}
              onClick={() => nav('/profile/security')}
            />
            <ActionRow
              icon={<Smartphone size={18} className="text-zinc-400" />}
              label={t('common.phone')}
              sub={t('auth.verifyPhoneSubtitle')}
              onClick={() => nav('/profile/phone')}
            />
          </Section>
<Section id="study" title={t('settings.rows.study')}><SchoolLevelSetting /></Section>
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

<Row icon={<Target size={18} />} label={t('auto.daily_goal')} sub={t('auto.lessons_to_complete_each_day')}
  right={<div className="settings-goal-controls">
    <div className="settings-segments settings-number-segments" role="group" aria-label={t('auto.daily_goal')}>
      {[1, 2, 3, 5, 10].map(n => <button type="button" key={n} aria-pressed={dailyGoalInput === n} onClick={() => setDailyGoalInput(n)}>{n}</button>)}
    </div>
    {dailyGoalInput !== settings.dailyGoal && <button type="button" onClick={saveDailyGoal} disabled={saving} className="settings-primary">
      {saving ? t('settings.saving') : t('settings.saveGoal')}
    </button>}
  </div>} />
<WeeklyGoal editable layout="settings" />
</Section>
<Section id="language" title={t('settings.rows.language')}>
            <Row
              icon={<Globe size={18} className="text-zinc-400" />}
              label={t('settings.interfaceLanguage')}
              right={
                <select
                  aria-label={t('settings.interfaceLanguage')}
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
<Section id="appearance" title={t('settings.rows.appearance')}>
  <Row icon={<Monitor size={18} />} label={t('auto.theme')} sub={t('settings.rows.themeHelp')}
    right={<div className="settings-segments" role="group" aria-label={t('auto.theme')}>
      {[
        { id: 'light', Icon: Sun, label: t('settings.themeLight') },
        { id: 'dark', Icon: Moon, label: t('settings.themeDark') },
        { id: 'system', Icon: Monitor, label: t('settings.themeSystem') },
      ].map(({ id, Icon, label }) => <button key={id} type="button" aria-pressed={themeMode === id} onClick={() => setThemeMode(id)}>
        <Icon size={16} /><span>{label}</span>
      </button>)}
    </div>} />
  <Row icon={<Clock size={18} />} label={t('settings.desktop.timeFormat')} sub={t('settings.desktop.timeFormatHelp')}
    right={<select aria-label={t('settings.desktop.timeFormat')} value={timeFormat} onChange={e => setTimeFormat(e.target.value)}>
      <option value="24h">{t('settings.desktop.hours24')}</option>
      <option value="12h">{t('settings.desktop.hours12')}</option>
    </select>} />
</Section>
<Section id="notifications" title={t('settings.rows.notifications')}>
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
                    <Check size={11} strokeWidth={3} />{t('settings.rows.enabled')}</span>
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
              label={t('settings.desktop.onlineStatus')}
              sub={t('settings.desktop.onlineStatusHelp')}
              value={privacy.showOnlineStatus}
              onToggle={() => {
                const next = !privacy.showOnlineStatus;
                setPrivacy({ ...privacy, showOnlineStatus: next });
                savePrivacy('privacy_show_online_status', next);
              }}
            />
          </Section>
<Section id="about" title={t('settings.rows.about')}>
            <Row
              icon={<Info size={18} className="text-zinc-400" />}
              label={t('settings.version')}
              right={<span className="settings-value" dir="ltr">Daybook Web v1.0</span>}
            />
          </Section>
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
<Row icon={<Trash2 size={18} />} label={t('auto.delete_account')} sub={t('auto.delete_account_help')}
  right={<button type="button" onClick={() => setShowDeleteModal(true)} className="settings-secondary settings-danger-action">{t('auto.delete_account')}</button>} />
              )}
            </div>
          </Section>
<div className="settings-section"><div className="settings-card"><Row icon={<LogOut size={18} />} label={t('auto.sign_out')} sub={t('auto.youll_be_returned_to_the_login_page')}
  right={<button type="button" className="settings-secondary" onClick={handleLogout}>{t('auto.sign_out')}</button>} /></div></div>
</div></div></div>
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

/** Jump list built from the sections on the page: a sticky side list on desktop, scrolling chips on phones. */
function SettingsNav() {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState('');
  useEffect(() => {
    const secs = Array.from(document.querySelectorAll('.settings-section[id]'));
    setItems(secs.map((el) => ({ id: el.id, title: el.querySelector('h2')?.textContent || el.id })));
    if (!secs.length || typeof IntersectionObserver === 'undefined') return undefined;
    const root = document.querySelector('.settings-page main');
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActive(vis.target.id);
    }, { root, rootMargin: '-10% 0px -70% 0px' });
    secs.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const go = (id) => (e) => {
    e.preventDefault();
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (items.length < 2) return null;
  return (
    <nav className="settings-nav" aria-label="Settings sections">
      {items.map((it) => (
        <a key={it.id} href={`#${it.id}`} onClick={go(it.id)} aria-current={active === it.id ? 'true' : undefined}>{it.title}</a>
      ))}
    </nav>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="settings-section scroll-mt-6" aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'} className="settings-section-title">
        {title}
      </h2>
      <div className="settings-card">
        {children}
      </div>
    </section>
  );
}

function Row({ icon, label, sub, right }) {
  return (
    <div className="settings-row">
      <div className="settings-row-label"><span className="settings-icon" aria-hidden="true">{icon}</span><span>{label}</span></div>
      <div className="settings-description">{sub}</div>
      <div className="settings-row-control">{right}</div>
    </div>
  );
}

function ActionRow({ icon, label, sub, onClick }) {
  const { t } = useLocale();
  return <Row icon={icon} label={label} sub={sub} right={
    <button type="button" onClick={onClick} className="settings-secondary" aria-label={label}>
      {t('settings.rows.change')}<ChevronRight size={15} className="settings-chevron" aria-hidden="true" />
    </button>
  } />;
}

function ToggleRow({ icon, label, sub, value, onToggle }) {
  return <Row icon={icon} label={label} sub={sub} right={
    <button type="button" onClick={onToggle} aria-checked={value} role="switch" aria-label={label} dir="ltr"
      className={'settings-switch ' + (value ? 'is-on' : '')}><span /></button>
  } />;
}

function SelectRow({ icon, label, sub, value, onChange }) {
  const { t } = useLocale();
  return <Row icon={icon} label={label} sub={sub} right={
    <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
      <option value="everyone">{t('settings.everyone')}</option>
      <option value="friends">{t('auto.friends')}</option>
      <option value="nobody">{t('settings.nobody')}</option>
    </select>
  } />;
}
