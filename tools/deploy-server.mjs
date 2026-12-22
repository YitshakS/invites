// פריסת server/Code.gs לסקריפט של כל אירוע. מעדכן את הפריסה הקיימת, ולכן כתובת ה-API (config.js) לא משתנה.
// הפריסה נוגעת בקוד בלבד, לא בנתונים שבגיליון.
//
// פעם אחת: להפעיל את Apps Script API (script.google.com/home/usersettings), להריץ: npx @google/clasp login
// ולרשום ב-server/scripts.json את מזהה הסקריפט (Project settings, Script ID) של כל אירוע.
//
// שימוש: node tools/deploy-server.mjs hana-veltzer chamda-bar-chai   (אין ברירת מחדל: רק מה שנכתב במפורש)

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'scripts.json'), 'utf8'));
const slugs = process.argv.slice(2);
if (!slugs.length) { console.error('יש לציין אירוע אחד לפחות: ' + Object.keys(scripts).join(', ')); process.exit(1); }

for (const slug of slugs) {
  const scriptId = scripts[slug];
  if (!scriptId) throw new Error(slug + ': חסר מזהה סקריפט ב-server/scripts.json');
  const config = fs.readFileSync(path.join(ROOT, 'events', slug, 'config.js'), 'utf8');
  const deploymentId = (config.match(/\/macros\/s\/([\w-]+)\/exec/) || [])[1];
  if (!deploymentId) throw new Error(slug + ': לא נמצאה כתובת API ב-config.js');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-' + slug + '-'));
  const clasp = (...args) => execFileSync('npx', ['-y', '@google/clasp@3', ...args], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
  console.log('\n=== ' + slug + ' ===');
  clasp('clone', scriptId); // מביא את הפרויקט כולל appsscript.json, שנשאר כמו שהוא
  const code = fs.readdirSync(dir).filter(f => /\.(js|gs|html)$/.test(f));
  if (code.length !== 1) throw new Error(slug + ': צפוי קובץ קוד אחד בפרויקט, נמצאו: ' + code.join(', ') + '. לא בוצע שינוי');
  fs.copyFileSync(path.join(dir, code[0]), path.join(dir, '..', 'backup-' + slug + '-' + Date.now() + '.gs.txt')); // גיבוי הקוד הקודם
  fs.copyFileSync(path.join(ROOT, 'server', 'Code.gs'), path.join(dir, code[0]));
  clasp('push', '-f');
  clasp('deploy', '-i', deploymentId, '-d', 'deploy-server');
  console.log(slug + ': עודכן. גיבוי הקוד הקודם בתיקייה ' + os.tmpdir());
}
