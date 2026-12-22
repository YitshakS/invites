// לוח הניהול: הוספת אנשי קשר
// ---------- הוספה ----------
const showMsg = (sel, t, ok) => { const m = $(sel); m.textContent = t; m.style.color = ok ? 'var(--ok)' : 'var(--bad)'; m.style.fontWeight = 'bold'; };
const addMsg = (t, ok) => showMsg('#aMsg', t, ok);
// ולידציה משותפת לשני טפסי ההוספה: מחזירה את רשימת השדות השגויים וההודעה המתאימה
const checkGuest = x => { const bad = []; if (!x.first) bad.push('first'); if (!digits9(x.phone)) bad.push('phone'); if (!x.form) bad.push('form'); return bad; };
const validationMsg = (bad, phonesFilled) => bad.every(f => f === 'phone') && phonesFilled ? 'טלפון לא תקין' : bad.length > 1 ? '* שדות חובה' : '* שדה חובה';
// טופס הוספה אחד: כרטיס ידני + כרטיסי אנשי קשר, כולם עם אותם שדות בדיוק. כפתור הוספה אחד, ביטול אחד והודעות במקום אחד
const FIELDS_HTML =
  '<div><label>שם פרטי <span class="req">*</span></label><input class="f-first"></div>' +
  '<div><label>שם משפחה</label><input class="f-last"></div>' +
  '<div><label><span>שם שיופיע בהזמנה<small>(לדוגמה: אבי, שרי והילדים. אם השדה ריק יופיע השם הפרטי)</small></span></label><input class="f-display"></div>' +
  '<div><label>מספר טלפון נייד <span class="req">*</span></label><input class="f-phone" type="tel" inputmode="tel"></div>' +
  '<div><label><span>נוסח הפניה בהזמנה <span class="req">*</span><small>(לדוגמה: היקר, היקרה, היקרים, היקרות)</small></span></label><select class="f-form"><option value=""></option><option>יחיד</option><option>יחידה</option><option>רבים</option><option>רבות</option></select></div>' +
  '<div><label>שולחן</label><input class="f-table"></div>';
const q = (d, f) => d.querySelector('.f-' + f);
let cardSeq = 0;
const newCard = (v = {}) => {
  const d = document.createElement('div'); d.className = 'stage fields'; d.innerHTML = FIELDS_HTML;
  // קישור כל לייבל לשדה שלו (for/id ייחודי לכל כרטיס), כדי שקורא מסך ידע לאיזה שדה שייך הכיתוב
  const uid = 'af' + (++cardSeq);
  d.querySelectorAll('label').forEach(l => { const ctl = l.nextElementSibling; if (ctl) { ctl.id = uid + '-' + ctl.className.replace('f-', ''); l.htmlFor = ctl.id; } });
  ['first', 'last', 'phone'].forEach(f => { if (v[f]) q(d, f).value = v[f]; });
  // נוסח הפניה: כברירת מחדל כמו בבלוק הקודם, כדי לחסוך בהוספת רשימה
  const prev = cards().filter(c => q(c, 'form').value).pop();
  if (prev) q(d, 'form').value = q(prev, 'form').value;
  // הסרת הבלוק (מוצג רק כשיש יותר מבלוק אחד), אותו אייקון של מחיקת מוזמן בטבלה
  const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'icon-btn danger rm'; rm.title = 'הסרת הבלוק'; rm.setAttribute('aria-label', 'הסרת הבלוק');
  rm.style.cssText = 'grid-column:1/-1;justify-self:end;margin-bottom:-4px'; rm.innerHTML = iconSvg('trash', 18);
  rm.onclick = () => {
    const doRemove = () => { d.remove(); if (!cards().length) resetCards(); else syncAddBtn(); };
    if (isEmptyCard(d)) { doRemove(); return; }
    const x = readCard(d), nm = [x.first, x.last].filter(Boolean).join(' ');
    askDiscard('אזהרה:', 'הפעולה תמחק את כל פרטי איש הקשר שמולאו בטופס וטרם נשמרו', doRemove);
  };
  d.prepend(rm);
  return d;
};
const readCard = d => ({ first: q(d, 'first').value.trim(), last: q(d, 'last').value.trim(), display: q(d, 'display').value.trim(), phone: q(d, 'phone').value.trim(), form: q(d, 'form').value, table: q(d, 'table').value.trim() });
const isEmptyCard = d => { const x = readCard(d); return !(x.first || x.last || x.display || x.phone || x.table); };
const cards = () => [...$('#stageList').children];
// כפתור "הוספת איש נוסף ידנית" נעול כל עוד יש כרטיס ריק
const syncAddBtn = () => {
  $('#manualBtn').disabled = cards().some(isEmptyCard);
  const many = cards().length > 1;
  cards().forEach(c => { c.querySelector('.rm').style.display = many ? '' : 'none'; });
};
const resetCards = () => { $('#stageList').innerHTML = ''; $('#stageList').append(newCard()); syncAddBtn(); };
resetCards();
['input', 'change'].forEach(ev => $('#stageList').addEventListener(ev, e => { e.target.style.borderColor = ''; const w = e.target.parentElement && e.target.parentElement.querySelector('.ferr'); if (w) w.remove(); syncAddBtn(); }));

$('#manualBtn').onclick = () => {
  if (cards().some(isEmptyCard)) return;
  const d = newCard(); $('#stageList').append(d); syncAddBtn(); q(d, 'first').focus();
};
// התראה לפני מחיקת נתונים שהוקלדו
function askDiscard(title, info, action) { warnDlg(info, { ok: 'מחיקה' }).then(ok => { if (ok) action(); }); }

