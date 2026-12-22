// לוח הניהול: טבלה, מסננים ועריכה
// ---------- טבלה: כותרות ומסננים ----------
function tableValues() {
  return [...new Set(guests.map(g => String(g.table || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he', { numeric: true }));
}

function filterControl(c) {
  const o = (v, t) => '<option value="' + esc(v) + '">' + esc(t) + '</option>';
  if (c.type === 'delete' || c.type === 'preview') return '';
  const al = ' aria-label="סינון לפי ' + esc(c.t) + '"'; // לייבל נגיש לכל פקד סינון (בטבלה אין לייבל גלוי)
  if (c.type === 'action') return '<select' + al + ' data-f="sent">' + o('', 'הכל') + o('1', 'נשלח') + o('0', 'לא נשלח') + '</select>';
  if (c.type === 'time') return '<select' + al + ' data-f="' + c.k + '">' + o('', 'הכל') + (c.k === 'sent' ? o('1', 'נשלח') + o('0', 'לא נשלח') : o('1', 'נצפה') + o('0', 'לא נצפה')) + '</select>';
  if (c.type === 'count') return '<select' + al + ' data-f="count">' + o('', 'הכל') + o('none', 'לא הגיב') + o('zero', 'לא מגיעים') + o('some', 'מגיעים') + '</select>';
  if (c.type === 'shuttle') return '<select' + al + ' data-f="' + esc(c.k) + '">' + o('', 'הכל') + o('yes', 'נוסעים') + o('no', 'לא נוסעים') + '</select>';
  if (c.type === 'form') return '<select' + al + ' data-f="form">' + o('', 'הכל') + FORMS.map(x => o(x, x)).join('') + '</select>';
  if (c.type === 'table') return '<select' + al + ' data-f="table">' + o('', 'הכל') + tableValues().map(x => o(x, x)).join('') + '</select>';
  return '<input' + al + ' data-f="' + c.k + '" placeholder="סינון">';
}

// גובה שורת הכותרות משתנה לפי רוחב המסך, לכן שורת הסינון מוצמדת לפי הגובה האמיתי
function fixStickyTop() {
  const first = document.querySelector('#tbl thead tr:first-child');
  if (!first) return;
  const h = first.getBoundingClientRect().height;
  document.querySelectorAll('#tbl thead tr.filters th').forEach(t => { t.style.top = h + 'px'; });
}
window.addEventListener('resize', fixStickyTop);

function syncTopScroll() {
  fixStickyTop(); // גובה הכותרת תלוי ברוחב העמודות, שנקבע רק אחרי מילוי השורות
  fitTable();
}
// גובה הטבלה ממלא את המסך שנשאר (לפי החלק הנראה בפועל, כולל מקלדת וסרגל כתובות), בלי גובה מינימלי, כדי שהדף לא יחרוג מהמסך
function fitTable() {
  const tb = document.querySelector('.tablebox');
  if ($('#tab-contacts').hidden) return;
  const y = tb.getBoundingClientRect().top + window.scrollY;
  const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  tb.style.maxHeight = Math.max(0, vh - y - 16) + 'px';
}
if (window.visualViewport) window.visualViewport.addEventListener('resize', fitTable);
window.addEventListener('resize', syncTopScroll);
function buildHead() {
  const cur = Object.assign({}, filt);
  if (sort.k && !COLS.some(c => (c.sk || c.k) === sort.k)) sort = NO_SORT(); // הסעה שנמחקה או שונה שמה
  $('#tbl thead').innerHTML =
    '<tr>' + COLS.map((c, i) => {
      const st = isStick(i);
      const grip = '<span class="dh" title="גרירה להזזת העמודה" aria-label="הזזת העמודה">⋮</span>';
      const pin = i === 0 ? '<span class="pin' + (st ? ' on' : '') + '" role="button" title="' + (st ? 'ביטול נעיצת העמודה' : 'נעיצת העמודה') + '" aria-label="נעיצה">📌</span>' : '';
      // הכותרת בשורה אחת: השם מימין, והאייקונים (נעץ, מיון, גרירה) משמאלו. רק לחיצה על אייקון מבצעת פעולה
      const box = (name, icons) => '<span class="hd"><span class="tt">' + name + '</span><span class="ic">' + icons + '</span></span>';
      if (c.type === 'delete' || c.type === 'preview') return '<th class="' + (st ? 'stick' : '') + '">' + box(esc(c.t), pin + grip) + '</th>';
      const k = c.sk || c.k;
      const sa = '<span class="sa" data-s="' + esc(k) + '" role="button" title="מיון" aria-label="מיון" style="' + (sort.k === k ? '' : 'opacity:.45') + '">' + (sort.k === k ? (sort.asc ? '▲' : '▼') : '↕') + '</span>';
      return '<th class="' + (st ? 'stick' : '') + '">' + box(esc(c.t), pin + sa + grip) + '</th>';
    }).join('') + '</tr>' +
    '<tr class="filters">' + COLS.map((c, i) => '<th class="' + (isStick(i) ? 'stick' : '') + '">' + filterControl(c) + '</th>').join('') + '</tr>';
  document.querySelectorAll('#tbl .pin').forEach(el => el.onclick = () => {
    colPrefs.p = !colPrefs.p;
    saveCols(COLS.map(c => c.k));
  });
  if (window.Sortable) {
    // Sortable לא מחשב נכון מיקום בשורה מימין לשמאל, ולכן הוא רק גורר (sort:false) והמקום החדש נקבע לפי מיקום העכבר או האצבע בעת השחרור
    const row = document.querySelector('#tbl thead tr');
    const ptX = e => { const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]) || e; return t.clientX; };
    const cellAt = x => {
      let best = 0, bd = Infinity;
      [...row.children].forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const d = x < r.left ? r.left - x : x > r.right ? x - r.right : Math.abs(x - (r.left + r.right) / 2) / 1e6;
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    };
    const unmark = () => row.querySelectorAll('.dropt').forEach(c => c.classList.remove('dropt'));
    const track = e => { unmark(); row.children[cellAt(ptX(e))].classList.add('dropt'); };
    Sortable.create(row, {
      draggable: 'th', handle: '.dh', sort: false, forceFallback: true,
      scroll: document.querySelector('.tablebox'), scrollSensitivity: 60,
      onStart: () => { document.addEventListener('pointermove', track); document.addEventListener('touchmove', track); },
      onEnd: ev => {
        document.removeEventListener('pointermove', track); document.removeEventListener('touchmove', track); unmark();
        const to = cellAt(ptX(ev.originalEvent));
        if (to === ev.oldIndex) return;
        const order = COLS.map(c => c.k);
        order.splice(to, 0, order.splice(ev.oldIndex, 1)[0]);
        saveCols(order);
      }
    });
  }
  document.querySelectorAll('#tbl [data-f]').forEach(el => {
    el.value = cur[el.dataset.f] || '';
    el.addEventListener('input', () => {
      const k = el.dataset.f;
      filt[k] = el.value;
      document.querySelectorAll('#tbl [data-f="' + CSS.escape(k) + '"]').forEach(o => o.value = el.value);
      renderBody();
    });
  });
  fixStickyTop();
  document.querySelectorAll('#tbl .sa').forEach(el => el.onclick = () => {
    sort = { k: el.dataset.s, asc: sort.k === el.dataset.s ? !sort.asc : true };
    buildHead(); renderBody();
  });
}

// בלוקים שאפשר להסתיר ולהציג (סיכום והוראות), והבחירה נשמרת בדפדפן
// הקישור בהודעת "אין אנשי קשר" פותח את לשונית ההוספה
$('#clearLink').onclick = e => { e.preventDefault(); $('#clearF').click(); };
$('#emptyAddLink').onclick = e => { e.preventDefault(); document.querySelector('[data-tab="add"]').click(); };
initFolds(fitTable);
$('#resetCols').onclick = () => { colPrefs.p = true; saveCols(COLS_ALL.map(c => c.k)); };
$('#clearF').onclick = () => { filt = {}; buildHead(); renderBody(); };
$('#clearS').onclick = () => { sort = NO_SORT(); buildHead(); renderBody(); };

function passes(g) {
  for (const c of COLS) {
    const v = (filt[c.k] || '').trim();
    if (!v) continue;
    if (c.type === 'time') { if ((v === '1') !== !!g[c.k]) return false; }
    else if (c.type === 'count') {
      if (v === 'none' && replied(g)) return false;
      if (v === 'zero' && !(replied(g) && g.count === 0)) return false;
      if (v === 'some' && !(replied(g) && g.count > 0)) return false;
    }
    else if (c.type === 'shuttle') { if ((v === 'yes') !== (seatsIn(g, c.sn) > 0)) return false; }
    else if (c.type === 'form' || c.type === 'table') { if (String(g[c.k]) !== v) return false; }
    else if (!String(c.k === 'display' ? shownName(g) : (g[c.k] == null ? '' : g[c.k])).includes(v)) return false;
  }
  return true;
}

function sortKey(g) {
  const col = COLS.find(c => (c.sk || c.k) === sort.k) || COLS[0];
  const t = col.type;
  if (t === 'shuttle') return seatsIn(g, col.sn) || null;
  if (t === 'count') return replied(g) ? g.count : null;
  if (t === 'time') return g[sort.k] || null;
  if (sort.k === 'display') return shownName(g) || null;
  return String(g[sort.k] == null ? '' : g[sort.k]) || null;
}

function render() {
  const total = guests.length, sent = guests.filter(g => g.sent).length, viewed = guests.filter(g => g.viewed).length;
  const coming = guests.reduce((s, g) => s + (g.count > 0 ? g.count : 0), 0);
  const base = [['אנשי קשר', total], ['הזמנות שנשלחו', sent], ['הזמנות שנצפו', viewed], ['משתתפים', coming]].map(x => '<div><b>' + x[1] + '</b>' + x[0] + '</div>').join('');
  const shut = shuttleDefs.map(s => { const used = shuttleSeats(s.name); return '<div title="נוסעים בהסעה ' + esc(s.name) + (s.cap ? ' (' + s.cap + ' מקומות)' : '') + '"><b>' + used + '</b>נוסעים בהסעה ' + esc(s.name) + (s.cap ? '<small>(מתוך ' + s.cap + ' מקומות)</small>' : '') + '</div>'; }).join('');
  // כרטיס אחד. ההסעות מתחילות בשורה חדשה, כדי שהכותרות לא ידחסו זו את זו
  $('#stats').innerHTML = base;
  $('#stats2').hidden = !shuttleDefs.length;
  $('#stats2').innerHTML = shut;
  renderBody();
}

function renderBody() {
  const list = guests.filter(passes);
  if (sort.k) list.sort((a, b) => {
    const x = sortKey(a), y = sortKey(b), d = sort.asc ? 1 : -1;
    if (x === null) return y === null ? 0 : 1;
    if (y === null) return -1;
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'he', { numeric: true })) * d;
  });
  $('#shown').textContent = list.length === guests.length ? '' : 'מוצגים ' + list.length + ' מתוך ' + guests.length;
  const body = $('#tbl tbody');
  body.innerHTML = '';
  list.forEach(g => {
    const tr = document.createElement('tr');
    COLS.forEach((c, i) => tr.append(cell(g, c, i)));
    body.append(tr);
  });
  $('#emptyMsg').hidden = guests.length > 0;
  $('#noResults').hidden = !(list.length === 0 && guests.length > 0);
  syncTopScroll();
}

