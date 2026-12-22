// לוח הניהול: מצב, עמודות, טעינה והסעות
const $ = s => document.querySelector(s);
const FORMS = ['יחיד', 'יחידה', 'רבים', 'רבות'];
let token = '', guests = [], pending = null;
// ברירת המחדל: בלי מיון, כלומר לפי סדר השורות בגיליון (מי שהוכנס ראשון מופיע ראשון)
const NO_SORT = () => ({ k: null, asc: true });
let sort = NO_SORT(), filt = {};
let settings = null; // נוסחים מהגיליון (null = האירוע מגדיר אותם ב-config.js)

const COLS_BASE = [
  { k: 'display', t: 'שם בהזמנה', type: 'text' },
  { k: 'last', t: 'שם משפחה', type: 'text' },
  { k: 'first', t: 'שם פרטי', type: 'text' },
  { k: '_view', t: 'צפיה בהזמנה', type: 'preview' },
  { k: '_send', t: 'שליחת ההזמנה', type: 'action', sk: 'sent' },
  { k: 'sent', t: 'ההזמנה נשלחה לאחרונה', type: 'time' },
  { k: 'viewed', t: 'ההזמנה נצפתה לאחרונה', type: 'time' },
  { k: 'count', t: 'כמות משתתפים', type: 'count' },
  { k: 'table', t: 'שולחן', type: 'table' },
  { k: 'phone', t: 'מספר טלפון נייד', type: 'phone' },
  { k: 'form', t: 'נוסח הפניה', type: 'form' },
  { k: 'note', t: 'הערות', type: 'text' },
  { k: '_del', t: 'מחיקה', type: 'delete' }
];

// ---------- סדר עמודות ונעיצה ----------
// נשמר בגיליון (הגדרות, B7) כ-JSON: o = מפתחות העמודות לפי הסדר, p = 0 כשהעמודה הראשונה לא נעוצה.
// עמודה שלא ברשימה (חדשה, או שנשארה במקומה) מופיעה אחרי הרשימה לפי סדר ברירת המחדל. מפתח לא מוכר נתעלם ממנו.
// עמודת הסעה לכל הסעה שהוגדרה (אחרי "כמות משתתפים"). המפתח לפי השם, ולכן שינוי שם מחזיר את העמודה לסוף עד שמזיזים אותה
let shuttleDefs = [];
let COLS_ALL = COLS_BASE.slice(), COLS = COLS_ALL.slice(), colPrefs = { o: [], p: true };
function buildAllCols() {
  COLS_ALL = COLS_BASE.slice();
  COLS_ALL.splice(COLS_ALL.findIndex(c => c.k === 'count') + 1, 0, ...shuttleDefs.map(s => ({ k: 's:' + s.name, t: s.name, type: 'shuttle', sn: s.name })));
}
const orderKeys = o => {
  const keys = COLS_ALL.map(c => c.k), seen = new Set(), out = [];
  (Array.isArray(o) ? o : []).forEach(k => { if (keys.includes(k) && !seen.has(k)) { seen.add(k); out.push(k); } });
  return out.concat(keys.filter(k => !seen.has(k)));
};
function applyCols(raw) {
  let p = null;
  try { p = raw ? JSON.parse(raw) : null; } catch (e) {}
  colPrefs = { o: p && Array.isArray(p.o) ? p.o : [], p: !(p && p.p === 0) };
  COLS = orderKeys(colPrefs.o).map(k => COLS_ALL.find(c => c.k === k));
}
const isStick = i => i === 0 && colPrefs.p;
function saveCols(order) {
  const full = orderKeys(order);
  let o = full;
  for (let n = 0; n <= full.length; n++) { // שומרים רק את הרישא שמספיקה לשחזור הסדר
    if (orderKeys(full.slice(0, n)).join() === full.join()) { o = full.slice(0, n); break; }
  }
  colPrefs.o = o;
  COLS = full.map(k => COLS_ALL.find(c => c.k === k));
  const raw = !o.length && colPrefs.p ? '' : JSON.stringify(colPrefs.p ? { o } : { o, p: 0 });
  $('#colMsg').textContent = '';
  call('saveColumns', { columns: raw }).then(r => {
    if (!r.ok) $('#colMsg').textContent = 'הסדר לא נשמר בגיליון (עדכנו את קוד השרת). הוא יישאר עד רענון.';
  }).catch(() => { $('#colMsg').textContent = 'שמירת הסדר נכשלה.'; });
  buildHead(); renderBody();
}

