// לוח הניהול: לשוניות, כניסה והפעלה. נטען אחרון
// ---------- לשוניות ----------
bindTabs('.tabs', 'tab', '#tab-', ['contacts', 'add', 'shuttles', 'text'], name => {
  if (name === 'contacts') fitTable();
  if (name === 'text') textPreview();
});
bindTabs('.subtabs', 'sub', '#sub-', ['wa', 'page'], textPreview);

$('#enter').onclick = async () => {
  token = $('#tok').value.trim();
  try { localStorage.setItem(tokenKey(), token); } catch (e) {}
  $('#login').hidden = true; $('#boot').hidden = false;
  try { await load(); } catch (e) {}
};
$('#refresh').onclick = () => load(true).catch(() => {});

loadEvent().then(() => {
  document.title = 'ניהול הזמנות - ' + (CONFIG.title || EVENT);
  applyCols('');
  try { token = localStorage.getItem(tokenKey()) || ''; } catch (e) {}
  if (!CONFIG.API_URL) token = 'demo';
  if (token) load().catch(() => {}); else showLogin('');
}).catch(() => {
  $('#boot').hidden = true;
  $('.wrap').insertAdjacentHTML('beforeend', '<p>האירוע לא נמצא. בדקו את הכתובת (e=...).</p>');
});
