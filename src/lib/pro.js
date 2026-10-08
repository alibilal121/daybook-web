import { useEffect, useState } from 'react';
import api from '../api/client';

/** Short bilingual copy for the Pro screens; falls back to English. */
export const PRO_TEXT = {
  en: {
    title: 'Erydu Pro', subtitle: 'Learn without daily limits.',
    free: 'Free plan', pro: 'You are Pro', proUntil: 'Pro until {date}', cancelsAt: 'Ends on {date} (will not renew)',
    pastDue: 'Your last payment failed. Update your card to keep Pro.', manage: 'Manage billing',
    subscribe: 'Go Pro', month: 'month', year: 'year', per: '/', loading: 'Loading…', none: 'Pro is not open yet. Please check back soon.',
    failed: 'Could not start checkout. Please try again.', usedToday: '{used} of {limit} free lesson(s) used today',
    limitTitle: 'Your free lesson for today is done',
    limitBody: 'Come back after {time} for your next free lesson, or go Pro and keep learning now.',
    back: 'Back', goPro: 'Go Pro', paidThanks: 'Thank you! Your Pro access will appear in a moment.',
  },
  ar: {
    title: 'إيريدو برو', subtitle: 'تعلّم بلا حدود يومية.',
    free: 'الخطة المجانية', pro: 'أنت مشترك في برو', proUntil: 'برو حتى {date}', cancelsAt: 'ينتهي في {date} (لن يتجدد)',
    pastDue: 'فشلت آخر عملية دفع. حدّث بطاقتك للاحتفاظ ببرو.', manage: 'إدارة الفوترة',
    subscribe: 'اشترك في برو', month: 'شهر', year: 'سنة', per: '/', loading: 'جارٍ التحميل…', none: 'برو غير متاح بعد. عد قريبًا.',
    failed: 'تعذّر بدء الدفع. حاول مرة أخرى.', usedToday: 'استخدمت {used} من {limit} درس مجاني اليوم',
    limitTitle: 'انتهى درسك المجاني لليوم',
    limitBody: 'عد بعد {time} لدرسك المجاني التالي، أو اشترك في برو وواصل التعلّم الآن.',
    back: 'رجوع', goPro: 'اشترك في برو', paidThanks: 'شكرًا لك! سيظهر اشتراكك في برو بعد لحظات.',
  },
};

export function proText(lang) {
  return PRO_TEXT[lang === 'ar' ? 'ar' : 'en'];
}

export function fill(str, vars = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v)), str);
}

/** Pro status + today's free-lesson counter for the signed-in learner. */
export function useProStatus() {
  const [state, setState] = useState({ loading: true, data: null });
  useEffect(() => {
    let active = true;
    api.get('/subscriptions/me')
      .then(({ data }) => { if (active) setState({ loading: false, data }); })
      .catch(() => { if (active) setState({ loading: false, data: null }); });
    return () => { active = false; };
  }, []);
  return state;
}
