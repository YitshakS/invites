// רכיבים של דף הניהול בלבד (ההתנהגות של הרכיבים שב-admin.css). נטען מ-admin.html לפני הסקריפט הראשי.

// מעבר בין לשוניות: הכפתור הפעיל מקבל btn-save, ורק הלוח שלו גלוי.
// rowSel = שורת הכפתורים, attr = שם התכונה data-* שבכפתורים, prefix + שם = מזהה הלוח, onShow(שם) = מה לעשות אחרי המעבר
function bindTabs(rowSel, attr, prefix, names, onShow) {
  const btns = document.querySelectorAll(rowSel + ' [data-' + attr + ']');
  btns.forEach(b => b.onclick = () => {
    const name = b.dataset[attr];
    btns.forEach(x => x.classList.toggle('btn-save', x === b));
    names.forEach(n => { document.querySelector(prefix + n).hidden = n !== name; });
    onShow(name);
  });
}

// בלוקים שאפשר להסתיר ולהציג (.fold): יוצר את כפתור הסתר/הצג, והבחירה נשמרת בדפדפן לפי data-fold. onToggle נקרא אחרי כל לחיצה
function initFolds(onToggle) {
  document.querySelectorAll('.fold').forEach(box => {
    const key = box.dataset.fold, body = box.querySelector('.fold-body'), btn = document.createElement('button');
    btn.type = 'button';
    box.querySelector('.phead').append(btn);
    let hid = false;
    try { hid = localStorage.getItem(key) === '1'; } catch (e) {}
    const apply = () => { body.hidden = hid; btn.textContent = hid ? 'הצג' : 'הסתר'; };
    btn.onclick = () => {
      hid = !hid;
      try { localStorage.setItem(key, hid ? '1' : '0'); } catch (e) {}
      apply(); if (onToggle) onToggle();
    };
    apply();
  });
}

// חלון אזהרה אחיד לכל האפליקציה (המבנה ב-admin.html: #discardDlg). מחזיר Promise: true באישור, false בביטול.
// opts.ok = כיתוב כפתור האישור (ברירת מחדל "מחיקה"), opts.cancel === false = הודעה בלבד עם כפתור אישור
let warnResolve = null;
function warnDlg(info, opts) {
  opts = opts || {};
  const $ = s => document.querySelector(s);
  return new Promise(res => {
    $('#discardText').textContent = 'אזהרה:'; $('#discardInfo').textContent = info;
    $('#discardOk').textContent = opts.ok || 'מחיקה';
    $('#discardOk').className = opts.cancel === false ? 'btn-save' : 'btn-danger';
    $('#discardCancel').hidden = opts.cancel === false;
    const cl = $('#discardCancel'); cl.dataset.label = cl.dataset.label || cl.innerHTML;
    if (typeof opts.cancel === 'string') cl.textContent = opts.cancel; else cl.innerHTML = cl.dataset.label;
    warnResolve = res; $('#discardDlg').hidden = false;
  });
}
function closeWarn(v) {
  document.querySelector('#discardDlg').hidden = true;
  const r = warnResolve; warnResolve = null;
  if (r) r(v);
}
document.querySelector('#discardCancel').onclick = () => closeWarn(false);
document.querySelector('#discardOk').onclick = () => closeWarn(true);

// חלון עם שדה הקלדה (המבנה ב-admin.html: #promptDlg). מחליף את prompt של הדפדפן. מחזיר Promise: הטקסט באישור, null בביטול.
// o: title, text (הסבר מתחת לכותרת), value (ערך התחלתי), placeholder, ok (כיתוב האישור, ברירת מחדל "אישור"), dir ('ltr' לכתובות),
// prefixes (רשימת תחיליות לבחירה לפני השדה, למשל ['https://', 'tel:']: הערך המוחזר הוא התחילית + הטקסט, ושדה ריק מחזיר ''), defaultPrefix (התחילית שנבחרת כברירת מחדל, אחרת הראשונה),
// fields (רשימת {label, placeholder}: במקום שדה אחד מוצגות כמה תיבות עם כותרת, והערך המוחזר הוא מערך הטקסטים; validate מקבל את המערך),
// validate(v) => הודעת שגיאה (החלון נשאר פתוח) או '' אם תקין. Enter מאשר, Escape מבטל.
// ערך שמוקלד או מודבק בשדה וכבר מתחיל באחת התחיליות מעביר אותה לרשימה ומשאיר בשדה רק את ההמשך.
let promptResolve = null, promptValidate = null, promptPrefixes = null, promptMulti = false;
function promptDlg(o) {
  o = o || {};
  const $ = s => document.querySelector(s);
  return new Promise(res => {
    $('#promptTitle').textContent = o.title || '';
    $('#promptText').textContent = o.text || ''; $('#promptText').hidden = !o.text;
    const inp = $('#promptInput'), sel = $('#promptPre');
    promptPrefixes = o.prefixes || null;
    sel.hidden = !promptPrefixes;
    sel.innerHTML = (promptPrefixes || []).map(x => '<option value="' + x + '">' + x + '</option>').join('');
    promptMulti = !!o.fields;
    $('#promptRow').hidden = promptMulti; $('#promptFields').hidden = !promptMulti;
    $('#promptFields').innerHTML = (o.fields || []).map(f => '<label>' + f.label + '<input type="text" autocomplete="off" placeholder="' + (f.placeholder || '') + '"></label>').join('');
    inp.value = o.value || ''; inp.placeholder = o.placeholder || ''; inp.dir = o.dir || 'rtl';
    $('#promptRow').classList.toggle('ltr', !!promptPrefixes);
    if (promptPrefixes) { if (o.defaultPrefix) sel.value = o.defaultPrefix; splitPrefix(); }
    $('#promptMsg').hidden = true;
    $('#promptOk').textContent = o.ok || 'אישור';
    promptResolve = res; promptValidate = o.validate || null;
    $('#promptDlg').hidden = false;
    const first = promptMulti ? $('#promptFields input') : inp;
    first.focus(); first.select();
  });
}
function splitPrefix() {
  if (!promptPrefixes) return;
  const inp = document.querySelector('#promptInput'), sel = document.querySelector('#promptPre');
  const low = inp.value.trimStart().toLowerCase();
  const hit = promptPrefixes.find(x => low.startsWith(x));
  if (hit) { sel.value = hit; inp.value = inp.value.trimStart().slice(hit.length); }
}
function closePrompt(accept) {
  const inp = document.querySelector('#promptInput'), sel = document.querySelector('#promptPre');
  let v = promptMulti ? [...document.querySelectorAll('#promptFields input')].map(i => i.value.trim()) : inp.value.trim();
  if (!promptMulti && promptPrefixes && v) v = sel.value + v;
  if (accept && promptValidate) {
    const err = promptValidate(v);
    if (err) { const m = document.querySelector('#promptMsg'); m.textContent = err; m.hidden = false; (promptMulti ? document.querySelector('#promptFields input') : inp).focus(); return; }
  }
  document.querySelector('#promptDlg').hidden = true;
  const r = promptResolve; promptResolve = null; promptValidate = null; promptPrefixes = null;
  if (r) r(accept ? v : null);
}
document.querySelector('#promptOk').onclick = () => closePrompt(true);
document.querySelector('#promptCancel').onclick = () => closePrompt(false);
document.querySelector('#promptInput').oninput = splitPrefix;
document.querySelector('#promptDlg .modal').onkeydown = e => {
  if (e.target.tagName !== 'INPUT') return;
  if (e.key === 'Enter') { e.preventDefault(); closePrompt(true); }
  else if (e.key === 'Escape') { e.preventDefault(); closePrompt(false); }
};
