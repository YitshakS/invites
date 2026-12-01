const FORM_WORDS = {
  'יחיד': { dear: 'היקר', invite: 'להודיעך', confirm: 'לאישורך' },
  'יחידה': { dear: 'היקרה', invite: 'להודיעך', confirm: 'לאישורך' },
  'רבים': { dear: 'היקרים', invite: 'להודיעכם', confirm: 'לאישורכם' },
  'רבות': { dear: 'היקרות', invite: 'להודיעכן', confirm: 'לאישורכן' }
};

// ---------- אירוע ----------
// האירוע נקבע לפי e= בכתובת. ההגדרות והתמונות שלו יושבות ב-events/<e>/
const DEFAULT_PAGE = '**{שם בהזמנה} {היקר|היקרה|היקרים|היקרות}**\nבשבח והודיה לה\' יתברך\nאנו שמחים ונרגשים {להודיעך|להודיעך|להודיעכם|להודיעכן}\nעל שמחת האירוע שלנו\n\nשתתקיים בעז"ה\n*תאריך האירוע\nשעת האירוע\nמקום האירוע*';
// כתובת השורש של האתר (לפי המקום שממנו נטען הקובץ הזה). עובד גם מדף עטיפה שיושב ב-events/<אירוע>/
const ROOT = new URL('.', document.currentScript.src).href;
let EVENT = '', EVENT_DIR = '';

function eventSlug() {
  const p = location.pathname.match(/\/events\/([a-z0-9][a-z0-9-]*)\/(?:index\.html)?$/);
  const e = (p && p[1]) || new URLSearchParams(location.search).get('e') || '';
  return /^[a-z0-9][a-z0-9-]*$/.test(e) ? e : '';
}

function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.append(s);
  });
}

async function loadEvent() {
  EVENT = eventSlug();
  if (!EVENT) throw new Error('no_event');
  EVENT_DIR = ROOT + 'events/' + EVENT + '/';
  await loadScript(EVENT_DIR + 'config.js');
  applyTheme(CONFIG.theme || {});
}

function applyTheme(t) {
  const r = document.documentElement.style;
  if (t.bg) r.setProperty('--bg', t.bg);
  r.setProperty('--bg-img', t.bgImage ? 'url("' + EVENT_DIR + t.bgImage + '")' : 'none');
  const d = document.getElementById('decor');
  if (d) d.innerHTML = (t.decor || []).map(x => '<img src="' + esc(EVENT_DIR + x.src) + '" alt="" style="' + esc(x.css) + '">').join('');
}

// מפתח הסיסמה בדפדפן נפרד לכל אירוע
const tokenKey = () => 'adminToken:' + EVENT;

// ---------- נוסחים ----------
function guestVars(g) {
  return {
    'שם בהזמנה': g.display || g.first || '', // אם העמודה ריקה, מוצג השם הפרטי
    'שם פרטי': g.first || '',
    'שם משפחה': g.last || '',
    '_form': Math.max(0, FORM_ORDER.indexOf(g.form))
  };
}

// מחליף מילים שמורות. {א|ב|ג|ד} = ארבע צורות לפי נוסח הפניה (יחיד, יחידה, רבים, רבות). מילה לא מוכרת נשארת כמו שהיא
const FORM_ORDER = ['יחיד', 'יחידה', 'רבים', 'רבות'];
function fillTemplate(tpl, vars) {
  return String(tpl || '').replace(/\{([^{}]+)\}/g, (m, k) => {
    if (k in vars) return vars[k];
    const parts = k.split('|');
    return parts.length === 4 ? parts[vars._form || 0].trim() : m;
  });
}

