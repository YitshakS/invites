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
