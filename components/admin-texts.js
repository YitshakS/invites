// לוח הניהול: נוסחים, עורך ותמונות
// ---------- נוסחים ----------
// עיצוב שורת הודעה בבועה: קישור ירוק ומקווקו שנשבר רק לפני נקודה או לוכסן ואחרי =, והדגשה בכוכביות
const waFormat = s => s
  .replace(/https?:\/\/[^\s<]+/g, u => '<span class="lnk">' + u.replace(/(?<![:\/])([\/.])/g, '<wbr>$1').replace(/=/g, '=<wbr>') + '</span>')
  .replace(/\*([^*]+)\*/g, '<b>$1</b>');
// תצוגה כהה: העדפה אישית של המנהל, נשמרת בדפדפן
const applyWaDark = on => { $('#waDark').checked = on; $('#waStage').classList.toggle('dark', on); };
try { applyWaDark(localStorage.getItem('adminWaDark') === '1'); } catch (e) {}
$('#waDark').onchange = e => {
  applyWaDark(e.target.checked);
  try { localStorage.setItem('adminWaDark', e.target.checked ? '1' : '0'); } catch (e2) {}
};
// תמונת תצוגת הקישור: shImgData = תמונה חדשה שנבחרה (dataURL), shImgDirty = עוד לא הועלתה, shImgSaved = יש תמונה שמורה בשרת (img/share.jpg). בלי תמונה שמורה מוצגת תמונת ברירת המחדל
let shImgData = '', shImgDirty = false, shImgSaved = false, shImgChecked = false;
// ---- עורך נוסח הדף (Quill). נטען רק כשפותחים את לשונית הנוסחים. העיצוב נשמר בתוך הטקסט (style) ומנוקה ב-sanitizeHtml לפני שמירה ותצוגה ----
let quill = null, quillP = null, pendingPage = null, pendingDefault = false, defaultSnap = null; // defaultSnap: תוכן העורך כשהוא עדיין ברירת המחדל שלא נערכה
// תמונת נוסח הדף ({תמונה}): pgImgData = נבחרה ועוד לא נשמרה, pgImgSaved = קיים בשרת img/invitation.jpg
let pgImgData = '', pgImgSaved = false;
const PAGE_TOKEN = /\{\s*תמונה\s*\}/;
document.querySelectorAll('#tplTb [data-icon]').forEach(el => { el.innerHTML = iconSvg(el.dataset.icon, 19); });
// הפס שמתחת לאות A מציג את הצבע הנוכחי
const colorBar = () => { $('#fColor').parentElement.style.setProperty('--c', $('#fColor').value); };
colorBar();
// כפתור הגופן: שם הגופן ודוגמת אותיות באותו גופן. ריק כשבבחירה כמה גופנים
const fontLabel = name => {
  const [sample, n] = $('#fFontBtn').children;
  n.textContent = name; sample.textContent = name ? 'אבג' : '';
  sample.style.fontFamily = name ? "'" + name + "', sans-serif" : '';
  ensureFonts([name]);
};
fontLabel('Varela Round');
function loadCss(href) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l); }
function ensureQuill() {
  if (quillP) return quillP;
  loadCss('https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css');
  quillP = loadScript('https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js').then(() => {
    const A = n => Quill.import('attributors/style/' + n);
    const Size = A('size'); Size.whitelist = ['0.9em', '1.3em', '1.7em', '2.2em'];
    const Font = A('font'); Font.whitelist = FONT_WHITELIST;
    const Align = A('align'); Align.whitelist = ['left', 'right', 'center', 'justify']; // כברירת מחדל Quill לא מכיר 'left' (הוא ברירת המחדל בשפות משמאל לימין)
    const Dir = A('direction'); Dir.whitelist = ['rtl', 'ltr'];
    [Align, Dir, A('color'), A('background'), Size, Font].forEach(a => Quill.register(a, true));
    quill = new Quill('#tplEd', { theme: 'snow', modules: { toolbar: false }, formats: ['bold', 'italic', 'underline', 'color', 'background', 'size', 'font', 'align', 'direction', 'link'] });
    quill.root.setAttribute('dir', 'rtl');
    if (pendingPage != null) { setEd(pendingPage, pendingDefault); pendingPage = null; }
    quill.on('text-change', (d, o, src) => { if (src !== 'silent') textPreview(); });
    // סרגל עיצוב משלנו, בעברית. הכפתורים לא גונבים את הסימון מהתיבה, והבחירה האחרונה נשמרת לשדות הבחירה
    let last = null;
    // בורר גופנים עם חיפוש: כל גופני Google Fonts שיש בהם עברית. בקשה אחת קלה (רק אותיות הדוגמה) כדי להציג כל גופן בצורתו, והגופן המלא נטען רק כשבוחרים אותו
    loadCss(fontsUrl(HEB_FONTS, 'אבגדהוזחטיכלמנסעפצקרשתךםןףץ ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'));
    // שמות בעברית לחיפוש (בנוסף לשם הלועזי). משפחת Rubik כולה: "רוביק"
    const ALIAS = { 'Heebo': 'היבו הייבו', 'Assistant': 'אסיסטנט', 'Rubik': 'רוביק', 'Varela Round': 'וארלה ורלה ראונד ברירת מחדל', 'Secular One': 'סקולר', 'Frank Ruhl Libre': 'פרנק רוהל ריהל', 'David Libre': 'דוד דויד', 'Suez One': 'סואץ', 'Alef': 'אלף', 'Miriam Libre': 'מרים', 'Noto Sans Hebrew': 'נוטו סאנס', 'Noto Serif Hebrew': 'נוטו סריף', 'IBM Plex Sans Hebrew': 'פלקס', 'Open Sans': 'אופן סאנס', 'Arimo': 'אריימו', 'Tinos': 'טינוס', 'Karantina': 'קרנטינה', 'Amatic SC': 'אמטיק', 'Bellefair': 'בלפייר', 'Bona Nova': 'בונה נובה', 'Bona Nova SC': 'בונה נובה', 'Cardo': 'קרדו', 'Fredoka': 'פרדוקה', 'Gveret Levin': 'גברת לוין כתב יד', 'Libertinus Serif': 'ליברטינוס', 'Lunasima': 'לונסימה', 'M PLUS 1p': 'אם פלוס', 'M PLUS Rounded 1c': 'אם פלוס', 'Noto Rashi Hebrew': 'רשי רש"י', 'Playpen Sans Hebrew': 'פלייפן כתב יד', 'Solitreo': 'סוליטריאו כתב יד', 'Google Sans': 'גוגל סאנס', 'Cousine': 'קוזין', 'Cascadia Code': 'קסקדיה', 'Cascadia Mono': 'קסקדיה', 'Handjet': 'האנדג\'ט', 'Arial': 'אריאל' };
    const aliasOf = n => ALIAS[n] || (n.startsWith('Rubik') ? 'רוביק' : '');
    const DEF = 'Varela Round';
    comboInit($('.combo'), {
      items: [{ v: '', label: 'אבג', sub: 'Varela Round (ברירת מחדל)', hint: aliasOf(DEF), style: "font-family:'Varela Round', sans-serif" }]
        .concat(FONT_WHITELIST.filter(n => n !== DEF).map(n => ({ v: n, label: 'אבג', sub: n, hint: aliasOf(n), style: "font-family:'" + n + "', sans-serif" }))),
      // פתיחה: שם הגופן הנוכחי בתיבת החיפוש, והוא מואר ברשימה
      onOpen: () => { const f = last ? quill.getFormat(last) : quill.getFormat(); return { query: f.font || DEF, value: f.font && f.font !== DEF ? f.font : '' }; },
      onPick: v => { if (v) ensureFonts([v]); fmt('font', v); }
    });
    $('#fUndo').onclick = () => { quill.focus(); quill.history.undo(); };
    $('#fRedo').onclick = () => { quill.focus(); quill.history.redo(); };
    const syncUndo = () => { $('#fUndo').disabled = !quill.history.stack.undo.length; $('#fRedo').disabled = !quill.history.stack.redo.length; };
    window.syncUndo = syncUndo;
    quill.on('editor-change', syncUndo);
    quill.on('text-change', syncSave);
    const fmt = (n, v) => { quill.focus(); if (last) quill.setSelection(last); quill.format(n, v || false, 'user'); sync(); };
    const sync = () => {
      const f = quill.getFormat();
      $('#fB').classList.toggle('on', !!f.bold); $('#fI').classList.toggle('on', !!f.italic); $('#fU').classList.toggle('on', !!f.underline);
      const hex = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('') : (/^#[0-9a-f]{6}$/i.test(c || '') ? c : null); };
      $('#fColor').value = hex(f.color) || hex(getComputedStyle(quill.root).color) || '#000000'; // בלי צבע מפורש: צבע הטקסט הרגיל
      colorBar();
      $('#fLink').classList.toggle('on', !!f.link);
      // האם בבחירה יש כמה ערכים שונים של אותו עיצוב
      const sel = quill.getSelection() || last, mixedSet = {};
      if (sel && sel.length) {
        const seen = { color: new Set(), size: new Set(), font: new Set() };
        quill.getContents(sel.index, sel.length).ops.forEach(o => { if (typeof o.insert === 'string' && o.insert !== '\n') for (const k in seen) seen[k].add((o.attributes || {})[k] || ''); });
        for (const k in seen) mixedSet[k] = seen[k].size > 1;
      }
      $('#fColor').parentElement.classList.toggle('mixed', !!mixedSet.color);
      $('#fSize').value = mixedSet.size ? '__m' : (f.size || '');
      fontLabel(mixedSet.font ? '' : (f.font || 'Varela Round'));
      // יישור הוא תכונה של פסקה: נדלק רק אם כל הפסקאות הנבחרות באותו יישור (בלי יישור מפורש = מרכז)
      const aligns = new Set(sel ? quill.getLines(sel.index, sel.length || 1).map(l => l.formats().align || 'center') : ['center']);
      const al = aligns.size === 1 ? [...aligns][0] : null;
      document.querySelectorAll('#tplTb [data-a]').forEach(b => b.classList.toggle('on', al === b.dataset.a));
      // כיוון כתיבה: תכונה של פסקה, בלי כיוון מפורש = ימין לשמאל (כיוון העורך)
      const dirs = new Set(sel ? quill.getLines(sel.index, sel.length || 1).map(l => l.formats().direction || 'rtl') : ['rtl']);
      const dr = dirs.size === 1 ? [...dirs][0] : null;
      document.querySelectorAll('#tplTb [data-d]').forEach(b => b.classList.toggle('on', dr === b.dataset.d));
    };
    quill.on('selection-change', r => { if (r) { last = r; sync(); } });
    $('#fColor').parentElement.classList.add('mixed'); // עוד אין סמן בטקסט: ריבוע ריק במקום ערך ברירת המחדל, עד שהסמן נכנס לטקסט
    quill.on('text-change', sync);
    document.querySelectorAll('#tplTb button').forEach(b => b.onmousedown = e => e.preventDefault());
    document.querySelectorAll('#tplTb [data-f]').forEach(b => b.onclick = () => fmt(b.dataset.f, !quill.getFormat()[b.dataset.f]));
    document.querySelectorAll('#tplTb [data-d]').forEach(b => b.onclick = () => fmt('direction', b.dataset.d === 'rtl' ? false : 'ltr'));
    document.querySelectorAll('#tplTb [data-a]').forEach(b => b.onclick = () => fmt('align', b.dataset.a === 'center' ? false : b.dataset.a));
    $('#fSize').onchange = e => fmt('size', e.target.value);
    $('#fColor').oninput = colorBar;
    $('#fColor').onchange = e => fmt('color', e.target.value);
    $('#fClean').onclick = () => { quill.focus(); if (last) quill.setSelection(last); const r = quill.getSelection(); if (r) quill.removeFormat(r.index, r.length, 'user'); sync(); };
    $('#fLink').onclick = async () => {
      quill.focus(); if (last) quill.setSelection(last);
      const r = quill.getSelection();
      if (!r || !r.length) return warnDlg('בחרו קודם את הטקסט שיהפוך לקישור', { cancel: false, ok: 'הבנתי' });
      const cur = quill.getFormat(r).link || '';
      const u = await promptDlg({ title: 'קישור', text: 'בחרו סוג והקלידו או הדביקו את הכתובת. שדה ריק מסיר את הקישור.', value: cur, placeholder: 'example.com', dir: 'ltr',
        prefixes: ['http://', 'https://', 'mailto:', 'sms:', 'tel:'], defaultPrefix: 'https://', // סדר אלפביתי, וברירת המחדל https
        validate: v => {
          if (!v) return '';
          if (/\s/.test(v)) return 'הכתובת לא יכולה להכיל רווחים';
          if (/^tel:|^sms:/.test(v)) return /^(tel|sms):\+?[\d()-]{3,}$/.test(v) ? '' : 'מספר טלפון: ספרות, ובתחילה אפשר +';
          if (/^mailto:/.test(v)) return /^mailto:[^@]+@[^@]+\.[^@]+$/.test(v) ? '' : 'כתובת מייל לא תקינה';
          return /^https?:\/\/[^/.]+\.[^/]+/.test(v) ? '' : 'כתובת אתר לא תקינה (למשל example.com)';
        } });
      if (u === null) return;
      quill.setSelection(r); quill.format('link', u || false, 'user'); sync();
    };
    const ins = t => { quill.focus(); const r = quill.getSelection(true); quill.insertText(r.index, t, 'user'); quill.setSelection(r.index + t.length); };
    const forms = async () => {
      const v = await promptDlg({ title: 'צורות פנייה', text: 'יש לכתוב את המילה בארבע ההטיות.\n(הצורה המתאימה תופיע בהזמנה בהתאם לבחירתכם בשדה "נוסח הפניה" שבלשוניות שליחת הזמנות והוספת אנשי קשר).', ok: 'הוספה',
        fields: [{ label: 'יחיד', placeholder: 'היקר' }, { label: 'יחידה', placeholder: 'היקרה' }, { label: 'רבים', placeholder: 'היקרים' }, { label: 'רבות', placeholder: 'היקרות' }],
        validate: a => a.every(Boolean) ? '' : 'יש למלא את כל ארבע ההטיות' });
      if (v !== null) { if (last) quill.setSelection(last); ins('{' + v.join('|') + '}'); }
    };
    $('#fIns').onchange = e => { const v = e.target.value; e.target.value = ''; if (v === '__forms') forms(); else if (v) { if (last) quill.setSelection(last); ins(v); } };
    $('#fPic').onclick = () => $('#fPicFile').click();
    $('#fPicFile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      const out = $('#tplMsgOut');
      try { pgImgData = await fitImage(f); } catch (err) { out.textContent = '⚠️ לא ניתן לקרוא את הקובץ'; return; }
      if (!PAGE_TOKEN.test(quill.getText())) { if (last) quill.setSelection(last); ins('{תמונה}'); }
      out.textContent = 'התמונה תועלה בשמירה';
      textPreview();
    };
  });
  return quillP;
}
// isDefault: זה נוסח ברירת המחדל (לא נשמר בגיליון). ברירת המחדל היא טקסט התחלתי לעריכה בלבד: אי אפשר לשמור אותה כמו שהיא, וגם לא נוסח ריק
function setEd(html, isDefault) { ensureFonts(fontsInHtml(html)); quill.setContents(quill.clipboard.convert({ html }), 'silent'); quill.history.clear(); if (window.syncUndo) window.syncUndo(); defaultSnap = isDefault ? quill.root.innerHTML : null; syncSave(); }
// הודעת הוואטסאפ: ברירת המחדל היא טקסט התחלתי לעריכה בלבד, ואי אפשר לשמור אותה כמו שהיא או ריקה
let msgDefault = false;
const WA_BLOCK = 'יש לכתוב או לערוך את הודעת הוואטסאפ לפני השמירה';
const WA_REASONS = ['יש לכתוב או לערוך את הודעת הוואטסאפ לפני השמירה', 'יש למלא כותרת ראשית', 'יש למלא כותרת משנית', 'יש להעלות תמונת תצוגה שונה מברירת המחדל'];
function waReason() {
  const v = $('#tplMsg').value;
  if (!v.trim() || (msgDefault && v === DEFAULT_MESSAGE)) return WA_REASONS[0];
  if (!$('#shTitle').value.trim()) return WA_REASONS[1];
  if (!$('#shDesc').value.trim()) return WA_REASONS[2];
  if (shImgChecked && !shImgSaved && !shImgDirty) return WA_REASONS[3];
  return '';
}
function syncWaSave() {
  const why = waReason();
  $('#waSave').disabled = !!why;
  const out = $('#waMsgOut');
  if (why) out.textContent = why; else if (WA_REASONS.includes(out.textContent)) out.textContent = '';
}
['#tplMsg', '#shTitle', '#shDesc'].forEach(id => $(id).addEventListener('input', syncWaSave));
const SAVE_BLOCK = 'יש לכתוב או לערוך את נוסח ההזמנה לפני השמירה';
function syncSave() {
  const bad = !!quill && (!quill.getText().trim() || (defaultSnap !== null && quill.root.innerHTML === defaultSnap));
  $('#tplSave').disabled = bad;
  const out = $('#tplMsgOut');
  if (bad) out.textContent = SAVE_BLOCK; else if (out.textContent === SAVE_BLOCK) out.textContent = '';
}
function setPageEditor(page) {
  const html = page || DEFAULT_PAGE;
  if (quill) setEd(html, !page); else { pendingPage = html; pendingDefault = !page; ensureQuill().then(textPreview); }
}
const pageVal = () => {
  if (!quill) return pendingPage != null ? sanitizeHtml(pendingPage) : (settings && settings.page) || '';
  return quill.getText().trim() ? sanitizeHtml(quill.root.innerHTML) : '';
};
function textPreview() {
  // אורח לדוגמה, אותו אחד בהודעת הוואטסאפ ובדף ההזמנה, גם כשהרשימה ריקה
  const sample = { display: 'אבי', first: 'אבי', last: 'כהן', form: 'יחיד', id: 'example' };
  // תצוגת הדף היא דף ההזמנה האמיתי, בתוך iframe, עם הנוסח שעדיין לא נשמר
  const holder = $('#tplPrevPage');
  if (!holder.querySelector('iframe')) {
    const f = document.createElement('iframe');
    f.id = 'tplFrame'; f.title = 'תצוגה מקדימה של דף ההזמנה';
    f.scrolling = 'no';
    f.style.cssText = 'width:100%;height:600px;border:0;border-radius:10px;background:#fff;display:block';
    f.src = ROOT + 'events/' + EVENT + '/?sample=1';
    holder.replaceChildren(f);
  } else sendTpl();
  // בועת וואטסאפ: כרטיס תצוגת הקישור (תמונה, כותרת ותיאור) ומתחתיו נוסח ההודעה
  const sh = { title: $('#shTitle').value, description: $('#shDesc').value };
  // אותו כלל כמו בבנייה: התמונה שהועלתה לאירוע, ואם אין אז תמונת ברירת המחדל
  const imgSrc = shImgData || (shImgSaved ? EVENT_DIR + 'img/share.jpg' : ROOT + 'events/_default/share.jpg');
  const msg = fillTemplate($('#tplMsg').value, Object.assign(guestVars(sample), { 'קישור': link(sample) }));
  // כרטיס תצוגת קישור: בוואטסאפ הוא נבנה מהקישור הראשון בהודעה, ולכן מוצג רק כשהקישור הראשון הוא קישור ההזמנה, ושם האתר בו נגזר ממנו. בלי תמונה מוגדרת מוצגת תמונת ברירת המחדל
  const inviteLink = link(sample);
  const firstUrl = (msg.match(/https?:\/\/[^\s]+/) || [])[0];
  const showCard = !!firstUrl && firstUrl.startsWith(inviteLink);
  let host = '';
  try { host = new URL(inviteLink).host; } catch (e) {}
  $('#waPrev').innerHTML = (!showCard ? '' :
    '<div class="card">' + (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="">' : '') +
    '<div><b dir="auto">' + esc(sh.title || 'הזמנה') + '</b>' + String(sh.description || '').split('\n').map(p => '<span dir="auto">' + (esc(p) || '<br>') + '</span>').join('') + '<small dir="auto">' + esc(host) + iconSvg('link', 18) + '</small></div></div>') +
    '<div class="txt">' + msg.split('\n').map(p => '<div dir="auto">' + (waFormat(esc(p)) || '<br>') + '</div>').join('') + '</div>'; // כל פסקה (ירידת שורה) מקבלת כיוון לפי האות הראשונה שבה, כמו בוואטסאפ
}
function sendTpl() {
  const f = $('#tplFrame');
  if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'tpl', page: pageVal(), image: pgImgData, shuttles: shuttleDefs.map(x => ({ name: x.name })) }, location.origin);
}
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data) return;
  if (e.data.type === 'tpl-ready') sendTpl();
  // גובה הדף בתוך המסגרת, כדי שלא תהיה בה גלילה משלה
  if (e.data.type === 'tpl-height' && $('#tplFrame')) $('#tplFrame').style.height = Math.ceil(e.data.h) + 'px';
});
function fillTextTab() {
  $('#textTab').hidden = !settings;
  if (!settings) return;
  setPageEditor(settings.page); $('#tplMsg').value = settings.message || DEFAULT_MESSAGE; msgDefault = !settings.message; syncWaSave();
  const ss = settings.share || {};
  document.title = 'ניהול הזמנות - ' + (ss.title || EVENT);
  $('#shTitle').value = ss.title || ''; // בלי ערך ברירת מחדל: אירוע חדש מתחיל עם שדות ריקים
  $('#shDesc').value = ss.description || '';
  // יש תמונה שמורה אם הקובץ img/share.jpg קיים (נכתב בהעלאה)
  shImgSaved = false;
  const imgCheck = CONFIG.API_URL ? fetch(EVENT_DIR + 'img/share.jpg', { method: 'HEAD' }).then(r => r.ok) : Promise.resolve(!!localStorage.getItem('mockShareImage')); // בדמו אין קובץ בשרת
  imgCheck.catch(() => false).then(ok => { shImgSaved = ok; shImgChecked = true; syncShImg(); textPreview(); render(); });
  syncShImg();
  pgImgData = ''; pgImgSaved = false;
  const pgCheck = CONFIG.API_URL ? fetch(EVENT_DIR + 'img/invitation.jpg', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok) : Promise.resolve(!!localStorage.getItem('mockPageImage'));
  pgCheck.catch(() => false).then(ok => { pgImgSaved = ok; });
}
// תמונה שנבחרה מוקטנת ונשמרת כ-JPEG: קודם יורדת האיכות, עד שהקובץ קטן מספיק להעלאה.
// box = [רוחב, גובה]: מידה קבועה עם חיתוך למרכז (תמונת התצוגה). בלי box: רוחב 1200 לכל היותר בלי חיתוך, ואם צריך גם הרוחב קטן (תמונת הנוסח)
function fitImage(file, box) {
  return new Promise((ok, bad) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), minQ = box ? .4 : .55;
      let w = box ? box[0] : Math.min(1200, im.width), q = .85, d;
      for (;;) {
        c.width = w; c.height = box ? box[1] : Math.round(im.height * w / im.width);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        const s = Math.max(c.width / im.width, c.height / im.height), iw = im.width * s, ih = im.height * s;
        x.drawImage(im, (c.width - iw) / 2, (c.height - ih) / 2, iw, ih);
        d = c.toDataURL('image/jpeg', q);
        if (d.length <= 520000) break;
        if (q > minQ) q -= .1; else if (!box) w = Math.round(w * .85); else break;
      }
      URL.revokeObjectURL(url); ok(d);
    };
    im.onerror = () => { URL.revokeObjectURL(url); bad(new Error('image')); };
    im.src = url;
  });
}
// שני כפתורים לפי המצב: "ביטול" כשנבחרה תמונה חדשה שעוד לא נשמרה (חוזרת התמונה הקודמת, בלי אזהרה), ו"מחיקת תמונה" כשיש תמונה שמורה בשרת
$('#shImgBtn').insertAdjacentHTML('afterend',
  btnHtml({ label: 'ביטול', role: 'cancel', attrs: 'id="shImgUndo" hidden' }) +
  btnHtml({ label: 'מחיקת תמונה', role: 'clear', icon: 'trash', attrs: 'id="shImgDel" hidden' }));
