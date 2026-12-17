import EmbeddedPostgres from 'embedded-postgres';
import {Client} from 'pg';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import net from 'node:net';
const temp=await mkdtemp(path.join(tmpdir(),'dav-db-'));
const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));
const pg=new EmbeddedPostgres({databaseDir:path.join(temp,'db'),user:'postgres',password:randomUUID(),port,persistent:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
let client;let checks=0;
try{
 await pg.initialise();await pg.start();client=pg.getPgClient();await client.connect();
 await client.query(`create schema auth;create schema extensions;create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;`);
 for(const name of (await readdir('supabase/migrations')).filter(n=>n.endsWith('.sql')).sort())await client.query(await readFile('supabase/migrations/'+name,'utf8'));
 const query=async(sql,values=[])=>(await client.query(sql,values)).rows;
 const rpc=async(name,args)=>(await query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) value`,args.map(a=>Array.isArray(a)?JSON.stringify(a):a)))[0].value;
 const hash=s=>createHash('sha256').update(s).digest('hex');
 const owner=randomUUID(),stranger=randomUUID(),access=randomUUID(),participant=randomUUID(),other=randomUUID();
 for(const id of [owner,stranger,access,participant,other])await query('insert into auth.users values($1,$2,now(),null)',[id,id+'@example.test']);
 const org=randomUUID(),org2=randomUUID();await query('insert into public.organizations values($1,$2),($3,$4)',[org,'DAV test',org2,'Other test']);await query('insert into public.organization_members values($1,$2)',[org,owner]);
 const makeEvent=async(capacity=10)=>rpc('app_event_save',[owner,{organization_id:org,slug:'test-'+randomUUID(),name:'Evento de prueba',place:'Madrid',starts_at:'2099-01-01T09:00:00Z',ends_at:'2099-01-01T18:00:00Z',registration_deadline:'2099-01-01T09:00:00Z',capacity,status:'published'}]);
 const e=await makeEvent();await query('insert into public.event_staff values($1,$2,$3)',[e.id,access,'access']);const ticket=(await query('select id from public.ticket_types where event_id=$1',[e.id]))[0].id;
 const reg=randomUUID();await rpc('app_register',[participant,e.id,ticket,'Alex',reg,hash('digital'),'v1']);assert.equal((await rpc('app_register',[participant,e.id,ticket,'Alex',randomUUID(),hash('other'),'v1'])).id,reg);checks++;
 // All API mutations are denied to browser roles, even when a session exists.
 const asRole=async(role,uid,sql,args=[])=>{await client.query('begin');try{await client.query('set local role '+role);await client.query("select set_config('request.jwt.claim.sub',$1,true)",[uid||'']);return (await client.query(sql,args)).rows;}finally{await client.query('rollback');}};
 assert.equal((await asRole('anon',null,'select count(*)::int n from public.events'))[0].n,1);assert.equal((await asRole('authenticated',stranger,'select count(*)::int n from public.registrations'))[0].n,0);assert.equal((await asRole('authenticated',participant,'select count(*)::int n from public.registrations'))[0].n,1);checks++;
 await assert.rejects(()=>asRole('authenticated',owner,'update public.events set capacity=999 where id=$1',[e.id]),/permission denied/);await assert.rejects(()=>asRole('anon',null,'select public.app_scan($1,$2,$3,$4,$5)',[access,e.id,hash('digital'),'entry',randomUUID()]),/permission denied/);await assert.rejects(()=>rpc('app_dashboard',[stranger,e.id]),/forbidden/);checks++;
 const actions=['entry','break_exit','break_return','final_exit'];let previous;
 for(const action of actions){const request=randomUUID();const result=await rpc('app_scan',[access,e.id,hash('digital'),action,request]);assert.equal(result.result,'allowed');assert.deepEqual(await rpc('app_scan',[access,e.id,hash('digital'),action,request]),result);await assert.rejects(()=>rpc('app_scan',[access,e.id,hash('invalid'),action,request]),/idempotency_mismatch/);previous=result;}assert.equal(previous.stage,4);assert.equal(previous.inside,0);assert.equal((await rpc('app_scan',[access,e.id,hash('digital'),'entry',randomUUID()])).result,'completed');checks++;
 const stages=(await query('select stage,first_entry,break_exit,break_return,final_exit from public.registrations where id=$1',[reg]))[0];assert.equal(stages.stage,4);assert.ok(stages.first_entry<=stages.break_exit&&stages.break_exit<=stages.break_return&&stages.break_return<=stages.final_exit);checks++;
 await rpc('app_review',[owner,e.id,true]);const campaign=await rpc('app_queue_mail',[owner,e.id,'post','completed','Gracias {{nombre}}','Texto',null]);assert.equal(campaign.recipients,1);await assert.rejects(()=>rpc('app_queue_mail',[access,e.id,'post','registered','x','y',null]),/forbidden/);checks++;
 // Real concurrent connections contend on the final registration place.
 const last=await makeEvent(1),lastTicket=(await query('select id from public.ticket_types where event_id=$1',[last.id]))[0].id;
 const c1=pg.getPgClient(),c2=pg.getPgClient();await Promise.all([c1.connect(),c2.connect()]);
 const registerOn=(c,u)=>c.query('select public.app_register($1,$2,$3,$4,$5,$6,$7)',[u,last.id,lastTicket,'Demo',randomUUID(),hash(u),'v1']);
 const results=await Promise.allSettled([registerOn(c1,participant),registerOn(c2,other)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal((await query('select registration_count from public.events where id=$1',[last.id]))[0].registration_count,1);checks++;
 await Promise.all([c1.end(),c2.end()]);
 // Binding revokes digital access; replacement preserves the stage and invalidates the old band.
 const reg2=randomUUID();await rpc('app_review',[owner,e.id,false]);await rpc('app_register',[other,e.id,ticket,'Otra',reg2,hash('digital2'),'v1']);const band1=randomUUID(),band2=randomUUID();await rpc('app_bands',[owner,e.id,randomUUID(),[{id:band1,hash:hash('band1')},{id:band2,hash:hash('band2')}]]);await rpc('app_bind',[owner,e.id,hash('digital2'),hash('band1')]);assert.equal((await rpc('app_scan',[access,e.id,hash('digital2'),'entry',randomUUID()])).result,'invalid_or_revoked');assert.equal((await rpc('app_scan',[access,e.id,hash('band1'),'entry',randomUUID()])).result,'allowed');await rpc('app_band_replace',[owner,e.id,reg2,hash('band2')]);assert.equal((await rpc('app_scan',[access,e.id,hash('band1'),'break_exit',randomUUID()])).result,'invalid_or_revoked');assert.equal((await rpc('app_scan',[access,e.id,hash('band2'),'break_exit',randomUUID()])).result,'allowed');checks++;
 const invalid=await rpc('app_scan',[access,e.id,hash('band2'),'final_exit',randomUUID()]);assert.equal(invalid.result,'unexpected_stage');await rpc('app_cancel',[owner,e.id,reg2]);assert.equal((await query('select inside_count,registration_count from public.events where id=$1',[e.id]))[0].inside_count,0);checks++;
 const claim=await rpc('app_claim_mail',[20]);assert.ok(claim.length>=1);const ids=new Set(claim.map(m=>m.id));assert.equal((await rpc('app_claim_mail',[20])).some(m=>ids.has(m.id)),false);await rpc('app_finish_mail',[claim[0].id,'accepted','provider-test',null]);await rpc('app_mail_webhook',['receipt-1','provider-test','delivered']);await rpc('app_mail_webhook',['receipt-1','provider-test','bounced']);assert.equal((await query('select status from private.email_outbox where id=$1',[claim[0].id]))[0].status,'delivered');checks++;
 // A forbidden caller cannot create campaigns, bands or invitations.
 await assert.rejects(()=>rpc('app_bands',[access,e.id,randomUUID(),[{id:randomUUID(),hash:hash('bad')}]]),/forbidden/);await assert.rejects(()=>rpc('app_invite',[access,e.id,hash('invitation'),'manager']),/forbidden/);checks++;

 // Physical capacity is independent of registration capacity. Real concurrent scans.
 const physical=await rpc('app_event_save',[owner,{organization_id:org,slug:'physical-'+randomUUID(),name:'Aforo físico',starts_at:'2099-01-01T09:00:00Z',ends_at:'2099-01-01T18:00:00Z',registration_deadline:'2099-01-01T09:00:00Z',capacity:2,occupancy_capacity:1,status:'published'}]);
 await query('insert into public.event_staff values($1,$2,$3)',[physical.id,access,'access']);
 const physicalTicket=(await query('select id from public.ticket_types where event_id=$1',[physical.id]))[0].id;
 for(const [u,code] of [[participant,'physical-a'],[other,'physical-b']])await rpc('app_register',[u,physical.id,physicalTicket,'Persona',randomUUID(),hash(code),'v1']);
 const s1=pg.getPgClient(),s2=pg.getPgClient();await Promise.all([s1.connect(),s2.connect()]);
 const scanOn=(c,code)=>c.query('select public.app_scan($1,$2,$3,$4,$5) response',[access,physical.id,hash(code),'entry',randomUUID()]);
 const entryResults=await Promise.all([scanOn(s1,'physical-a'),scanOn(s2,'physical-b')]);
 assert.deepEqual(entryResults.map(x=>x.rows[0].response.result).sort(),['allowed','capacity_reached']);
 const winner=entryResults[0].rows[0].response.result==='allowed'?'physical-a':'physical-b',loser=winner==='physical-a'?'physical-b':'physical-a';
 await rpc('app_scan',[access,physical.id,hash(winner),'break_exit',randomUUID()]);await rpc('app_scan',[access,physical.id,hash(loser),'entry',randomUUID()]);assert.equal((await rpc('app_scan',[access,physical.id,hash(winner),'break_return',randomUUID()])).result,'capacity_reached');
 await rpc('app_scan',[access,physical.id,hash(loser),'break_exit',randomUUID()]);assert.equal((await rpc('app_scan',[access,physical.id,hash(winner),'break_return',randomUUID()])).result,'allowed');
 await Promise.all([s1.end(),s2.end()]);checks++;
 // A user cannot be in overlapping posts even in two different events.
 await query('insert into public.event_staff values($1,$2,$3)',[last.id,access,'access']);
 await rpc('app_assignment_save',[owner,e.id,{post:'Puerta A',assignee:access,starts_at:'2099-01-01T09:00:00Z',ends_at:'2099-01-01T10:00:00Z'}]);
 await assert.rejects(()=>rpc('app_assignment_save',[owner,last.id,{post:'Puerta B',assignee:access,starts_at:'2099-01-01T09:30:00Z',ends_at:'2099-01-01T10:30:00Z'}]),/exclusion/);
 await rpc('app_assignment_save',[owner,last.id,{post:'Puerta B',assignee:access,starts_at:'2099-01-01T10:00:00Z',ends_at:'2099-01-01T11:00:00Z'}]);checks++;
 await assert.rejects(()=>rpc('app_task_save',[access,e.id,{title:'Tarea',assignee:access,due_at:'2099-01-01T10:00:00Z'}]),/forbidden/);
 await assert.rejects(()=>rpc('app_task_save',[owner,e.id,{title:'Tarea',assignee:stranger,due_at:'2099-01-01T10:00:00Z'}]),/invalid_assignee/);checks++;
 await query("update auth.users set banned_until=now()+interval '1 hour' where id=$1",[access]);await assert.rejects(()=>rpc('app_scan',[access,e.id,hash('band2'),'entry',randomUUID()]),/forbidden/);await query('update auth.users set banned_until=null where id=$1',[access]);checks++;
 console.log(`${checks} grupos SQL correctos: migración, RLS, permisos, aforo concurrente, fichajes/idempotencia, pulseras y correo.`);
}finally{if(client)await client.end().catch(()=>{});await pg.stop().catch(()=>{});await rm(temp,{recursive:true,force:true});}