function display(g, c) {
  if (c.type === 'time') return g[c.k] ? '<span dir="ltr">' + fmt(g[c.k]).replace(' ', '<span class="gap"></span>') + '</span>' : '<span class="muted">—</span>';
  if (c.type === 'count') return replied(g) ? String(g.count) : '<span class="muted">—</span>';
  if (c.type === 'phone') return '<span dir="ltr">' + esc(g.phone) + '</span>';
  if (c.type === 'shuttle') { const v = g.shuttles && g.shuttles[c.sn]; return v === '' || v == null ? '<span class="muted">—</span>' : String(v); }
  if (c.k === 'display' && !g.display) return '<span style="color:#4a7fb5">' + esc(g.first) + '</span>';
  return g[c.k] === '' || g[c.k] == null ? '<span class="muted">—</span>' : esc(g[c.k]);
}

function cell(g, c, i) {
  const td = document.createElement('td');
  const stick = isStick(i);
  td.className = (stick ? 'stick ' : '') + (c.type === 'action' || c.type === 'delete' || c.type === 'preview' ? '' : 'cell');
  const svg = p => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  if (c.type === 'delete') {
    td.style.textAlign = 'center';
    td.innerHTML = iconBtnHtml({ icon: 'trash', label: 'מחיקת מוזמן', cls: 'danger' });
    td.firstChild.onclick = () => openDelete(g);
    return td;
  }
  if (c.type === 'preview') {
    td.style.textAlign = 'center';
    td.innerHTML = iconBtnHtml({ icon: 'eye', label: 'צפיה בהזמנה', title: 'צפיה בהזמנה (לא נרשמת כצפיה)', cls: 'info' });
    td.firstChild.onclick = () => openView(g);
    return td;
  }
  if (c.type === 'action') {
    td.innerHTML = sendBtnHtml(!!g.sent);
    td.firstChild.onclick = () => send(g);
    if (sendBlock()) { td.firstChild.disabled = true; td.firstChild.title = sendBlock(); }
    return td;
  }
  // בעמודה הצמודה: שם ארוך נחתך ב"…" (השם המלא בריחוף ובעריכה), כדי שלא יתפוס את המסך
  td.innerHTML = i === 0 ? '<span class="clip" title="' + esc(shownName(g)) + '">' + display(g, c) + '</span>' : display(g, c);
  td.onclick = () => openEdit(g, c);
  return td;
}