const syncShImg = () => {
  $('#shImgUndo').hidden = !shImgDirty;
  $('#shImgDel').hidden = shImgDirty || !shImgSaved;
  syncWaSave();
};
$('#shImgUndo').onclick = () => {
  shImgData = ''; shImgDirty = false; $('#shImgMsg').textContent = '';
  syncShImg(); textPreview();
};
$('#shImgDel').onclick = async () => {
  if (!(await warnDlg('התמונה תימחק מהאתר, ובמקומה תוצג תמונת ברירת המחדל. הודעות שכבר נשלחו עשויות להמשיך להציג את התמונה הישנה.', { ok: 'מחיקה' }))) return;
  const m = $('#shImgMsg'); m.textContent = 'מוחק…';
  try {
    const r = await call('deleteShareImage', {});
    if (!r.ok) throw new Error(r.error);
    if (r.image === 'no_token') { m.textContent = '⚠️ המחיקה לא בוצעה: חסרה הגדרה בשרת (טוקן עם הרשאת כתיבה לקבצים, ושם האירוע)'; return; }
    if (r.image === 'failed') { m.textContent = '⚠️ המחיקה נכשלה'; return; }
    shImgSaved = false; shImgData = '';
    m.textContent = '';
    syncShImg(); textPreview(); render();
  } catch (err) { m.textContent = '⚠️ המחיקה נכשלה'; }
};
$('#shImgBtn').onclick = () => $('#shImgFile').click();
$('#shImgFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { shImgData = await fitImage(f, [1200, 630]); shImgDirty = true; $('#shImgMsg').textContent = 'התמונה תוחלף בשמירה'; syncShImg(); textPreview(); }
  catch (err) { $('#shImgMsg').textContent = '⚠️ לא ניתן לקרוא את הקובץ'; }
};
$('#tplMsg').oninput = $('#shTitle').oninput = $('#shDesc').oninput = textPreview;
// שתי שמירות נפרדות: נוסח דף ההזמנה, והודעת הוואטסאפ (עם כותרת, תיאור ותמונת התצוגה). השרת שומר את שני הנוסחים יחד, ולכן כל שמירה שולחת גם את הנוסח השני כפי שהוא שמור
$('#tplSave').onclick = async () => {
  const out = $('#tplMsgOut'); out.textContent = 'שומר…';
  try {
    const page = pageVal();
    const used = PAGE_TOKEN.test(quill ? quill.getText() : page);
    const data = { page, message: settings.message || '' };
    if (used && pgImgData) data.pageImage = pgImgData.split(',')[1];
    // תמונה שמורה שאינה בנוסח לא נמחקת בשקט: שואלים
    else if (!used && pgImgSaved && await warnDlg('התמונה השמורה לא מופיעה בנוסח, ולכן לא תוצג. למחוק אותה מהאתר?', { ok: 'מחיקה', cancel: 'השארה' })) data.deletePageImage = true;
    const r = await call('saveSettings', data);
    if (!r.ok) throw new Error(r.error);
    settings.page = page;
    render(); // כפתורי השליחה לפי הנוסח החדש
    let msg = used && !pgImgData && !pgImgSaved ? '✔ נשמר, אבל לא הועלתה תמונה ל-{תמונה}' : '✔ נשמר';
    if (data.pageImage) {
      if (r.pageImage === 'uploaded') { pgImgData = ''; pgImgSaved = true; msg = CONFIG.API_URL ? '✔ נשמר. התמונה מתעדכנת באתר תוך דקה או שתיים' : '✔ נשמר'; }
      else msg = '⚠️ הנוסח נשמר, אבל התמונה לא הועלתה' + (r.pageImage ? '' : ' (יש לעדכן את השרת)');
    }
    if (data.deletePageImage) { if (r.pageImage === 'deleted') pgImgSaved = false; else msg = '⚠️ הנוסח נשמר, אבל התמונה לא נמחקה'; }
    out.textContent = msg;
  } catch (e) { out.textContent = '⚠️ השמירה נכשלה'; }
};
$('#waSave').onclick = async () => {
  const out = $('#waMsgOut'); out.textContent = 'שומר…';
  try {
    const message = $('#tplMsg').value;
    const r = await call('saveSettings', { page: settings.page || '', message, shareTitle: $('#shTitle').value, shareDescription: $('#shDesc').value, shareImage: shImgDirty ? shImgData.split(',')[1] : '' });
    if (!r.ok) throw new Error(r.error);
    settings.message = message; msgDefault = false; settings.share = { title: $('#shTitle').value, description: $('#shDesc').value };
    const imgMsg = r.image === 'uploaded' ? '✔ נשמר. התמונה והתצוגה מתעדכנות באתר תוך דקה או שתיים'
      : r.image === 'no_token' ? '✔ נשמר, אבל התמונה לא הועלתה: חסרה הגדרה בשרת (טוקן עם הרשאת כתיבה לקבצים, ושם האירוע)'
      : r.image === 'too_big' ? '✔ נשמר, אבל התמונה גדולה מדי'
      : r.image === 'bad_image' || r.image === 'failed' ? '✔ נשמר, אבל העלאת התמונה נכשלה' : '';
    if (r.image === 'uploaded') { shImgDirty = false; shImgSaved = true; $('#shImgMsg').textContent = ''; syncShImg(); }
    render(); // כפתורי השליחה לפי ההודעה, הכותרות והתמונה שנשמרו
    out.textContent = imgMsg || (r.build === 'started' ? '✔ נשמר. תצוגת הקישור מתעדכנת, תוך כדקה'
      : r.build === 'no_token' ? '✔ נשמר. עדכון תצוגת הקישור באתר ידרוש הפעלת בנייה (עדיין לא הוגדר טוקן)'
      : r.build === 'failed' ? '✔ נשמר, אבל הפעלת הבנייה נכשלה. בדקו את הטוקן' : '✔ נשמר');
  } catch (e) { out.textContent = '⚠️ השמירה נכשלה'; }
};
