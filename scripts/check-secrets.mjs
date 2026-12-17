import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);let failures=0;
for(const file of files){
 if(/(^|\/)\.env(?:$|\.)/.test(file)&&!file.endsWith('.example')){console.error('Archivo de entorno no permitido:',file);failures++;}
 if(/(^|\/)(node_modules|\.demo-release|\.handoff|\.vercel)\//.test(file)){console.error('Artefacto local no permitido:',file);failures++;}
 if(!/\.(?:[cm]?[jt]sx?|sql|md|jsonc?|ya?ml|example|toml)$/.test(file))continue;
 const content=await readFile(file,'utf8');
 if(/(?:gh[pousr]_[A-Za-z0-9]{30,}|sb_secret_[A-Za-z0-9_-]{20,}|re_[A-Za-z0-9]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/.test(content)){console.error('Posible secreto en:',file);failures++;}
}
if(failures)process.exitCode=1;else console.log('Revisión de archivos versionados: sin entornos privados ni patrones de claves detectados.');
