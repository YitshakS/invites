const FORM_WORDS = {
  'יחיד': { dear: 'היקר', invite: 'להודיעך', confirm: 'לאישורך' },
  'יחידה': { dear: 'היקרה', invite: 'להודיעך', confirm: 'לאישורך' },
  'רבים': { dear: 'היקרים', invite: 'להודיעכם', confirm: 'לאישורכם' },
  'רבות': { dear: 'היקרות', invite: 'להודיעכן', confirm: 'לאישורכן' }
};

// ---------- אירוע ----------
// האירוע נקבע לפי e= בכתובת. ההגדרות והתמונות שלו יושבות ב-events/<e>/
// נוסח הודעת הוואטסאפ ההתחלתי בלוח הניהול (טקסט לעריכה בלבד, לא נשמר). ריק או לא ערוך: אי אפשר לשמור או לשלוח
const DEFAULT_MESSAGE = '{שם בהזמנה} {היקר|היקרה|היקרים|היקרות},\nבשבח והודיה לה\' יתברך\nאנו שמחים ונרגשים {להודיעך|להודיעך|להודיעכם|להודיעכן} על שמחת האירוע שלנו\nפרטים נוספים ואישור הגעה בקישור:\n{קישור}';
const DEFAULT_PAGE = '**{שם בהזמנה} {היקר|היקרה|היקרים|היקרות}**\nבשבח והודיה לה\' יתברך\nאנו שמחים ונרגשים {להודיעך|להודיעך|להודיעכם|להודיעכן}\nעל שמחת האירוע שלנו\n\nשתתקיים בעז"ה\n*תאריך האירוע\nשעת האירוע\nמקום האירוע*\n\n!!על מנת שנוכל להיערך נשמח {לאישורך|לאישורך|לאישורכם|לאישורכן}!!';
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
// ---------- נוסח דף ההזמנה ----------
const HEB_FONTS = [
  'Heebo', 'Assistant', 'Rubik', 'Varela Round', 'Secular One', 'Frank Ruhl Libre',
  'David Libre', 'Suez One', 'Alef', 'Miriam Libre', 'Noto Sans Hebrew', 'Noto Serif Hebrew',
  'IBM Plex Sans Hebrew', 'Open Sans', 'Arimo', 'Tinos', 'Karantina', 'Amatic SC',
  'Bellefair', 'Bona Nova', 'Bona Nova SC', 'Cardo', 'Fredoka', 'Gveret Levin',
  'Libertinus Serif', 'Lunasima', 'M PLUS 1p', 'M PLUS Rounded 1c', 'Noto Rashi Hebrew', 'Playpen Sans Hebrew',
  'Solitreo', 'Google Sans', 'Cousine', 'Cascadia Code', 'Cascadia Mono', 'Handjet',
  'Rubik 80s Fade', 'Rubik Beastly', 'Rubik Broken Fax', 'Rubik Bubbles', 'Rubik Burned', 'Rubik Dirt',
  'Rubik Distressed', 'Rubik Doodle Shadow', 'Rubik Doodle Triangles', 'Rubik Gemstones', 'Rubik Glitch', 'Rubik Glitch Pop',
  'Rubik Iso', 'Rubik Lines', 'Rubik Maps', 'Rubik Marker Hatch', 'Rubik Maze', 'Rubik Microbe',
  'Rubik Moonrocks', 'Rubik Pixels', 'Rubik Puddles', 'Rubik Scribble', 'Rubik Spray Paint', 'Rubik Storm',
  'Rubik Vinyl', 'Rubik Wet Paint'
]; // כל הגופנים של Google Fonts שיש בהם עברית (62), הנפוצים קודם והדקורטיביים בסוף
const FONT_WHITELIST = HEB_FONTS.concat(['Arial']);
const fontsLoaded = new Set();
function fontsUrl(names, text) {
  return 'https://fonts.googleapis.com/css2?' + names.map(n => 'family=' + encodeURIComponent(n).replace(/%20/g, '+')).join('&') + '&display=swap' + (text ? '&text=' + encodeURIComponent(text) : '');
}
// טוען מ-Google Fonts רק גופנים מהרשימה הסגורה (שם הגופן נכנס לכתובת, ולכן רק מה שברשימה)
function ensureFonts(names) {
  const n = [...new Set(names)].filter(x => HEB_FONTS.includes(x) && !fontsLoaded.has(x));
  if (!n.length) return;
  n.forEach(x => fontsLoaded.add(x));
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = fontsUrl(n); document.head.append(l);
}
const fontsInHtml = html => { const o = []; String(html || '').replace(/font-family:\s*(?:&quot;|["'])?([^;"'&<]+)/g, (m, f) => o.push(f.trim())); return o; };
// שני פורמטים: HTML (נערך בעורך הוויזואלי, Quill) ופורמט ישן בסימונים (**, *, !!) שממשיך לעבוד ומומר ל-HTML בעורך בפתיחה הראשונה
const isHtmlTpl = t => /^\s*<(p|h[1-6]|div|ul|ol|span|strong|br)[\s>\/]/i.test(String(t || ''));
const ASK_SENTENCE = 'על מנת שנוכל להיערך נשמח {לאישורך|לאישורך|לאישורכם|לאישורכן}';
const PURIFY_SRC = 'https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js';
// טעינה מוקדמת: דף ההזמנה ממתין לה לפני הציור הראשון
const purifyReady = (typeof DOMPurify !== 'undefined' ? Promise.resolve() : loadScript(PURIFY_SRC)).then(setupPurify, () => null);
let purifyOk = false;
function setupPurify() {
  if (typeof DOMPurify === 'undefined') return;
  // עיצוב בתוך הטקסט (style): רק מאפיינים ידועים וערכים בטוחים, בלי url() וכד'
  const OK_PROPS = ['color', 'background-color', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-decoration', 'text-align', 'direction'];
  const OK_VAL = /^[#\w\s.,%()'"+-]+$/;
  DOMPurify.addHook('afterSanitizeAttributes', node => {
    if (node.hasAttribute && node.hasAttribute('style')) {
      const kept = node.getAttribute('style').split(';').map(d => d.split(':')).filter(a => a.length === 2)
        .map(a => [a[0].trim().toLowerCase(), a[1].trim()])
        .filter(([k, v]) => OK_PROPS.includes(k) && OK_VAL.test(v) && !/url|expression|import|javascript/i.test(v) && (k !== 'font-family' || FONT_WHITELIST.includes(v.replace(/["']/g, '').trim())));
      if (kept.length) node.setAttribute('style', kept.map(a => a.join(': ')).join('; ')); else node.removeAttribute('style');
    }
    if (node.nodeName === 'A') {
      // אתרים נפתחים בלשונית חדשה. טלפון, מייל ו-sms פותחים אפליקציה, ולשונית חדשה עלולה להישאר ריקה
      if (/^https?:/i.test(node.getAttribute('href') || '')) { node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener'); }
      else { node.removeAttribute('target'); node.removeAttribute('rel'); }
    }
    if (node.nodeName === 'IMG') node.setAttribute('class', 'pic');
  });
  purifyOk = true;
}
// ניקוי HTML לפני תצוגה או שמירה. אם הספרייה לא נטענה: טקסט בלבד, בלי שום תגית (בטוח)
function sanitizeHtml(html) {
  if (!purifyOk) { const d = document.createElement('div'); d.innerHTML = String(html || ''); return esc(d.textContent); }
  return DOMPurify.sanitize(String(html || ''), {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'span', 'a', 'h1', 'h2', 'h3', 'img'],
    ALLOWED_ATTR: ['style', 'href', 'target', 'rel', 'src', 'alt']
  });
}
// נוסח בפורמט הישן ל-HTML של העורך. נוסח שאין בו !!...!! מקבל בסוף את משפט השאלה האדום (כמו שהוצג עד כה)
function legacyToHtml(tpl) {
  const T = '#7a5a3c';
  const rich = s => esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/!!([^!]+)!!/g, '<strong style="color: #c62828">$1</strong>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong style="color: ' + T + '; font-size: 1.7em">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<strong style="color: ' + T + '">$1</strong>');
  let t = String(tpl || '').trim();
  if (t && t.indexOf('!!') < 0) t += '\n\n!!' + ASK_SENTENCE + '!!';
  return t.split(/\n{2,}/).filter(Boolean).map(p => '<p>' + rich(p).replace(/\n/g, '<br>') + '</p>').join('');
}
// {תמונה} = התמונה שהועלתה מלוח הניהול (img/page.jpg). pageImgOverride: תמונה שנבחרה ועוד לא נשמרה (תצוגה מקדימה)
const PAGE_IMG = 'page.jpg';
let pageImgOverride = '';
function pageHtml(tpl, vars) {
  tpl = String(tpl || '').replace(/\{(?:<[^>]*>|\s)*תמונה(?:<[^>]*>|\s)*\}/g, '{' + PAGE_IMG + '}');
  const own = () => pageImgOverride || (!CONFIG.API_URL && localStorage.getItem('mockPageImage')) || '';
  const pic = src => (src === PAGE_IMG && own()) || (/^(https?:)?\/\//.test(src) ? src : EVENT_DIR + 'img/' + src);
  const IMG = /\{\s*([^{}\s|]+\.(?:jpe?g|png|webp|gif))\s*\}/gi;
  if (isHtmlTpl(tpl)) {
    const safe = {};
    Object.keys(vars).forEach(k => { safe[k] = typeof vars[k] === 'string' ? esc(vars[k]) : vars[k]; });
    // עיצוב חלקי בתוך שדה ({שם ב<b>הזמנה</b>}) שובר אותו: מסירים את התגיות מתוך הסוגריים לפני ההחלפה
    const joined = tpl.replace(/\{([^{}]*)\}/g, (m, k) => '{' + k.replace(/<[^>]*>/g, '') + '}');
    const out = sanitizeHtml(fillTemplate(joined, safe).replace(IMG, (m, src) => '<img src="' + esc(pic(src)) + '" alt="">'));
    ensureFonts(fontsInHtml(out));
    return out;
  }
  const rich = s => esc(s)
    .replace(IMG, (m, src) => '<img class="pic" src="' + pic(src) + '" alt="">')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a target="_blank" rel="noopener" href="$2">$1</a>')
    .replace(/!!([^!]+)!!/g, '<span class="ask">$1</span>')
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
  else if (action === 'list') out = { ok: true, guests: gs, settings: Object.assign({}, JSON.parse(localStorage.getItem('mockSettings') || 'null') || { page: '', message: '' }, { columns: localStorage.getItem('mockColumns') || '', shuttles: defs }) };
  else if (action === 'saveColumns') localStorage.setItem('mockColumns', String(d.columns || ''));
  else if (action === 'saveSettings') {
    const prev = JSON.parse(localStorage.getItem('mockSettings') || 'null') || {};
    const next = Object.assign({}, prev, 'page' in d && 'message' in d ? { page: d.page || prev.page || '', message: d.message || prev.message || '' } : {});
    if ('shareTitle' in d || 'shareDescription' in d) next.share = { title: d.shareTitle || '', description: d.shareDescription || '' };
    localStorage.setItem('mockSettings', JSON.stringify(next));
    if (d.shareImage) { localStorage.setItem('mockShareImage', '1'); out = { ok: true, image: 'uploaded' }; }
    if (d.pageImage) { localStorage.setItem('mockPageImage', 'data:image/jpeg;base64,' + d.pageImage); out = Object.assign({ ok: true }, out, { pageImage: 'uploaded' }); }
    else if (d.deletePageImage) { localStorage.removeItem('mockPageImage'); out = Object.assign({ ok: true }, out, { pageImage: 'deleted' }); }
  }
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

// רשימה נפתחת עם חיפוש (combo). root = אלמנט .combo שמכיל כפתור פתיחה, ו-.combo-panel עם .combo-q (חיפוש) ו-.combo-list.
// o: items [{v (ערך, '' = ברירת מחדל), label, sub (כיתוב משני), hint (מילות חיפוש נוספות), style}], onPick(v), onOpen() => {query, value} (מה להציג בחיפוש ואיזה פריט להאיר בפתיחה)
// חיצים מזיזים את ההארה, Enter בוחר, Escape וקליק בחוץ סוגרים, ובפתיחה הרשימה גלולה לפריט הנוכחי.
function comboInit(root, o) {
  const btn = root.querySelector(':scope > button'), panel = root.querySelector('.combo-panel'), q = root.querySelector('.combo-q'), list = root.querySelector('.combo-list');
  list.innerHTML = o.items.map((it, i) => '<button type="button" data-i="' + i + '"' + (it.style ? ' style="' + esc(it.style) + '"' : '') + '>' + esc(it.label || '') + (it.sub ? ' <small>' + esc(it.sub) + '</small>' : '') + '</button>').join('');
  const btns = [...list.querySelectorAll('button')];
  const shown = () => btns.filter(b => !b.hidden);
  const setAct = (b, center) => {
    list.querySelectorAll('button.on').forEach(x => x.classList.remove('on'));
    if (!b) return;
    b.classList.add('on');
    if (center) list.scrollTop = b.offsetTop - list.clientHeight / 2 + b.offsetHeight / 2;
    else if (b.offsetTop < list.scrollTop) list.scrollTop = b.offsetTop;
    else if (b.offsetTop + b.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = b.offsetTop + b.offsetHeight - list.clientHeight;
  };
  const close = () => { panel.hidden = true; };
  const filter = () => {
    const t = q.value.trim().toLowerCase();
    btns.forEach((b, i) => { const it = o.items[i]; b.hidden = !!t && !(((it.sub || it.label || '') + ' ' + (it.hint || '')).toLowerCase().includes(t)); });
    setAct(shown()[0]);
  };
  btn.onclick = () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    btns.forEach(b => { b.hidden = false; });
    const cur = o.onOpen ? o.onOpen() : { query: '', value: null };
    q.value = cur.query || '';
    setAct(btns.find((b, i) => o.items[i].v === cur.value), true);
    q.focus(); q.select();
  };
  q.oninput = filter;
  q.onkeydown = e => {
    const l = shown(), i = l.findIndex(b => b.classList.contains('on'));
    if (e.key === 'ArrowDown') { e.preventDefault(); setAct(l[Math.min(l.length - 1, i + 1)]); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(l[Math.max(0, i - 1)]); }
    else if (e.key === 'Enter') { e.preventDefault(); if (l[i]) l[i].click(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  };
  document.addEventListener('mousedown', e => { if (!root.contains(e.target)) close(); });
  btns.forEach((b, i) => b.onclick = () => { o.onPick(o.items[i].v); close(); });
}

// כפתור אייקון (מחיקה, צפיה). cls: danger (אדום) או info (כחול). extra: מחלקה נוספת כ-hook לקוד. attrs: מאפיינים נוספים
const ICONS = {
  // אייקוני סרגל העריכה
  undo: '<path d="M9 14l-4 -4l4 -4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>',
  redo: '<path d="M15 14l4 -4l-4 -4"/><path d="M19 10h-11a4 4 0 1 0 0 8h1"/>',
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7h-6z"/><path d="M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7"/>',
  italic: '<path d="M11 5h6"/><path d="M7 19h6"/><path d="M14 5l-4 14"/>',
  underline: '<path d="M7 5v5a5 5 0 0 0 10 0v-5"/><path d="M5 19h14"/>',
  alignRight: '<path d="M4 6h16"/><path d="M10 12h10"/><path d="M6 18h14"/>',
  alignCenter: '<path d="M4 6h16"/><path d="M8 12h8"/><path d="M6 18h12"/>',
  alignLeft: '<path d="M4 6h16"/><path d="M4 12h10"/><path d="M4 18h14"/>',
  dirRtl: '<path d="M16 4h-6.5a3.5 3.5 0 0 0 0 7h.5"/><path d="M14 15v-11"/><path d="M10 15v-11"/><path d="M5 19h14"/><path d="M7 21l-2 -2l2 -2"/>',
  dirLtr: '<path d="M16 4h-6.5a3.5 3.5 0 0 0 0 7h.5"/><path d="M14 15v-11"/><path d="M10 15v-11"/><path d="M5 19h14"/><path d="M17 21l2 -2l-2 -2"/>',
  photo: '<path d="M15 8h.01"/><path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3z"/><path d="M3 16l5 -5c.9 -.9 2.1 -.9 3 0l5 5"/><path d="M14 14l1 -1c.9 -.9 2.1 -.9 3 0l3 3"/>',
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
