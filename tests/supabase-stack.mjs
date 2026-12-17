// Run only against the dedicated local Supabase stack. Never targets a hosted project.
import {execFileSync,spawn} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const status=JSON.parse(execFileSync('npx',['supabase','status','-o','json'],{encoding:'utf8'}));
const read=(...names)=>{for(const name of names){const key=Object.keys(status).find(k=>k.toLowerCase()===name.toLowerCase());if(key&&status[key])return status[key];}throw Error('Falta variable local: '+names[0]);};
const url=read('API_URL','api_url'),key=read('ANON_KEY','anon_key'),secret=read('SERVICE_ROLE_KEY','service_role_key');
if(!['localhost','127.0.0.1'].includes(new URL(url).hostname))throw Error('La prueba solo admite Supabase local.');
const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}}),temp=await mkdtemp(path.join(tmpdir(),'dav-stack-'));
const envfile=path.join(temp,'functions.env');await writeFile(envfile,`APP_ORIGINS=http://127.0.0.1:5173\nAPP_URL=http://127.0.0.1:5173\nCREDENTIAL_HMAC_KEY=${randomBytes(32).toString('hex')}\nMAIL_WORKER_SECRET=${randomBytes(32).toString('hex')}\n`,{mode:0o600});
const child=spawn('npx',['supabase','functions','serve','--env-file',envfile],{stdio:['ignore','pipe','pipe'],detached:process.platform!=='win32'});let logs='';child.stdout.on('data',d=>{logs=(logs+d.toString()).slice(-4000);});child.stderr.on('data',d=>{logs=(logs+d.toString()).slice(-4000);});
const request=async(token,action,data={})=>{const response=await fetch(url+'/functions/v1/api',{method:'POST',headers:{Authorization:'Bearer '+token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(30000)});const result=await response.json();return {status:response.status,...result};};
try{
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(url+'/functions/v1/api',{method:'POST',headers:{apikey:key},signal:AbortSignal.timeout(3000)});if([401,403].includes(r.status)){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}if(!ready)throw Error('La función no arrancó. Revisa los logs locales de Supabase.');
 async function account(){const password=randomBytes(24).toString('hex'),email='test-'+randomUUID()+'@example.test';const created=await admin.auth.admin.createUser({email,password,email_confirm:true});if(created.error)throw created.error;const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const login=await client.auth.signInWithPassword({email,password});if(login.error)throw login.error;return {id:created.data.user.id,token:login.data.session.access_token,client};}
 const owner=await account(),participant=await account(),staff=await account();
 const createdOrg=await admin.from('organizations').insert({name:'Integration '+randomUUID()}).select('id').single();if(createdOrg.error)throw createdOrg.error;const org=createdOrg.data.id;const member=await admin.from('organization_members').insert({organization_id:org,user_id:owner.id});if(member.error)throw member.error;
 const saved=await request(owner.token,'save-event',{event:{organization_id:org,slug:'test-'+randomUUID(),name:'Integración completa',place:'Madrid',starts_at:'2099-01-01T09:00:00Z',ends_at:'2099-01-01T14:00:00Z',registration_deadline:'2099-01-01T09:00:00Z',capacity:10,occupancy_capacity:5,status:'published'}});assert.equal(saved.status,200,JSON.stringify(saved));const event=saved.data;
 const tickets=await participant.client.from('ticket_types').select('id').eq('event_id',event.id);if(tickets.error)throw tickets.error;
 const registered=await request(participant.token,'register',{event_id:event.id,ticket_id:tickets.data[0].id,name:'Participante HTTP',privacy_version:'v1',actor:owner.id});assert.equal(registered.status,200,JSON.stringify(registered));assert.equal(registered.data.user_id,participant.id);
 const credential=await request(participant.token,'credential',{registration_id:registered.data.id});assert.equal(credential.status,200);assert.match(credential.data.code,/^DAV1:D:/);
 assert.equal((await request(staff.token,'credential',{registration_id:registered.data.id})).status,403);
 const direct=await participant.client.rpc('app_scan',{p_actor:owner.id,p_event:event.id,p_hash:'0'.repeat(64),p_action:'entry',p_request:randomUUID()});assert.ok(direct.error);
 const invited=await request(owner.token,'invite',{event_id:event.id,role:'access'});assert.equal(invited.status,200);assert.equal((await request(staff.token,'accept-invite',{code:invited.data.code})).status,200);assert.notEqual((await request(participant.token,'accept-invite',{code:invited.data.code})).status,200);
 for(const punch of ['entry','break_exit','break_return','final_exit']){const id=randomUUID(),r=await request(staff.token,'scan',{event_id:event.id,code:credential.data.code,punch,request_id:id});assert.equal(r.status,200,JSON.stringify(r));assert.equal(r.data.result,'allowed');const repeat=await request(staff.token,'scan',{event_id:event.id,code:credential.data.code,punch,request_id:id});assert.deepEqual(repeat.data,r.data);}
 assert.equal((await request(staff.token,'queue-mail',{event_id:event.id,phase:'post',audience:'completed',subject:'Prueba',body:'Hola',scheduled_at:null,request_id:randomUUID()})).status,403);
 const queued=await request(owner.token,'queue-mail',{event_id:event.id,phase:'post',audience:'completed',subject:'Gracias {{nombre}}',body:'Texto de prueba',scheduled_at:null,request_id:randomUUID()});assert.equal(queued.status,200);assert.equal(queued.data.recipients,1);
 const info=await request(owner.token,'dashboard',{event_id:event.id});assert.equal(info.status,200);assert.equal(info.data.statistics.completed,1);assert.equal(info.data.logs.filter(l=>l.result==='allowed').length,4);
 console.log('HTTP local correcto: Auth real, API, RLS, invitación única, cuatro fichajes, reintentos y cola. No se llamó a Resend.');
}catch(error){console.error('Diagnóstico del runtime local:',logs);throw error;}finally{try{if(process.platform!=='win32')process.kill(-child.pid,'SIGTERM');else child.kill('SIGTERM');}catch{}child.stdout.destroy();child.stderr.destroy();child.unref();await rm(temp,{recursive:true,force:true});}