async function call(action, data) {
  const r = await api(action, Object.assign({ token }, data));
  if (r.error === 'unauthorized') { showLogin('סיסמה שגויה'); throw new Error('unauthorized'); }
  if (r.error === 'locked') { showLogin('יותר מדי ניסיונות שגויים. הניהול נעול זמנית, נסה שוב בעוד כרבע שעה'); throw new Error('locked'); }
  return r;
}
function showLogin(msg) { $('#boot').hidden = true; $('#main').hidden = true; $('#login').hidden = false; $('#err').textContent = msg || ''; }

// בזמן טעינה מהגיליון: ספינר ו"טוען נתונים…" במסך הראשון וגם בלחיצה על רענון (full)
async function load(full) {
  if (full === true) { $('#main').hidden = true; $('#boot').hidden = false; }
  try {
    const r = await call('list');
    if (!r.ok) { showLogin('שגיאה בטעינה'); return; }
    guests = r.guests;
    settings = r.settings || null;
    shuttleDefs = (settings && settings.shuttles) || [];
    buildAllCols();
    applyCols(settings && settings.columns);
    fillShuttles();
    fillTextTab();
    $('#login').hidden = true; $('#main').hidden = false;
    buildHead();
    render();
  } finally {
    $('#boot').hidden = true;
  }
}

const replied = g => g.count !== null && g.count !== '';
const seatsIn = (g, name) => { const v = g.shuttles && g.shuttles[name]; return g.count > 0 && Number(v) > 0 ? Number(v) : 0; };
const shuttleSeats = name => guests.reduce((s, g) => s + seatsIn(g, name), 0);
const shownName = g => g.display || g.first;
const fmt = iso => iso ? new Date(iso).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(',', '') : '';
const localInput = iso => {
  if (!iso) return '';
  const d = new Date(iso), p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
};
const link = g => ROOT + 'events/' + EVENT + '/?id=' + encodeURIComponent(g.id);
const messageTpl = () => (settings && settings.message) || '';
function message(g) {
  return fillTemplate(messageTpl(), Object.assign(guestVars(g), { 'קישור': link(g) }));
}

