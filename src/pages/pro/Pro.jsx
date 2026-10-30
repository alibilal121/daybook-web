import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Check, CheckCircle2, Clock3, CreditCard, Crown, MessageCircle, RefreshCw, ShieldCheck, Sparkles, Users } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { proText, fill } from '../../lib/pro';
import ManualPay from '../../components/pro/ManualPay';
import './pro.css';
import ProPlanComparison from '../../components/pro/ProPlanComparison';

const EXTRA = {
  en: {
    upgrade: 'Upgrade', members: 'Pro members', manageTab: 'Manage', unlock: 'Unlock your potential',
    activePlan: 'Active plan', current: 'Current', currentPlan: 'Your current plan',
    quickActions: 'Quick actions', showMe: 'Show me among Pro members',
    showHint: 'Only your name and photo will appear. You can turn this off anytime.',
    requestRefund: 'Request a refund', refundReason: 'Reason for refund', refundHint: 'Tell us briefly why you are requesting a refund',
    refundInfo: 'Tell us your reason. We will review your request and reply; approved refunds go back through the original payment method.',
    refundSubmit: 'Send refund request', refundSent: 'Your request was sent.',
    refundPending: 'Your refund request is being reviewed.', refundApproved: 'Refund approved', refundRejected: 'Refund not approved',
    noMembers: 'No members have chosen to appear yet.', membersUnavailable: 'Members could not be loaded right now.',
    refundUnavailable: 'Refund details could not be loaded. Please retry.', visibilityError: 'Could not update visibility. Please retry.',
    loadError: 'Could not load your subscription. Please retry.', retry: 'Try again',
    account: 'Your account', currentStatus: 'Membership status', noActive: 'Choose a plan to unlock Pro benefits.',
    buyDisabled: 'Already a Pro member', switchPlan: 'Plan details', refundEmpty: 'Please enter a reason for the request.',
  },
  ar: {
    upgrade: 'الترقية', members: 'أعضاء برو', manageTab: 'إدارة', unlock: 'اكشف إمكاناتك',
    activePlan: 'الخطة الحالية', current: 'الحالية', currentPlan: 'خطتك الحالية',
    quickActions: 'إجراءات سريعة', showMe: 'أظهرني بين أعضاء برو',
    showHint: 'يظهر اسمك وصورتك فقط، ويمكنك إيقاف ذلك في أي وقت.',
    requestRefund: 'طلب استرداد', refundReason: 'سبب الاسترداد', refundHint: 'اشرح لنا باختصار سبب طلب الاسترداد',
    refundInfo: 'أخبرنا بالسبب وسنراجع طلبك ونرد عليك. عند الموافقة نعيد المبلغ عبر طريقة الدفع الأصلية.',
    refundSubmit: 'إرسال طلب الاسترداد', refundSent: 'تم إرسال طلبك.',
    refundPending: 'طلب الاسترداد قيد المراجعة.', refundApproved: 'تمت الموافقة على الاسترداد', refundRejected: 'لم تتم الموافقة على الاسترداد',
    noMembers: 'لا يوجد أعضاء اختاروا الظهور بعد.', membersUnavailable: 'تعذّر تحميل الأعضاء الآن.',
    refundUnavailable: 'تعذّر تحميل تفاصيل الاسترداد. حاول مرة أخرى.', visibilityError: 'تعذّر تحديث إعداد الظهور. حاول مرة أخرى.',
    loadError: 'تعذّر تحميل اشتراكك. حاول مرة أخرى.', retry: 'إعادة المحاولة',
    account: 'حسابك', currentStatus: 'حالة الاشتراك', noActive: 'اختر خطة للحصول على مزايا برو.',
    buyDisabled: 'أنت مشترك في برو بالفعل', switchPlan: 'تفاصيل الخطة', refundEmpty: 'يرجى كتابة سبب طلب الاسترداد.',
  },
};

