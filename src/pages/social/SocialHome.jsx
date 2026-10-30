import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { Link } from 'react-router-dom';
import {
  Users, Activity, MessageCircle, UserPlus, ChevronRight,
} from 'lucide-react';
import api from '../../api/client';

export default function SocialHome() {
  const { t } = useLocale();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({ title: t('auto.social'), icon: '👥' });

  useEffect(() => {
    api.get('/social/stats')
      .then(r => setStats(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const s = stats || { friends: 0, incomingRequests: 0, outgoingRequests: 0 };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 space-y-6">

          {/* Stats strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard
              icon={<Users size={16} className="text-emerald-600" />}
              label={t('dashboard.friends')}
              value={loading ? '—' : s.friends}
            />
            <StatCard
              icon={<UserPlus size={16} className="text-amber-600" />}
              label={t('social.requests')}
              value={loading ? '—' : s.incomingRequests}
              badge={s.incomingRequests > 0}
            />
            <StatCard
              icon={<MessageCircle size={16} className="text-sky-600" />}
              label={t('social.sent')}
              value={loading ? '—' : s.outgoingRequests}
            />
            <StatCard
              icon={<Activity size={16} className="text-violet-600" />}
              label={t('social.feed')}
              value="Live"
            />
          </div>

          {/* Main navigation cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <NavCard
              to="/social/friends"
              icon={<Users size={22} className="text-emerald-600" />}
              iconBg="bg-emerald-50"
              title={t('auto.friends')}
              subtitle={
                s.friends > 0
                  ? `${s.friends} ${s.friends === 1 ? 'friend' : 'friends'}`
                  : t('social.addAndManage')
              }
            />
            <NavCard
              to="/social/feed"
              icon={<Activity size={22} className="text-violet-600" />}
              iconBg="bg-violet-50"
              title={t('auto.activity_feed')}
              subtitle={t('auto.see_what_friends_are_up_to')}
            />
            <NavCard
              to="/chat"
              icon={<MessageCircle size={22} className="text-sky-600" />}
              iconBg="bg-sky-50"
              title={t('auto.messages')}
              subtitle={t('auto.chat_with_your_friends')}
            />
            <NavCard
              to="/social/friends"
              icon={<UserPlus size={22} className="text-amber-600" />}
              iconBg="bg-amber-50"
              title={t('auto.find_friends')}
              subtitle={t('auto.search_by_username')}
            />
          </div>

          {/* Pending requests banner */}
          {s.incomingRequests > 0 && (
            <Link
              to="/social/friends"
              className="flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-xl p-5 hover:bg-amber-100 transition"
            >
              <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center shrink-0">
                <UserPlus size={20} className="text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-amber-900">
                  {s.incomingRequests}{uiText(" pending friend ")}{s.incomingRequests === 1 ? uiText("request") : uiText("requests")}
                </div>
                <div className="text-xs text-amber-700 mt-0.5">{t('auto.tap_to_review_and_accept')}</div>
              </div>
              <ChevronRight size={20} className="text-amber-600 shrink-0" />
            </Link>
          )}

        </div>
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, badge }) {
  return (
    <div className="bg-surface rounded-xl border border-line p-4 relative">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[11px] font-medium tracking-wide uppercase text-mute">
          {label}
        </span>
      </div>
      <div className="text-xl font-semibold tracking-tight text-ink mt-2 tabular-nums">
        {value}
      </div>
      {badge && (
        <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-emerald-500" />
      )}
    </div>
  );
}

function NavCard({ to, icon, iconBg, title, subtitle }) {
  return (
    <Link
      to={to}
      className="group bg-surface rounded-xl border border-line p-5 hover:border-line hover:shadow-sm transition-all flex items-center gap-4"
    >
      <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold tracking-tight text-ink">
          {title}
        </div>
        <div className="text-xs text-slate truncate mt-0.5">{subtitle}</div>
      </div>
      <ChevronRight
        size={18}
        className="text-mute group-hover:text-slate group-hover:translate-x-0.5 transition-all shrink-0"
      />
    </Link>
  );
}

function dateShort() {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const d = new Date();
  return `${days[d.getDay()]} · ${d.getDate()} ${months[d.getMonth()]}`;
}