// ---------- הסעות ----------
// הרשימה נשמרת בגיליון (לשונית "הגדרות"). לכל הסעה עמודה בגיליון וגם עמודה בטבלה. prev = השם הקודם, כדי ששינוי שם ישנה גם את הכותרת בגיליון
let shRows = [];
function fillShuttles() {
  shRows = shuttleDefs.map(s => ({ name: s.name, limited: !!s.cap, cap: s.cap ? String(s.cap) : '', prev: s.name }));
  drawShuttles();
}
function drawShuttles() {
  $('#shList').innerHTML = shRows.length ? shRows.map((r, i) =>
    '<div class="shrow">' +
    '<div class="row shname"><div class="field"><label for="shn' + i + '">שם ההסעה</label><input id="shn' + i + '" class="shn" data-i="' + i + '" maxlength="40" placeholder="לדוגמה: מתל אביב לירושלים" value="' + esc(r.name) + '"></div>' +
    iconBtnHtml({ icon: 'trash', label: 'מחיקת ההסעה', cls: 'danger', extra: 'shd', attrs: 'data-i="' + i + '"' }) + '</div>' +
    '<div class="field" role="group" aria-labelledby="shcl' + i + '"><span class="lbl" id="shcl' + i + '">מספר המקומות</span><div class="row">' +
    '<label class="chk"><input type="checkbox" class="shu" data-i="' + i + '"' + (r.limited ? '' : ' checked') + '> ללא הגבלה</label>' +
    stepperHtml({ id: 'shc' + i, name: 'מספר המקומות', min: 1, max: 500, value: r.cap, cls: 'sm', hidden: !r.limited, attrs: 'class="shc" data-i="' + i + '"' + (r.limited ? '' : ' disabled') }) +
    '</div></div></div>').join('') : '<p class="muted">לא הוגדרו הסעות.</p>';
  document.querySelectorAll('#shList .shn').forEach(el => el.oninput = () => { shRows[el.dataset.i].name = el.value; });
  document.querySelectorAll('#shList .shc').forEach(el => el.oninput = () => { shRows[el.dataset.i].cap = el.value; });
  // צ'קבוקס "ללא הגבלה": מסומן = אין הגבלה והשדה מוסתר. בביטול הסימון מופיע השדה עם 1 כברירת מחדל
  document.querySelectorAll('#shList .shu').forEach(el => el.onchange = () => {
    const r = shRows[el.dataset.i], st = el.closest('.field').querySelector('.stepper'), inp = st.querySelector('input');
    r.limited = !el.checked; st.hidden = el.checked; inp.disabled = el.checked;
    if (r.limited) { if (r.cap === '') { r.cap = '1'; inp.value = '1'; } inp.focus(); inp.select(); }
  });
  document.querySelectorAll('#shList .shd').forEach(el => el.onclick = async () => {
    const r = shRows[el.dataset.i], used = r.prev ? shuttleSeats(r.prev) : 0;
    if (used > 0 && !(await warnDlg('בהסעה "' + r.prev + '" יש ' + used + ' נוסעים. ההסעה תוסר מהרשימה ומדף ההזמנה, אבל העמודה והנתונים נשארים בגיליון.', { ok: 'הסרה' }))) return;
    shRows.splice(el.dataset.i, 1);
    drawShuttles();
  });
}
$('#shAdd').onclick = () => {
  if (shRows.length >= 12) { $('#shMsg').textContent = 'אפשר עד 12 הסעות'; return; }
  shRows.push({ name: '', limited: false, cap: '', prev: '' });
  drawShuttles();
  const f = document.querySelectorAll('#shList .shn'); f[f.length - 1].focus();
};
$('#shSave').onclick = async () => {
  const msg = t => { $('#shMsg').textContent = t; };
  const names = shRows.map(r => r.name.trim());
  if (names.some(n => !n)) { msg('יש להזין שם לכל הסעה'); return; }
  if (new Set(names).size !== names.length) { msg('שם הסעה כפול'); return; }
  const capBad = shRows.some(r => r.limited && (r.cap === '' || !Number.isInteger(Number(r.cap)) || Number(r.cap) < 1));
  if (capBad) { msg('מספר המקומות חייב להיות מספר שלם חיובי, או לסמן "ללא הגבלה"'); return; }
  $('#shSave').disabled = true; msg('שומר…');
  try {
    const r = await call('saveShuttles', { shuttles: shRows.map(x => ({ name: x.name.trim(), cap: x.limited ? Number(x.cap) : null, prev: x.prev })) });
    if (!r.ok) {
      msg(r.error === 'bad_name' ? 'שם לא תקין: ריק, כפול, או זהה לשם של עמודה קבועה בגיליון'
        : r.error === 'name_exists' ? 'כבר קיימת בגיליון עמודה בשם "' + r.shuttle + '"'
        : r.error === 'bad_action' ? 'יש לעדכן את קוד השרת של האירוע (Code.gs)' : 'שגיאה בשמירה');
      return;
    }
    await load();
    msg('נשמר');
  } catch (e) { msg('השמירה נכשלה'); } finally { $('#shSave').disabled = false; }
};