// נוסח הדף: **טקסט** כותרת, *טקסט* מודגש, [טקסט](כתובת) קישור, {שם-קובץ.jpg} תמונה מתיקיית img של האירוע (מזוהה לפי הסיומת), שורה ריקה פסקה חדשה
function pageHtml(tpl, vars) {
  const pic = src => (/^(https?:)?\/\//.test(src) ? src : EVENT_DIR + 'img/' + src);
  const rich = s => esc(s)
    .replace(/\{\s*([^{}\s|]+\.(?:jpe?g|png|webp|gif))\s*\}/gi, (m, src) => '<img class="pic" src="' + pic(src) + '" alt="">')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a target="_blank" rel="noopener" href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<span class="ttl">$1</span>')
    .replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>');
  return fillTemplate(tpl, vars).trim().split(/\n{2,}/).filter(Boolean)
    .map(p => '<p>' + rich(p).replace(/\n/g, '<br>').replace(/(<span class="ttl">[^<]*<\/span>)<br>/g, '$1') + '</p>').join('');
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ניקוי טלפון, זהה ל-digits_ בשרת: נייד ישראלי נשמר ב-8 ספרות (בלי 05), מספר מחו"ל (10 עד 15 ספרות) כמו שהוא, אחר: '' (לא תקין).
function digits9(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.indexOf('972') === 0 && d.length > 9) d = d.slice(3);
  d = d.replace(/^0+/, '');
  if (d.length === 9 && d[0] === '5') return d.slice(1);
  if (d.length >= 10 && d.length <= 15) return d;
  return '';
}

// המספר המלא לוואטסאפ (wa.me)
function waNumber(phone) {
  const n = digits9(phone);
  return n.length === 8 ? '9725' + n : n;
}

async function getInvitation(id) {
  if (!CONFIG.API_URL) return mockApi('get', { id });
  const r = await fetch(CONFIG.API_URL + '?id=' + encodeURIComponent(id));
  return r.json();
}

// POST כמחרוזת (text/plain) כדי להימנע מ-preflight של CORS מול Apps Script
async function api(action, data) {
  if (!CONFIG.API_URL) return mockApi(action, data || {});
  // keepalive: בקשת האישור תושלם גם אם המוזמן סוגר את הדף מיד אחרי הלחיצה
  const r = await fetch(CONFIG.API_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data)), keepalive: action === 'rsvp' });
  return r.json();
}

