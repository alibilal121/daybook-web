/* Erydu add-ons: Support button, daily-lesson-limit message and the /pro.html page.
 * Self-contained so it works on top of any build of the web app. Remove the one <script> line in index.html to switch it off. */
(function () {
  'use strict';
  var API = 'https://realtime.erydu.com/api';
  var lang = 'ar';
  try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) {}
  var AR = lang === 'ar';

  var T = {
    en: {
      supportTitle: 'Need help?', supportSub: 'Talk to the Erydu team.', chat: 'Chat with support', wa: 'WhatsApp', email: 'Email us',
      hours: 'Hours', pro: 'Erydu Pro', used: '{u} of {l} free lesson(s) used today', failed: 'Something went wrong. Please try again.',
      limitTitle: 'Your free lesson for today is done', limitBody: 'Come back after {t} for your next free lesson, or go Pro and keep learning now.',
      goPro: 'Go Pro', back: 'Back', close: 'Close',
      proTitle: 'Erydu Pro', proSub: 'Learn without daily limits.', free: 'Free plan', isPro: 'You are Pro', proUntil: 'Pro until {d}',
      endsOn: 'Ends on {d} (will not renew)', pastDue: 'Your last payment failed. Update your card to keep Pro.', manage: 'Manage billing',
      month: 'month', year: 'year', none: 'Pro is not open yet. Please check back soon.', login: 'Please log in first.', loginBtn: 'Log in',
      payTitle: 'Pay with an Iraqi wallet, bank or WhatsApp', pick: 'Choose how to pay', noMethods: 'No other payment methods are open yet.',
      amount: 'Amount to send', sendTo: 'Send to', holder: 'Account name', ref: 'Transfer number or sender name', send: 'I have paid, send for review',
      sent: 'Thank you! We will check your payment and activate it soon.', waOrder: 'Open WhatsApp with my order', talk: 'Talk to us on WhatsApp',
      code: 'Your payment code', other: 'Choose another method', copy: 'Copy', thanks: 'Thank you! Your Pro access will appear in a moment.'
    },
    ar: {
      supportTitle: 'تحتاج مساعدة؟', supportSub: 'تحدث مع فريق إيريدو.', chat: 'الدردشة مع الدعم', wa: 'واتساب', email: 'راسلنا بالبريد',
      hours: 'أوقات العمل', pro: 'إيريدو برو', used: 'استخدمت {u} من {l} درس مجاني اليوم', failed: 'حدث خطأ. حاول مرة أخرى.',
      limitTitle: 'انتهى درسك المجاني لليوم', limitBody: 'عد بعد {t} لدرسك المجاني التالي، أو اشترك في برو وواصل التعلّم الآن.',
      goPro: 'اشترك في برو', back: 'رجوع', close: 'إغلاق',
      proTitle: 'إيريدو برو', proSub: 'تعلّم بلا حدود يومية.', free: 'الخطة المجانية', isPro: 'أنت مشترك في برو', proUntil: 'برو حتى {d}',
      endsOn: 'ينتهي في {d} (لن يتجدد)', pastDue: 'فشلت آخر عملية دفع. حدّث بطاقتك للاحتفاظ ببرو.', manage: 'إدارة الفوترة',
      month: 'شهر', year: 'سنة', none: 'برو غير متاح بعد. عد قريبًا.', login: 'سجّل الدخول أولًا.', loginBtn: 'تسجيل الدخول',
      payTitle: 'ادفع عبر محفظة عراقية أو بنك أو واتساب', pick: 'اختر طريقة الدفع', noMethods: 'لا توجد طرق دفع أخرى متاحة حاليًا.',
      amount: 'المبلغ المطلوب إرساله', sendTo: 'أرسل إلى', holder: 'اسم صاحب الحساب', ref: 'رقم الحوالة أو اسم المرسل', send: 'دفعت، أرسل للمراجعة',
      sent: 'شكرًا لك! سنراجع الدفع ونفعّل طلبك قريبًا.', waOrder: 'افتح واتساب مع تفاصيل طلبي', talk: 'تحدث معنا على واتساب',
      code: 'رمز الدفع الخاص بك', other: 'اختر طريقة أخرى', copy: 'نسخ', thanks: 'شكرًا لك! سيظهر اشتراكك في برو بعد لحظات.'
    }
  };
  var t = T[lang];
  function fill(s, v) { Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(String(v[k])); }); return s; }

  function token() { try { return localStorage.getItem('token'); } catch (e) { return null; } }

  function api(method, path, body) {
    var headers = { 'Content-Type': 'application/json', 'x-lang': AR ? 'ar' : 'en' };
    if (token()) headers.Authorization = 'Bearer ' + token();
    return fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || 'error'); e.data = d; throw e; } return d; }); });
  }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'style') el.style.cssText = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }

  var BTN = 'display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;border-radius:14px;border:0;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer;text-decoration:none;box-sizing:border-box;';
  var DARK = BTN + 'background:#111;color:#fff;';
  var GREEN = BTN + 'background:#059669;color:#fff;';
  var AMBER = BTN + 'background:#f59e0b;color:#fff;';
  var LINE = BTN + 'background:#fff;color:#111;border:2px solid #e5e7eb;';
  var FONT = 'font-family:Nunito,system-ui,sans-serif;';

  /* ───────────── Daily lesson limit: friendly screen when the API says the free lesson is used ───────────── */
  function showLimit(data) {
    if (document.getElementById('erydu-limit')) return;
    var time = '';
    try { time = new Date(data.resets_at).toLocaleTimeString(AR ? 'ar' : undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) {}
    var box = h('div', { id: 'erydu-limit', style: 'position:fixed;inset:0;z-index:100000;background:#fff;display:flex;align-items:center;justify-content:center;padding:24px;' + FONT },
      h('div', { style: 'max-width:360px;text-align:center;' },
        h('div', { style: 'font-size:64px;' }, '🌙'),
        h('h1', { style: 'font-size:24px;font-weight:900;margin:12px 0 8px;color:#111;' }, t.limitTitle),
        h('p', { style: 'color:#6b7280;margin:0 0 24px;' }, fill(t.limitBody, { t: time })),
        h('a', { href: '/pro.html', style: AMBER + 'margin-bottom:10px;' }, t.goPro),
        h('button', { style: LINE, onclick: function () { box.remove(); try { history.back(); } catch (e) {} } }, t.back)));
    document.body.appendChild(box);
  }
  (function watchLimit() {
    var open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function () {
      this.addEventListener('load', function () {
        if (this.status !== 403) return;
        try { var d = JSON.parse(this.responseText); if (d && d.code === 'DAILY_LESSON_LIMIT') showLimit(d); } catch (e) {}
      });
      return open.apply(this, arguments);
    };
  })();

  /* ───────────── Support button ───────────── */
  function initSupport() {
    if (document.getElementById('erydu-pro')) return;
    api('GET', '/support/info').then(function (info) {
      if (!info || !info.enabled) return;
      var panel = null;
      var fab = h('button', { 'aria-label': AR ? 'الدعم' : 'Support', style: 'position:fixed;bottom:88px;' + (AR ? 'left' : 'right') + ':16px;z-index:9990;width:48px;height:48px;border-radius:50%;border:0;background:#111;color:#fff;font-size:22px;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;', onclick: toggle }, '🛟');
      function hideOnPath() {
        var p = location.pathname;
        var hide = !token() || p.indexOf('/chat') === 0 || p.indexOf('/lesson') === 0 || p.indexOf('/login') === 0 || p.indexOf('/register') === 0;
        fab.style.display = hide ? 'none' : 'block';
        if (hide && panel) { panel.remove(); panel = null; }
      }
      function toggle() { if (panel) { panel.remove(); panel = null; return; } open(); }
      function open() {
        var err = h('div', { style: 'color:#be123c;font-weight:800;font-size:13px;margin-top:8px;' });
        var counter = h('div', { style: 'font-size:12px;color:#92400e;font-weight:800;margin-top:10px;' });
        var hours = AR ? (info.hours_ar || info.hours_en) : (info.hours_en || info.hours_ar);
        panel = h('div', { role: 'dialog', style: 'position:fixed;bottom:146px;' + (AR ? 'left' : 'right') + ':16px;z-index:9991;width:290px;max-width:calc(100vw - 32px);background:#fff;border:1px solid #e5e7eb;border-radius:18px;padding:16px;box-shadow:0 12px 32px rgba(0,0,0,.25);' + FONT },
          h('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;' },
            h('div', {}, h('div', { style: 'font-weight:900;color:#111;font-size:16px;' }, t.supportTitle), h('div', { style: 'color:#6b7280;font-size:13px;' }, t.supportSub)),
            h('button', { 'aria-label': t.close, style: 'border:0;background:none;font-size:18px;cursor:pointer;color:#6b7280;', onclick: function () { panel.remove(); panel = null; } }, '✕')),
          h('div', { style: 'display:grid;gap:8px;margin-top:12px;' },
            info.chat_enabled ? h('button', { style: DARK, onclick: startChat }, '💬 ' + t.chat) : null,
            info.whatsapp_number ? h('a', { href: 'https://wa.me/' + info.whatsapp_number, target: '_blank', rel: 'noreferrer', style: GREEN }, t.wa) : null,
            info.email ? h('a', { href: 'mailto:' + info.email, style: LINE }, '✉ ' + t.email) : null,
            h('a', { href: '/pro.html', style: LINE }, '✨ ' + t.pro)),
          hours ? h('div', { style: 'margin-top:10px;font-size:12px;color:#6b7280;' }, t.hours + ': ' + hours) : null, counter, err);
        document.body.appendChild(panel);
        api('GET', '/subscriptions/me').then(function (me) {
          if (!me.is_pro && me.daily && !me.daily.unlimited && me.daily.limit > 0) counter.textContent = fill(t.used, { u: me.daily.used, l: me.daily.limit });
        }).catch(function () {});
        function startChat() {
          api('POST', '/support/open', { lang: lang }).then(function (d) {
            panel.remove(); panel = null;
            history.pushState({}, '', '/chat/' + d.conversation_id);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }).catch(function (e) { err.textContent = (e && e.message) || t.failed; });
        }
      }
      document.body.appendChild(fab);
      hideOnPath();
      var push = history.pushState;
      history.pushState = function () { var r = push.apply(this, arguments); setTimeout(hideOnPath, 0); return r; };
      window.addEventListener('popstate', function () { setTimeout(hideOnPath, 0); });
    }).catch(function () {});
  }

  /* ───────────── /pro.html ───────────── */
  function initProPage() {
    var root = document.getElementById('erydu-pro');
    if (!root) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = AR ? 'rtl' : 'ltr';
    document.body.style.cssText = 'margin:0;background:#fafafa;' + FONT;
    var wrap = h('div', { style: 'max-width:560px;margin:0 auto;padding:24px 16px 80px;' });
    root.appendChild(wrap);
    wrap.appendChild(h('div', { style: 'text-align:center;margin-bottom:24px;' },
      h('div', { style: 'font-size:44px;' }, '✨'),
      h('h1', { style: 'margin:6px 0;font-size:30px;font-weight:900;color:#111;' }, t.proTitle),
      h('p', { style: 'margin:0;color:#6b7280;' }, t.proSub)));
    if (new URLSearchParams(location.search).get('pro')) wrap.appendChild(h('div', { style: 'background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;padding:12px 16px;border-radius:14px;font-weight:800;margin-bottom:16px;' }, t.thanks));
    if (!token()) {
      wrap.appendChild(h('p', { style: 'text-align:center;' }, t.login));
      wrap.appendChild(h('a', { href: '/login', style: DARK }, t.loginBtn));
      return;
    }
    var status = h('div', { style: 'background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:16px;margin-bottom:16px;' }, '…');
    var plansBox = h('div', {});
    var errBox = h('div', { style: 'color:#be123c;font-weight:800;text-align:center;margin-top:8px;' });
    wrap.appendChild(status); wrap.appendChild(plansBox); wrap.appendChild(errBox);
    function go(path, body) {
      errBox.textContent = '';
      api('POST', path, body).then(function (d) { if (d && d.url) location.href = d.url; else throw new Error(); })
        .catch(function (e) { errBox.textContent = (e && e.message && e.message !== 'error') ? e.message : t.failed; });
    }
    function fmtDate(iso) { try { return new Date(iso).toLocaleDateString(AR ? 'ar' : undefined); } catch (e) { return iso; } }
    api('GET', '/subscriptions/me').then(function (me) {
      status.textContent = '';
      status.appendChild(h('div', { style: 'font-weight:900;font-size:17px;color:#111;' }, me.is_pro ? t.isPro : t.free));
      if (me.is_pro && me.current_period_end) status.appendChild(h('div', { style: 'color:#6b7280;font-size:14px;margin-top:4px;' }, fill(me.cancel_at_period_end ? t.endsOn : t.proUntil, { d: fmtDate(me.current_period_end) })));
      if (me.past_due) status.appendChild(h('div', { style: 'color:#be123c;font-weight:800;margin-top:4px;' }, t.pastDue));
      if (!me.is_pro && me.daily && !me.daily.unlimited && me.daily.limit > 0) status.appendChild(h('div', { style: 'color:#6b7280;font-size:14px;margin-top:4px;' }, fill(t.used, { u: me.daily.used, l: me.daily.limit })));
      if (me.source === 'stripe') status.appendChild(h('button', { style: LINE + 'margin-top:12px;height:40px;', onclick: function () { go('/subscriptions/portal', {}); } }, t.manage));
      if (me.is_pro) return null;
      return api('GET', '/subscriptions/plans');
    }).then(function (res) {
      if (!res) return;
      if (!res.plans.length) { plansBox.appendChild(h('p', { style: 'text-align:center;color:#6b7280;' }, t.none)); return; }
      res.plans.forEach(function (p) {
        var name = (AR && p.name_ar) || p.name_en; var desc = (AR && p.description_ar) || p.description_en;
        var card = h('div', { style: 'border:2px solid #fde68a;background:#fffbeb;border-radius:18px;padding:18px;margin-bottom:14px;' },
          h('div', { style: 'display:flex;justify-content:space-between;gap:12px;align-items:baseline;' },
            h('div', { style: 'font-weight:900;font-size:18px;color:#111;' }, name),
            h('div', { style: 'font-weight:900;color:#92400e;' }, Number(p.price).toLocaleString() + ' ' + p.currency + ' / ' + (p.billing_interval === 'year' ? t.year : t.month))),
          desc ? h('p', { style: 'color:#6b7280;font-size:14px;margin:6px 0 0;' }, desc) : null,
          h('button', { style: AMBER + 'margin-top:14px;', onclick: function () { go('/subscriptions/checkout', { plan_code: p.code }); } }, t.goPro));
        card.appendChild(manualPay({ plan_code: p.code }));
        plansBox.appendChild(card);
      });
    }).catch(function (e) { status.textContent = (e && e.message) || t.failed; });
  }

  /* Pay by transfer / Iraqi wallets / WhatsApp */
  function manualPay(item) {
    var host = h('div', { style: 'margin-top:12px;' });
    var openBtn = h('button', { style: LINE + 'border-color:#6ee7b7;background:#ecfdf5;color:#065f46;height:auto;min-height:46px;padding:8px 12px;', onclick: openIt }, t.payTitle);
    host.appendChild(openBtn);
    function openIt() {
      host.textContent = '';
      var box = h('div', { style: 'border:2px solid #a7f3d0;background:#fff;border-radius:16px;padding:14px;' });
      host.appendChild(box);
      box.appendChild(h('div', { style: 'font-weight:900;color:#111;margin-bottom:10px;' }, t.payTitle));
      var body = h('div', {}); var err = h('div', { style: 'color:#be123c;font-weight:800;margin-top:8px;' }); var talk = h('div', {});
      box.appendChild(body); box.appendChild(err); box.appendChild(talk);
      api('GET', '/payment-methods/contact').then(function (c) {
        if (c && c.number) talk.appendChild(h('a', { href: 'https://wa.me/' + c.number, target: '_blank', rel: 'noreferrer', style: 'display:inline-block;margin-top:10px;color:#047857;font-weight:800;font-size:14px;' }, '💬 ' + t.talk));
      }).catch(function () {});
      function list() {
        body.textContent = ''; err.textContent = '';
        body.appendChild(h('div', { style: 'font-size:13px;color:#6b7280;margin-bottom:8px;' }, t.pick));
        api('GET', '/payment-methods').then(function (ms) {
          if (!ms.length) { body.appendChild(h('p', { style: 'color:#6b7280;' }, t.noMethods)); return; }
          ms.forEach(function (m) {
            body.appendChild(h('button', { style: LINE + 'justify-content:flex-start;margin-bottom:8px;', onclick: function () { start(m); } }, (m.kind === 'whatsapp' ? '💬 ' : '') + ((AR && m.name_ar) || m.name_en)));
          });
        }).catch(function () { err.textContent = t.failed; });
      }
      function start(m) {
        var payload = { method_code: m.code }; Object.keys(item).forEach(function (k) { payload[k] = item[k]; });
        api('POST', '/payment-methods/start', payload).then(function (pay) { details(pay); })
          .catch(function (e) { err.textContent = (e && e.message) || t.failed; });
      }
      function details(pay) {
        body.textContent = ''; err.textContent = '';
        var meth = pay.method;
        body.appendChild(h('div', { style: 'background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px;margin-bottom:10px;' },
          h('div', { style: 'font-size:12px;color:#6b7280;' }, t.amount),
          h('div', { style: 'font-size:24px;font-weight:900;color:#92400e;' }, Number(pay.amount).toLocaleString() + ' ' + pay.currency)));
        if (meth.account_number) {
          body.appendChild(h('div', { style: 'font-size:12px;color:#6b7280;' }, t.sendTo + ' · ' + ((AR && meth.name_ar) || meth.name_en)));
          body.appendChild(h('div', { style: 'display:flex;gap:10px;align-items:center;' },
            h('bdi', { style: 'font-size:19px;font-weight:900;letter-spacing:.5px;' }, meth.account_number),
            h('button', { style: 'border:0;background:none;text-decoration:underline;font-weight:800;cursor:pointer;', onclick: function () { try { navigator.clipboard.writeText(meth.account_number); } catch (e) {} } }, t.copy)));
          if (meth.account_name) body.appendChild(h('div', { style: 'font-size:14px;color:#6b7280;' }, t.holder + ': ' + meth.account_name));
        }
        var instr = (AR && meth.instructions_ar) || meth.instructions_en;
        if (instr) body.appendChild(h('p', { style: 'white-space:pre-line;font-size:14px;color:#111;' }, instr));
        body.appendChild(h('div', { style: 'font-size:12px;color:#6b7280;margin:6px 0 10px;' }, t.code + ': ', h('bdi', { style: 'font-family:monospace;font-weight:800;' }, pay.payment_id)));
        if (pay.whatsapp_url) body.appendChild(h('a', { href: pay.whatsapp_url, target: '_blank', rel: 'noreferrer', style: GREEN + 'margin-bottom:10px;' }, '💬 ' + t.waOrder));
        if (meth.kind !== 'whatsapp') {
          var input = h('input', { type: 'text', placeholder: t.ref, style: 'width:100%;box-sizing:border-box;padding:12px;border:2px solid #e5e7eb;border-radius:12px;font:inherit;margin-bottom:8px;' });
          var send = h('button', { style: AMBER, onclick: function () {
            send.disabled = true;
            api('POST', '/payment-methods/' + encodeURIComponent(pay.payment_id) + '/reference', { reference: input.value })
              .then(function () { body.textContent = ''; body.appendChild(h('p', { style: 'color:#065f46;font-weight:800;' }, t.sent)); })
              .catch(function (e) { send.disabled = false; err.textContent = (e && e.message) || t.failed; });
          } }, t.send);
          body.appendChild(input); body.appendChild(send);
        }
        body.appendChild(h('button', { style: 'border:0;background:none;text-decoration:underline;font-weight:800;margin-top:10px;cursor:pointer;', onclick: list }, t.other));
      }
      list();
    }
    return host;
  }

  function boot() { initProPage(); initSupport(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