$('#aCancel').onclick = () => {
  const filled = cards().filter(c => !isEmptyCard(c)).length;
  const doClear = () => { resetCards(); $('#aMsg').textContent = ''; };
  if (!filled) { doClear(); return; }
  askDiscard('אזהרה:', cards().length === 1 ? 'הפעולה תמחק את כל פרטי איש הקשר שמולאו בטופס וטרם נשמרו' : 'הפעולה תמחק את כל פרטי אנשי הקשר שמולאו בטפסים וטרם נשמרו', doClear);
};

// הסבר קצר מתחת לשדה הבעייתי עצמו
const setFieldErr = (d, f, text) => {
  const box = q(d, f).parentElement;
  let el = box.querySelector('.ferr');
  if (!text) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'ferr'; el.style.cssText = 'color:var(--bad);font-weight:bold;font-size:.8rem;margin-top:2px'; box.append(el); }
  el.textContent = text;
  q(d, f).style.borderColor = 'var(--bad)';
};
// סיכום קצר בשורת הכפתורים: כמה נשמרו וכמה נדחו (רק מה שרלוונטי)
const report = (saved, rejected) => {
  const m = $('#aMsg'), parts = [];
  if (saved) parts.push('<span style="color:var(--ok)">' + '✔ ' + (saved === 1 ? 'נשמר' : 'נשמרו ' + saved) + '</span>');
  if (rejected) parts.push('<span style="color:var(--bad)">' + '✗ ' + (rejected === 1 ? 'נדחה אחד' : 'נדחו ' + rejected) + '</span>');
  if (saved) parts.push('<a href="#" id="goSend" style="font-weight:bold">לשליחת ההזמנות ‹</a>');
  m.style.color = ''; m.style.fontWeight = 'bold'; m.innerHTML = parts.join(' · ');
};

// שמירה: התקינים נשמרים ונעלמים מהטופס, ובטופס נשארים רק הנדחים, כל אחד עם הסיבה לדחייה
$('#aMsg').addEventListener('click', e => { if (e.target.id === 'goSend') { e.preventDefault(); document.querySelector('[data-tab="contacts"]').click(); const tb = document.querySelector('.tablebox'); fitTable(); tb.scrollTop = tb.scrollHeight; } });

$('#aSave').onclick = async () => {
  $('#aMsg').innerHTML = '';
  const all = cards();
  const used = all.filter(d => !isEmptyCard(d));
  const toCheck = used.length ? used : [all[0]];
  all.forEach(d => { d.querySelectorAll('input,select').forEach(e => e.style.borderColor = ''); d.querySelectorAll('.ferr').forEach(e => e.remove()); });
  const existing = new Set(guests.map(g => digits9(g.phone))), inBatch = new Set();
  const good = [];
  let rejected = 0;
  toCheck.forEach(d => {
    const x = readCard(d);
    let bad = false;
    const err = (f, t) => { setFieldErr(d, f, t); bad = true; };
    if (!x.first) err('first', 'שדה חובה');
    if (!x.form) err('form', 'יש לבחור');
    if (!x.phone) err('phone', 'שדה חובה');
    else if (!digits9(x.phone)) err('phone', 'מספר הטלפון לא חוקי');
    else if (existing.has(digits9(x.phone))) err('phone', 'הטלפון כבר קיים ברשימה');
    else if (inBatch.has(digits9(x.phone))) err('phone', 'הטלפון חוזר בבלוק אחר');
    if (bad) { rejected++; return; }
    inBatch.add(digits9(x.phone)); good.push({ d, x });
  });
  if (!good.length) { report(0, rejected); return; }
  const btn = $('#aSave'), label = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin sm"></span>שמירה';
  let r;
  try { r = await call('add', { guests: good.map(o => o.x) }); }
  catch (e) { r = null; }
  finally { btn.disabled = false; btn.innerHTML = label; }
  if (!r || !r.added) { $('#aMsg').style.color = 'var(--bad)'; $('#aMsg').textContent = 'השמירה נכשלה'; return; }
  // השרת יכול לדלג על טלפון שנוסף בינתיים: הבלוק שלו נשאר, והשאר נעלמים
  const skipped = [...(r.duplicates || [])];
  good.forEach(o => {
    const i = skipped.indexOf(o.x.first);
    if (i >= 0) { skipped.splice(i, 1); setFieldErr(o.d, 'phone', 'הטלפון כבר קיים ברשימה'); rejected++; }
    else o.d.remove();
  });
  if (!cards().length) resetCards(); else syncAddBtn();
  await load();
  report(r.added, rejected);
};

// אנשי קשר מהטלפון: הראשון ממלא כרטיס ריק אם יש, והשאר מקבלים כרטיסים חדשים
function addPicked(rows) {
  $('#aMsg').textContent = '';
  const empty = cards().find(isEmptyCard);
  rows.forEach((r, i) => {
    if (i === 0 && empty) ['first', 'last', 'phone'].forEach(f => { q(empty, f).value = r[f] || ''; });
    else $('#stageList').append(newCard(r));
  });
  syncAddBtn();
}

// אנשי קשר מהטלפון: Chrome באנדרואיד בלבד
if ('contacts' in navigator && 'ContactsManager' in window) {
  $('#contactsBtn').hidden = false;
  $('#contactsBtn').onclick = async () => {
    try {
      const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true });
      const rows = picked.filter(c => c.tel && c.tel[0]).map(c => {
        const parts = String((c.name && c.name[0]) || '').trim().split(/s+/);
        return { first: parts[0] || '', last: parts.slice(1).join(' '), phone: c.tel[0] };
      });
      if (!rows.length) return;
      addPicked(rows);
    } catch (e) {}
  };
}