// ---------- מצב דמו ----------
function mockApi(action, d) {
  const key = 'mockGuests';
  let gs = JSON.parse(localStorage.getItem(key) || 'null');
  if (!gs) {
    gs = [
      { id: 'demo1', first: 'דוד', last: 'כהן', display: 'דוד', form: 'יחיד', phone: '050-1234567', table: '1', viewed: '', count: null, sent: '', note: '' },
      { id: 'demo2', first: 'רחל', last: 'לוי', display: 'משפחת לוי', form: 'רבים', phone: '052-7654321', table: '2', viewed: new Date().toISOString(), count: null, sent: new Date().toISOString(), note: '' },
      { id: 'demo3', first: 'שרה', last: 'מזרחי', display: 'שרה', form: 'יחידה', phone: '054-1112233', table: '2', viewed: new Date().toISOString(), count: 3, sent: new Date().toISOString(), note: '' }
    ];
  }
  const save = () => localStorage.setItem(key, JSON.stringify(gs));
  const find = id => gs.find(g => g.id === id);
  let out = { ok: true };
  // הסעות (דמו): הרשימה נשמרת ב-localStorage, והערכים של כל מוזמן ב-g.shuttles
  const defs = JSON.parse(localStorage.getItem('mockShuttles') || '[]');
  gs.forEach(g => { g.shuttles = g.shuttles || {}; defs.forEach(s => { if (!(s.name in g.shuttles)) g.shuttles[s.name] = ''; }); });
  const used = (name, exceptId) => gs.reduce((t, x) => t + (x.id !== exceptId && x.count > 0 && Number(x.shuttles[name]) > 0 ? Number(x.shuttles[name]) : 0), 0);
  const view = g => ({
    ok: true, display: g.display || g.first, first: g.first, last: g.last, form: g.form, count: g.count,
    pageTemplate: (JSON.parse(localStorage.getItem('mockSettings') || 'null') || {}).page,
    shuttles: defs.map(s => ({ name: s.name, left: s.cap ? Math.max(0, s.cap - used(s.name, g.id)) : null })), mine: g.shuttles
  });
  if (action === 'get') {
    const g = find(d.id);
    if (!g) out = { ok: false, error: 'not_found' };
    else { g.viewed = new Date().toISOString(); out = view(g); }
  } else if (action === 'rsvp') {
    const g = find(d.id);
    if (g) {
      const c = Number(d.count);
      if (c === 0) defs.forEach(s => { g.shuttles[s.name] = g.shuttles[s.name] === '' ? '' : 0; });
      else if (d.shuttles) {
        const bad = defs.find(s => { const v = Number(d.shuttles[s.name] || 0); return !Number.isInteger(v) || v < 0 || v > c; });
        const full = defs.find(s => Number(d.shuttles[s.name] || 0) > 0 && s.cap && used(s.name, g.id) + Number(d.shuttles[s.name]) > s.cap);
        if (bad) out = { ok: false, error: 'bad_shuttle' };
        else if (full) out = { ok: false, error: 'shuttle_full' };
        else defs.forEach(s => { g.shuttles[s.name] = Number(d.shuttles[s.name] || 0); });
      }
      if (out.ok) g.count = c;
    }
  }
  else if (action === 'saveShuttles') {
    const list = (d.shuttles || []).map(s => ({ name: String(s.name || '').trim(), cap: Number(s.cap) > 0 ? Number(s.cap) : 0, prev: s.prev || '' }));
    const names = list.map(s => s.name);
    if (names.some(n => !n) || new Set(names).size !== names.length) out = { ok: false, error: 'bad_name' };
    else {
      list.forEach(s => { if (s.prev && s.prev !== s.name) gs.forEach(g => { if (s.prev in g.shuttles) { g.shuttles[s.name] = g.shuttles[s.prev]; delete g.shuttles[s.prev]; } }); });
      localStorage.setItem('mockShuttles', JSON.stringify(list.map(s => ({ name: s.name, cap: s.cap || null }))));
      out = { ok: true };
    }
  }
  else if (action === 'list') out = { ok: true, guests: gs, settings: Object.assign({}, JSON.parse(localStorage.getItem('mockSettings') || 'null') || { page: DEFAULT_PAGE, message: '{שם בהזמנה} {היקר|היקרה|היקרים|היקרות},\nפרטים ואישור הגעה בקישור:\n{קישור}' }, { columns: localStorage.getItem('mockColumns') || '', shuttles: defs }) };
  else if (action === 'saveColumns') localStorage.setItem('mockColumns', String(d.columns || ''));
  else if (action === 'saveSettings') localStorage.setItem('mockSettings', JSON.stringify({ page: d.page, message: d.message }));
  else if (action === 'add') {
    (d.guests || []).forEach(x => gs.push({ id: 'demo' + Date.now() + Math.random().toString(36).slice(2, 5), first: x.first, last: x.last || '', display: x.display || '', form: x.form || 'יחיד', phone: x.phone, table: x.table || '', viewed: '', count: null, sent: '', note: x.note || '' }));
    out = { ok: true, added: (d.guests || []).length, duplicates: [] };
  } else if (action === 'setSent') { const g = find(d.id); if (g) g.sent = d.sent ? new Date().toISOString() : ''; }
  else if (action === 'preview') {
    const g = find(d.id);
    out = g ? view(g) : { ok: false, error: 'not_found' };
  }
  else if (action === 'delete') {
    const i = gs.findIndex(g => g.id === (d.guest || {}).id);
    if (i < 0) out = { ok: false, error: 'not_found' }; else gs.splice(i, 1);
  }
  else if (action === 'update') {
    const g = find(d.id);
    if (g) { const f = Object.assign({}, d.fields); if (f.shuttles) { Object.assign(g.shuttles, f.shuttles); delete f.shuttles; } Object.assign(g, f); }
  }
  save();
  return Promise.resolve(out);
}

