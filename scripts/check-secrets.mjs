import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

// Report paths only; never print a matched credential.
const forbidden = /(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sb_secret_[A-Za-z0-9_-]{20,}|re_[A-Za-z0-9]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
function hasSecret(content) {
  if (forbidden.test(content)) return true;
  for (const token of content.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || []) {
    try { if (JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role === 'service_role') return true; } catch {}
  }
  return false;
}
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
let failures = 0;
function report(message, file) { console.error(message, file); failures++; }
for (const file of files) {
  if (/(^|\/)\.env(?:$|\.)/.test(file) && !file.endsWith('.example')) report('Archivo de entorno no permitido:', file);
  if (/(^|\/)(node_modules|\.demo-release|\.handoff|\.vercel|exports|backups)\//.test(file)) report('Artefacto local no permitido:', file);
  if (/\.(?:[cm]?[jt]sx?|sql|md|jsonc?|ya?ml|example|toml)$/.test(file) && hasSecret(await readFile(file, 'utf8'))) report('Posible secreto en:', file);
}
if (process.argv.includes('--history')) {
  const objects = execFileSync('git', ['rev-list', '--objects', '--all'], { encoding: 'utf8' }).trim().split('\n');
  for (const object of objects) {
    const split = object.indexOf(' ');
    if (split < 0) continue;
    const id = object.slice(0, split), name = object.slice(split + 1);
    if (execFileSync('git', ['cat-file', '-t', id], { encoding: 'utf8' }).trim() !== 'blob') continue;
    if (/(^|\/)\.env(?:$|\.)/.test(name) && !name.endsWith('.example')) report('Entorno privado en historial:', name);
    const content = execFileSync('git', ['cat-file', 'blob', id], { maxBuffer: 20 * 1024 * 1024 });
    if (hasSecret(content.toString('utf8'))) report('Posible secreto en historial:', name);
  }
}
if (failures) process.exitCode = 1;
else console.log('Revisión completada: sin entornos privados ni patrones de claves detectados' + (process.argv.includes('--history') ? ' en archivos e historial.' : '.'));
