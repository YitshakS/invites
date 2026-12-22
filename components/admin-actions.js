// לוח הניהול: צפיה, מחיקה ושליחה
// ---------- צפיה בהזמנה (תצוגה מקדימה על כל המסך, בלי רישום צפיה) ----------
function openView(g) {
  // iframe חדש בכל פתיחה: טעינה ראשונית שלו לא מוסיפה רשומה להיסטוריה, ולכן Esc וחזרה סוגרים בלחיצה אחת
  const f = document.createElement('iframe');
  f.id = 'viewFrame'; f.title = 'תצוגה מקדימה של ההזמנה';
  f.style.cssText = 'width:100%;height:100%;border:0;display:block';
  f.src = link(g) + '&preview=1';
  $('#viewBox').replaceChildren(f);
  $('#viewDlg').hidden = false;
  document.body.style.overflow = 'hidden';
  history.pushState({ view: 1 }, '');
}
function hideView() {
  $('#viewDlg').hidden = true;
  $('#viewBox').replaceChildren();
  document.body.style.overflow = '';
}
function closeView() {
  if (history.state && history.state.view) history.back(); else hideView();
}
window.addEventListener('popstate', () => { if (!$('#viewDlg').hidden) hideView(); });
$('#viewClose').onclick = closeView;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#viewDlg').hidden) closeView(); });

// ---------- מחיקת מוזמן ----------
let delTarget = null;
function closeDelete() { delTarget = null; $('#delDlg').hidden = true; }
function openDelete(g) {
  delTarget = g;
  const W = {
    'יחיד': { to: 'אליו', his: 'שלו', who: 'הוא כבר הגיב' },
    'יחידה': { to: 'אליה', his: 'שלה', who: 'היא כבר הגיבה' },
    'רבים': { to: 'אליהם', his: 'שלהם', who: 'הם כבר הגיבו' },
    'רבות': { to: 'אליהן', his: 'שלהן', who: 'הן כבר הגיבו' }
  }[g.form] || { to: 'אליו', his: 'שלו', who: 'הוא כבר הגיב' };
  const facts = [];
  if (g.sent) facts.push('נשלחה ' + W.to + ' הזמנה ב-' + fmt(g.sent) + '.');
  if (replied(g)) facts.push(W.who + ' (כמות משתתפים: ' + g.count + ').');
  // שם מלא וטלפון (המזהה הייחודי), כדי לא לטעות בין מוזמנים עם שם בהזמנה זהה
  const fullName = [g.first, g.last].filter(Boolean).join(' ');
  $('#delText').innerHTML = 'למחוק ממאגר הנתונים את <b>' + esc(fullName) + '</b> <span dir="ltr">(' + esc(g.phone) + ')</span>?';
  $('#delFacts').textContent = facts.join(' ');
  $('#delFacts').hidden = !facts.length;
  $('#delInfo').textContent = 'יימחקו גם הצפיה והתגובה ' + W.his + ', והקישור שנשלח ' + W.to + ' יפסיק לעבוד. הפעולה בלתי הפיכה!';
  $('#delMsg').textContent = '';
  $('#delOk').textContent = 'מחיקה';
  $('#delOk').dataset.mode = 'delete';
  $('#delOk').disabled = false;
  $('#delDlg').hidden = false;
}
$('#delCancel').onclick = closeDelete;
$('#delOk').onclick = async () => {
  if (!delTarget) return;
  if ($('#delOk').dataset.mode === 'refresh') { closeDelete(); await load(); return; }
  $('#delOk').disabled = true; $('#delMsg').textContent = 'מוחק…';
  let r;
  try { r = await call('delete', { guest: delTarget }); } catch (x) { return; }
  if (!r.ok) {
    $('#delMsg').textContent = r.error === 'not_found' ? 'השורה לא קיימת במאגר הנתונים, נסה לרענן' : 'שגיאה במחיקה';
    $('#delOk').textContent = 'רענון'; $('#delOk').dataset.mode = 'refresh'; $('#delOk').disabled = false;
    return;
  }
  closeDelete();
  await load();
};

// ---------- שליחה בוואטסאפ ----------
// נוסח דף ההזמנה או הודעת הוואטסאפ ריקים: לא שולחים הזמנות
const EMPTY_MSG = 'נוסח ההזמנה ריק. יש לכתוב נוסח בלשונית "נוסחי ההזמנות" ולשמור לפני שליחה';
const EMPTY_WA = 'הודעת הוואטסאפ ריקה. יש לכתוב הודעה בלשונית "נוסחי ההזמנות", בתת-לשונית "וואטסאפ", ולשמור לפני שליחה';
const pageEmpty = () => !!settings && !settings.page;
const messageEmpty = () => !!settings && !settings.message;
// תצוגת הקישור: כותרת ראשית, כותרת משנית ותמונה שונה מברירת המחדל הם חובה. הכותרות נשמרות בגיליון; תמונה אפשר להגדיר גם באירוע (config.js)
const EMPTY_SHARE = 'כותרת ראשית, כותרת משנית או תמונת תצוגה חסרות. יש להשלים אותן בלשונית "נוסחי ההזמנות", בתת-לשונית "וואטסאפ", ולשמור לפני שליחה';
const cfgImage = () => (CONFIG.share || {}).image;
const shareSaved = () => {
  const ss = (settings && settings.share) || {};
  return !!ss.title && !!ss.description && !!(shImgSaved || cfgImage());
};
const shareEmpty = () => !!settings && shImgChecked && !shareSaved();
const sendBlock = () => pageEmpty() ? EMPTY_MSG : messageEmpty() ? EMPTY_WA : shareEmpty() ? EMPTY_SHARE : '';
function send(g) {
  if (sendBlock()) { warnDlg(sendBlock(), { cancel: false, ok: 'הבנתי' }); return; }
  if (!digits9(g.phone)) { warnDlg('מספר הטלפון לא תקין', { cancel: false, ok: 'אישור' }); return; }
  pending = g;
  // שם חלון קבוע: במחשב כל שליחה נפתחת באותה לשונית ולא בלשונית חדשה (עם noopener הדפדפן תמיד פותח לשונית חדשה)
  window.open('https://wa.me/' + waNumber(g.phone) + '?text=' + encodeURIComponent(message(g)), 'whatsapp');
}
function askSent() {
  if (!pending) return;
  $('#confirmText').textContent = 'האם שלחת את ההזמנה ל-' + shownName(pending) + '?';
  $('#confirm').hidden = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) askSent(); });
$('#yes').onclick = async () => {
  const g = pending; pending = null; $('#confirm').hidden = true;
  const r = await call('setSent', { id: g.id, sent: true });
  if (r.ok) { g.sent = new Date().toISOString(); render(); }
};
$('#no').onclick = () => { pending = null; $('#confirm').hidden = true; };