// ---------- רכיבים משותפים (העיצוב שלהם ב-components/components.css) ----------
// שדה מספר עם כפתורי + ו- (stepper).
// o: id, label (כיתוב גלוי, לא חובה), name (שם נגיש לשדה וכפתוריו כשאין כיתוב גלוי), min, max, value, cls (למשל sm), hidden (מוסתר), attrs (מאפיינים נוספים לשדה)
function stepperHtml(o) {
  const nm = esc(o.name || o.label || ''), min = o.min == null ? 0 : o.min, max = o.max == null ? '' : o.max;
  return '<div class="stepper' + (o.cls ? ' ' + o.cls : '') + '"' + (o.hidden ? ' hidden' : '') + '>' +
    (o.label ? '<label for="' + o.id + '">' + esc(o.label) + '</label>' : '') +
    '<button type="button" class="icon-btn danger dec" data-step="-1" aria-label="הפחת' + (nm ? ' ' + nm : '') + '">−</button>' +
    '<input type="number" id="' + o.id + '" min="' + min + '" max="' + max + '" inputmode="numeric"' + (o.label ? '' : ' aria-label="' + nm + '"') + (o.attrs ? ' ' + o.attrs : '') + ' value="' + esc(String(o.value == null ? '' : o.value)) + '">' +
    '<button type="button" class="icon-btn ok inc" data-step="1" aria-label="הוסף' + (nm ? ' ' + nm : '') + '">+</button></div>';
}
// לחיצה על + או - משנה את השדה שלידם בין min ל-max (נקראים מהשדה בזמן הלחיצה, כך שגם max שמשתנה בקוד נשמר) ומפעילה את אירוע input שלו
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.stepper [data-step]');
  if (!b) return;
  const inp = b.parentNode.querySelector('input');
  const min = inp.min === '' ? 0 : Number(inp.min), max = inp.max === '' ? Infinity : Number(inp.max);
  inp.value = Math.min(max, Math.max(min, (Number(inp.value) || 0) + Number(b.dataset.step)));
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});

// כפתור אייקון (מחיקה, צפיה). cls: danger (אדום) או info (כחול). extra: מחלקה נוספת כ-hook לקוד. attrs: מאפיינים נוספים
const ICONS = {
  trash: '<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  eye: '<path d="M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0"/><path d="M21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6"/>',
  link: '<path d="M9 15l6 -6"/><path d="M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464"/><path d="M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463"/>'
};
function iconSvg(name, size) {
  return '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
}
function iconBtnHtml(o) {
  const lbl = esc(o.label), ttl = esc(o.title || o.label);
  return '<button type="button" class="icon-btn ' + (o.cls || '') + (o.extra ? ' ' + o.extra : '') + '" aria-label="' + lbl + '" title="' + ttl + '"' + (o.attrs ? ' ' + o.attrs : '') + '>' + iconSvg(o.icon, o.size) + '</button>';
}
// כפתור שליחה (כפתור טקסט): sent=true -> ירוק "שלח שוב", אחרת אדום "שלח"
function sendBtnHtml(sent) {
  return '<button type="button" class="' + (sent ? 'btn-ok' : 'btn-danger') + '">' + (sent ? 'שלח שוב' : 'שלח') + '</button>';
}

// כפתור טקסט לפי תפקיד, עם אייקון לא חובה. o: label (כיתוב), role (save/add/clear/danger/ok, ללא = רגיל), icon (שם ב-ICONS), attrs (מאפיינים נוספים)
function btnHtml(o) {
  const cls = [o.role ? 'btn-' + o.role : '', o.icon ? 'btn-with-icon' : ''].filter(Boolean).join(' ');
  return '<button type="button"' + (cls ? ' class="' + cls + '"' : '') + (o.attrs ? ' ' + o.attrs : '') + '>' + (o.icon ? iconSvg(o.icon, 18) : '') + esc(o.label) + '</button>';
}