// ---------- דיאלוג עריכה ----------
let edit = null;
function closeEdit() { edit = null; $('#editDlg').hidden = true; }
$('#edCancel').onclick = closeEdit;
$('#edSave').onclick = () => edit && edit.save();
document.addEventListener('keydown', e => {
  if (!edit) return;
  if (e.key === 'Escape') closeEdit();
  if (e.key === 'Enter' && e.target.tagName === 'INPUT') edit.save();
});

function openEdit(g, c) {
  let input;
  if (c.type === 'form') { input = document.createElement('select'); FORMS.forEach(x => { const o = new Option(x, x); o.selected = x === g.form; input.add(o); }); }
  else if (c.type === 'table') { input = document.createElement('input'); input.value = g.table || ''; }
  else if (c.type === 'time') { input = document.createElement('input'); input.type = 'datetime-local'; input.step = 1; input.value = localInput(g[c.k]); }
  else if (c.type === 'count') { input = document.createElement('input'); input.type = 'number'; input.min = 0; input.max = 50; input.placeholder = 'ריק = לא הגיב'; input.value = replied(g) ? g.count : ''; }
  else if (c.type === 'shuttle') { input = document.createElement('input'); input.type = 'number'; input.min = 0; input.max = 50; input.placeholder = 'ריק = לא ענה, 0 = לא נוסע'; const sv = g.shuttles && g.shuttles[c.sn]; input.value = sv === '' || sv == null ? '' : sv; }
  else { input = document.createElement('input'); input.value = g[c.k] == null ? '' : g[c.k]; if (c.type === 'phone') input.type = 'tel'; }
  input.style.width = '100%';
  const msg = t => $('#edMsg').textContent = t;
  // בשדה "שם בהזמנה": אותה כותרת והערה כמו בטופס ההוספה
  $('#edTitle').innerHTML = c.k === 'display'
    ? 'שם שיופיע בהזמנה · ' + esc(shownName(g)) + '<small class="hint">(אם השדה ריק יופיע השם הפרטי)</small>'
    : esc(c.t + ' · ' + shownName(g));
  $('#edField').innerHTML = '';
  $('#edField').append(input);
  if (c.type === 'time') {
    const clr = document.createElement('button');
    clr.className = 'btn-clear'; clr.textContent = 'ניקוי התא'; clr.style.marginTop = '8px';
    clr.onclick = () => { input.value = ''; msg('התא ינוקה אחרי לחיצה על שמירה'); };
    $('#edField').append(clr);
  }
  msg('');
  $('#edSave').disabled = false;
  edit = {
    save: async () => {
      const v = input.value.trim(), now = new Date().toISOString(), f = {};
      if (c.type === 'count') {
        const n = v === '' ? null : Number(v);
        if (n !== null && (!Number.isInteger(n) || n < 0 || n > 50)) { msg('כמות לא חוקית'); return; }
        f.count = n;
      } else if (c.type === 'shuttle') {
        const n = v === '' ? '' : Number(v);
        if (n !== '' && (!Number.isInteger(n) || n < 0 || n > 50)) { msg('מספר לא חוקי'); return; }
        f.shuttles = { [c.sn]: n };
      } else if (c.type === 'time') {
        const d = v ? new Date(v) : null;
        if (d && isNaN(d)) { msg('תאריך לא חוקי'); return; }
        f[c.k] = d ? d.toISOString() : '';
      } else if (c.type === 'phone') {
        if (!digits9(v)) { msg('טלפון לא תקין'); return; }
        if (v === g.phone) { closeEdit(); return; }
        if (!(await warnDlg('שינוי הטלפון יוצר קישור חדש. הקישור הישן יפסיק לעבוד.', { ok: 'המשך' }))) return;
        f.phone = v;
      } else {
        if (c.k === 'first' && !v) { msg('לא יכול להיות ריק'); return; }
        f[c.k] = v;
      }
      $('#edSave').disabled = true; msg('שומר…');
      $('#edSave').innerHTML = '<span class="spin sm"></span>שמירה';
      const done = () => { $('#edSave').textContent = 'שמירה'; };
      let r;
      try { r = await call('update', { id: g.id, fields: f }); } catch (x) { done(); return; }
      done();
      if (!r.ok) { msg(r.error === 'duplicate' ? 'הטלפון כבר קיים' : 'שגיאה בשמירה'); $('#edSave').disabled = false; return; }
      closeEdit();
      if (f.phone) { await load(); }
      else {
        if (f.shuttles) { g.shuttles = Object.assign({}, g.shuttles, f.shuttles); delete f.shuttles; }
        Object.assign(g, f); buildHead(); render();
      }
    }
  };
  $('#editDlg').hidden = false;
  setTimeout(() => input.focus(), 0);
}