function memberImage(member) {
  const value = member.avatar_url || member.avatar || member.photo_url;
  if (typeof value !== 'string' || !value.trim()) return null;
  if (/^https:\/\//i.test(value)) return value;
  if (value.startsWith('/')) {
    try { return new URL(value, api.defaults.baseURL).href; } catch { return null; }
  }
  return null;
}

function planLabel(p, lang) {
  return (lang === 'ar' && p.name_ar) || p.name_en || p.code || '';
}
function planDescription(p, lang) {
  return (lang === 'ar' && p.description_ar) || p.description_en || '';
}
function asDate(value, lang) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(lang === 'ar' ? 'ar-IQ' : 'en-US', { dateStyle: 'medium' });
}

export default function Pro() {
  const { lang } = useLocale();
  const tx = proText(lang);
  const ui = EXTRA[lang === 'ar' ? 'ar' : 'en'];
  const [me, setMe] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('upgrade');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);
  const [membersError, setMembersError] = useState(false);
  const [showPublic, setShowPublic] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [refund, setRefund] = useState(null);
  const [refundError, setRefundError] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const tabButtons = useRef({});

  async function loadSubscription() {
    setLoading(true);
    setLoadError('');
    try {
      const [status, options] = await Promise.all([
        api.get('/subscriptions/me'),
        api.get('/subscriptions/plans'),
      ]);
      const account = status.data || {};
      setMe(account);
      setPlans(Array.isArray(options.data?.plans) ? options.data.plans : []);
      setActiveTab(account.is_pro ? 'manage' : 'upgrade');
    } catch {
      setLoadError(ui.loadError);
    } finally {
      setLoading(false);
    }
  }

  async function loadMembers() {
    try {
      const [list, setting] = await Promise.all([
        api.get('/subscriptions/members'), api.get('/subscriptions/me/public'),
      ]);
      setMembers(Array.isArray(list.data?.members) ? list.data.members : []);
      setShowPublic(setting.data?.show_public === true);
      setMembersError(false);
    } catch {
      setMembersError(true);
    }
  }

  async function loadRefund() {
    try {
      const response = await api.get('/subscriptions/refund');
      setRefund(response.data?.request || null);
      setRefundError(false);
    } catch {
      setRefundError(true);
    }
  }

  useEffect(() => {
    // The page is mounted under the authenticated application shell.
    loadSubscription();
    loadMembers();
    loadRefund();
  }, []);

  const isPro = me?.is_pro === true;
  // The API may grant Pro without returning a catalog plan_code (manual/legacy
  // memberships). Show membership state once in the plan area, never as a
  // second status card. Only call a catalog plan "current" on a code match.
  const hasMatchedPlan = isPro && plans.some((plan) => plan.code === me?.plan_code);
  const tabs = [{ id: 'upgrade', text: ui.upgrade }, { id: 'members', text: ui.members }, ...(isPro ? [{ id: 'manage', text: ui.manageTab }] : [])];
  const currentTab = tabs.some((t) => t.id === activeTab) ? activeTab : 'upgrade';
  const daily = me?.daily;
  const showMeter = !isPro && daily && daily.unlimited === false && Number(daily.limit) > 0;
  const progress = showMeter ? Math.min(100, Math.max(0, (Number(daily.used) || 0) * 100 / Number(daily.limit))) : 0;
  const date = asDate(me?.current_period_end, lang);
  const paid = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('pro');

  const checkout = async (path, body, key) => {
    setBusy(key); setError('');
    try {
      const { data } = await api.post(path, body);
      if (!data?.url || !/^https:\/\//i.test(data.url)) throw new Error('Invalid checkout URL');
      window.location.assign(data.url);
    } catch (e) {
      setError(e.response?.data?.error || tx.failed);
      setBusy('');
    }
  };

  const togglePublic = async () => {
    if (visibilityBusy) return;
    const next = !showPublic;
    setVisibilityBusy(true); setError(''); setShowPublic(next);
    try {
      await api.put('/subscriptions/me/public', { show_public: next });
      await loadMembers();
    } catch {
      setShowPublic(!next);
      setError(ui.visibilityError);
    } finally {
      setVisibilityBusy(false);
    }
  };

  const submitRefund = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!refundReason.trim()) { setError(ui.refundEmpty); return; }
    setBusy('refund'); setError('');
    try {
      await api.post('/subscriptions/refund', { reason: refundReason.trim() });
      setRefundReason('');
      await loadRefund();
    } catch (e) {
      setError(e.response?.status === 409 ? ui.refundPending : (e.response?.data?.error || tx.failed));
    } finally {
      setBusy('');
    }
  };

  const onTabKeys = (event, index) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + (lang === 'ar' ? -1 : 1) + tabs.length) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index + (lang === 'ar' ? 1 : -1) + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(tabs[next].id);
    tabButtons.current[tabs[next].id]?.focus();
  };

  return (
    <div className="pro-scope w-full max-w-none px-4 py-5 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
      <header className="pro-hero mb-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="pro-badge-ico"><Crown size={25} aria-hidden="true" /></div>
          <div className="min-w-0">
            <h1 className="text-2xl font-black sm:text-3xl">{tx.title}</h1>
            <p className="mt-1 text-sm text-white/80 sm:text-base">{tx.subtitle}</p>
          </div>
        </div>
        <div className="pro-tabs mt-5" role="tablist" aria-label={tx.title}>
          {tabs.map((tab, index) => (
            <button key={tab.id} ref={(el) => { tabButtons.current[tab.id] = el; }} type="button" role="tab"
              id={`pro-tab-${tab.id}`} aria-controls={`pro-panel-${tab.id}`}
              aria-selected={currentTab === tab.id} tabIndex={currentTab === tab.id ? 0 : -1}
              onClick={() => { setActiveTab(tab.id); setError(''); }}
              onKeyDown={(event) => onTabKeys(event, index)} className="pro-tab">
              {tab.text}
            </button>
          ))}
        </div>
      </header>

      {paid && <div className="pro-notice mb-5" role="status">{tx.paidThanks}</div>}
      {loading ? <div className="pro-card flex items-center justify-center gap-3" role="status">
        <span className="pro-spin" aria-hidden="true" /> {tx.loading}
      </div> : loadError ? <div className="pro-card text-center" role="alert">
        <p className="pro-error mb-4">{loadError}</p>
        <button className="pro-btn-ghost" type="button" onClick={loadSubscription}><RefreshCw size={18} />{ui.retry}</button>
      </div> : (
        <section key={currentTab} id={`pro-panel-${currentTab}`} role="tabpanel" aria-labelledby={`pro-tab-${currentTab}`}
          tabIndex={0} className="pro-fade space-y-5">
          {currentTab === 'upgrade' && (
            <>
              <ProPlanComparison isPro={isPro} daily={daily} />
              {plans.length === 0 ? (
                <div className="pro-card space-y-2" role="status">
                  <p className="font-semibold">{isPro ? tx.pro : tx.none}</p>
                  {isPro && ((lang === 'ar' && me?.plan_name_ar) || me?.plan_name_en) &&
                    <p className="text-sm text-slate">{(lang === 'ar' && me?.plan_name_ar) || me?.plan_name_en}</p>}
                  {isPro && date && <p className="text-sm text-slate">{fill(me.cancel_at_period_end ? tx.cancelsAt : tx.proUntil, { date })}</p>}
                  {isPro && me?.past_due && <p className="pro-error" role="alert">{tx.pastDue}</p>}
                </div>
              ) : (
                <div className={plans.length === 1 ? "grid w-full min-w-0 gap-5" : "grid w-full min-w-0 gap-5 sm:grid-cols-2"}>
                  {plans.map((plan, index) => {
                    const current = isPro && plan.code === me.plan_code;
                    // If the server reports Pro but does not match a visible
                    // catalog code, show the entitlement on the first card.
                    const statusHere = isPro && (current || (!hasMatchedPlan && index === 0));
                    const gold = plan.billing_interval === 'year' || (plans.length === 1 && index === 0);
                    const price = Number(plan.price);
                    return <article key={plan.code || index} className="pro-card flex min-w-0 flex-col" data-tone={gold ? 'gold' : 'pine'}
                      data-featured={gold} data-current={current}>
                      <div className="mb-4 flex flex-wrap items-center gap-2">
                        <span className="pro-chip min-w-0 truncate">{planLabel(plan, lang)}</span>
                        {statusHere && <span className="pro-tag"><CheckCircle2 size={14} aria-hidden="true" />{current ? ui.current : tx.pro}</span>}
                      </div>
                      <div className={plans.length === 1 ? "grid min-w-0 gap-5 lg:grid-cols-2 lg:items-center lg:gap-10" : "flex min-w-0 flex-1 flex-col"}>
                        <div className="min-w-0">
                          <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
                            <strong className="text-3xl font-semibold tracking-tight">
                              <bdi>{Number.isFinite(price) ? price.toLocaleString(lang === 'ar' ? 'ar-IQ' : 'en-US', { maximumFractionDigits: 2 }) : plan.price}</bdi>
                            </strong>
                            <bdi className="text-sm font-bold text-slate">{plan.currency}</bdi>
                            <span className="text-sm font-semibold text-slate">{tx.per} {plan.billing_interval === 'year' ? tx.year : tx.month}</span>
                          </div>
                          {planDescription(plan, lang) && <p className="mb-2 text-sm leading-relaxed text-slate">{planDescription(plan, lang)}</p>}
                          {!isPro && index === 0 && <p className="mt-3 text-xs font-semibold text-slate">{tx.free}</p>}
                          {!isPro && index === 0 && showMeter && <div className="mt-3">
                            <p className="mb-2 text-sm font-semibold text-slate">{fill(tx.usedToday, { used: daily.used, limit: daily.limit })}</p>
                            <div className="pro-meter" role="progressbar"
                              aria-label={fill(tx.usedToday, { used: daily.used, limit: daily.limit })}
                              aria-valuemin={0} aria-valuemax={Number(daily.limit)}
                              aria-valuenow={Math.min(Number(daily.limit), Math.max(0, Number(daily.used) || 0))}>
                              <i style={{ width: `${progress}%` }} />
                            </div>
                          </div>}
                          {statusHere && !current && ((lang === 'ar' && me?.plan_name_ar) || me?.plan_name_en) &&
                            <p className="mt-3 text-sm font-semibold text-slate">
                              {ui.activePlan}: {(lang === 'ar' && me?.plan_name_ar) || me?.plan_name_en}
                            </p>}
                        </div>
                        <div className={plans.length === 1 ? "min-w-0 space-y-3" : "mt-auto min-w-0 space-y-3"}>
                          {statusHere && date && <p className="text-sm font-semibold text-slate">
                            {fill(me.cancel_at_period_end ? tx.cancelsAt : tx.proUntil, { date })}
                          </p>}
                          {statusHere && me?.past_due && <p className="pro-error" role="alert">{tx.pastDue}</p>}
                          {!isPro && plan.stripe_ok !== false && <button type="button" className="pro-btn"
                            onClick={() => checkout('/subscriptions/checkout', { plan_code: plan.code }, plan.code)} disabled={!!busy}>
                            {busy === plan.code ? <span className="pro-spin" aria-hidden="true" /> : <Sparkles size={19} aria-hidden="true" />}
                            {tx.subscribe}
                          </button>}
                          {!isPro && <ManualPay item={{ plan_code: plan.code }} />}
                          {isPro && !statusHere && <div className="pro-status"><CheckCircle2 size={19} />{ui.buyDisabled}</div>}
                        </div>
                      </div>
                    </article>;
                  })}
                </div>
              )}
              {error && <p className="pro-error" role="alert">{error}</p>}
            </>
          )}

          {currentTab === 'members' && (
            <div className="pro-card">
              <h2 className="mb-5 flex items-center gap-2 text-xl font-semibold"><Users size={21} aria-hidden="true" />{ui.members}</h2>
              {membersError ? <div className="space-y-3"><p className="text-slate" role="status">{ui.membersUnavailable}</p>
                <button type="button" className="pro-btn-ghost" onClick={loadMembers}><RefreshCw size={18} />{ui.retry}</button></div>
                : members.length === 0 ? <p className="py-6 text-center text-slate">{ui.noMembers}</p>
                  : <div className="pro-members">
                    {members.map((member, index) => {
                      const name = String(member.name || member.display_name || '');
                      const url = memberImage(member);
                      return <div key={member.id || index} className="flex min-w-0 flex-col items-center gap-2">
                        <div className="pro-avatar">
                          <div className="pro-avatar-face">
                            {name ? name[0].toUpperCase() : '?'}
                            {url && <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                          </div>
                          <span className="pro-avatar-badge"><BadgeCheck size={12} aria-hidden="true" /></span>
                        </div>
                        <p className="w-full truncate text-center text-xs font-bold" title={name}>{name || '?'}</p>
                      </div>;
                    })}
                  </div>}
            </div>
          )}

          {currentTab === 'manage' && isPro && (
            <>
              <div className="pro-card space-y-5">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold">{ui.showMe}</div>
                    <p className="mt-1 text-sm text-slate">{ui.showHint}</p>
                  </div>
                  <button type="button" role="switch" aria-checked={showPublic} aria-label={ui.showMe}
                    className="pro-switch" disabled={visibilityBusy || membersError} onClick={togglePublic} />
                </div>
                {me.source === 'stripe' && <button type="button" className="pro-btn-ghost"
                  disabled={!!busy} onClick={() => checkout('/subscriptions/portal', {}, 'portal')}>
                  {busy === 'portal' ? <span className="pro-spin" aria-hidden="true" /> : <CreditCard size={19} aria-hidden="true" />}
                  {tx.manage}
                </button>}
                <div className="border-t border-line pt-5">
                  <h4 className="mb-2 flex items-center gap-2 font-extrabold"><ShieldCheck size={19} aria-hidden="true" />{ui.requestRefund}</h4>
                  <p className="mb-4 text-sm leading-relaxed text-slate">{ui.refundInfo}</p>
                  {refundError ? <div className="space-y-2"><p className="pro-error">{ui.refundUnavailable}</p>
                    <button type="button" className="pro-btn-ghost" onClick={loadRefund}><RefreshCw size={18} />{ui.retry}</button></div>
                    : refund?.status === 'pending' ? <div className="pro-notice flex items-center gap-2"><Clock3 size={19} />{ui.refundPending}</div>
                      : <>{refund && (refund.status === 'approved' || refund.status === 'rejected') &&
                        <div className="pro-notice mb-4" role="status">{refund.status === 'approved' ? ui.refundApproved : ui.refundRejected}
                          {refund.admin_note && <p className="mt-1 text-sm font-medium">{refund.admin_note}</p>}
                        </div>}
                        <form onSubmit={submitRefund} className="space-y-3">
                          <label htmlFor="pro-refund-reason" className="block text-sm font-extrabold">{ui.refundReason}</label>
                          <textarea id="pro-refund-reason" className="pro-input min-h-28" maxLength={500} rows={4}
                            value={refundReason} onChange={(event) => setRefundReason(event.target.value)} placeholder={ui.refundHint} />
                          <button type="submit" className="pro-btn-danger" disabled={!!busy || !refundReason.trim()}>
                            {busy === 'refund' ? <span className="pro-spin" aria-hidden="true" /> : <MessageCircle size={19} aria-hidden="true" />}
                            {ui.refundSubmit}
                          </button>
                        </form></>}
                </div>
              </div>
              {error && <p className="pro-error" role="alert">{error}</p>}
            </>
          )}
        </section>
      )}
    </div>
  );
}
