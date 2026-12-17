-- DAV+ core. Private schema is deliberately absent from the exposed API schemas.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create extension if not exists pgcrypto with schema extensions;
create table public.organizations(id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 1 and 120),created_at timestamptz not null default now());
create table public.organization_members(organization_id uuid references public.organizations on delete cascade,user_id uuid references auth.users on delete cascade,primary key(organization_id,user_id));
create table public.events(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations,
 slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),name text not null check(length(name) between 1 and 160),description text not null default '',place text not null default '',room text not null default '',timezone text not null default 'Europe/Madrid',
 starts_at timestamptz not null,ends_at timestamptz not null,registration_deadline timestamptz not null,
 status text not null default 'draft' check(status in ('draft','published','closed')),capacity integer not null check(capacity between 1 and 1000000),occupancy_capacity integer not null check(occupancy_capacity between 1 and 1000000),registration_count integer not null default 0,inside_count integer not null default 0,review_closed boolean not null default false,
 theme jsonb not null default '{}',sessions jsonb not null default '[]',created_at timestamptz not null default now(),
 check(ends_at>starts_at),check(registration_deadline<=ends_at),check(registration_count between 0 and capacity),check(inside_count between 0 and occupancy_capacity),check(jsonb_typeof(sessions)='array'),check(jsonb_typeof(theme)='object'),check(octet_length(theme::text)<10000),check(octet_length(sessions::text)<200000));
create index events_org on public.events(organization_id);
create table public.event_staff(event_id uuid references public.events on delete cascade,user_id uuid references auth.users on delete cascade,role text not null check(role in ('manager','accreditation','access')),primary key(event_id,user_id));
create index staff_user on public.event_staff(user_id,event_id);
create table public.ticket_types(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events on delete cascade,name text not null check(length(name) between 1 and 100),capacity integer not null check(capacity>0),registered integer not null default 0 check(registered>=0),unique(id,event_id),check(registered<=capacity));
create index tickets_event on public.ticket_types(event_id);
create table public.registrations(
 id uuid primary key,event_id uuid not null references public.events,ticket_type_id uuid not null,user_id uuid not null references auth.users,name text not null check(length(name) between 1 and 120),email text not null check(email=lower(btrim(email))),privacy_version text not null default 'v1',status text not null default 'confirmed' check(status in ('confirmed','cancelled')),
 stage smallint not null default 0 check(stage between 0 and 4),first_entry timestamptz,break_exit timestamptz,break_return timestamptz,final_exit timestamptz,created_at timestamptz not null default now(),
 foreign key(ticket_type_id,event_id) references public.ticket_types(id,event_id),unique(event_id,user_id),unique(event_id,email),unique(id,event_id),
 check((stage=0 and first_entry is null and break_exit is null and break_return is null and final_exit is null) or (stage=1 and first_entry is not null and break_exit is null and break_return is null and final_exit is null) or (stage=2 and first_entry is not null and break_exit is not null and break_return is null and final_exit is null) or(stage=3 and first_entry is not null and break_exit is not null and break_return is not null and final_exit is null) or(stage=4 and first_entry is not null and break_exit is not null and break_return is not null and final_exit is not null)),
 check(first_entry<=break_exit and break_exit<=break_return and break_return<=final_exit));
create index registrations_user on public.registrations(user_id,event_id);
create index registrations_event_status on public.registrations(event_id,status,stage);
create table private.credentials(registration_id uuid primary key references public.registrations,token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),version integer not null default 1 check(version>0),active boolean not null default true);
create table private.wristbands(id uuid primary key,event_id uuid not null references public.events,registration_id uuid,batch_id uuid not null,token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),status text not null default 'unassigned' check(status in ('unassigned','active','blocked','replaced')),created_at timestamptz not null default now(),foreign key(registration_id,event_id) references public.registrations(id,event_id));
create unique index one_active_band on private.wristbands(registration_id) where status='active';
create index wristbands_event on private.wristbands(event_id);
create table public.access_logs(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,registration_id uuid references public.registrations,actor_id uuid not null references auth.users,action text not null,result text not null,request_id uuid not null,created_at timestamptz not null default clock_timestamp());
create index logs_event_time on public.access_logs(event_id,created_at desc);
create table private.requests(event_id uuid not null references public.events,actor_id uuid not null references auth.users,request_id uuid not null,payload_hash text not null,response jsonb not null,primary key(event_id,actor_id,request_id));
create table private.invitations(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,token_hash text unique not null,role text not null check(role in ('manager','accreditation','access')),expires_at timestamptz not null,consumed_by uuid references auth.users,created_by uuid not null references auth.users);
create table private.rate_limits(actor_id uuid not null,operation text not null,bucket timestamptz not null,amount integer not null,primary key(actor_id,operation,bucket));
create table public.mail_campaigns(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,phase text not null check(phase in ('pre','post')),audience text not null check(audience in ('registered','attended','absent','completed')),subject text not null,body text not null,payload_hash text not null,scheduled_at timestamptz not null,created_by uuid not null references auth.users,created_at timestamptz not null default now());
create index campaigns_event on public.mail_campaigns(event_id);
create table private.email_outbox(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,registration_id uuid not null references public.registrations,campaign_id uuid references public.mail_campaigns,kind text not null check(kind in ('confirmation','campaign')),logical_key text not null unique,status text not null default 'pending' check(status in ('pending','processing','accepted','delivered','bounced','complained','retry','failed','review','suppressed')),attempts integer not null default 0,not_before timestamptz not null default now(),lease_until timestamptz,first_attempt_at timestamptz,provider_id text unique,last_error text,updated_at timestamptz not null default now());
create index outbox_ready on private.email_outbox(not_before) where status in ('pending','retry','processing');
create table private.webhook_receipts(id text primary key,created_at timestamptz not null default now());
create table public.event_operations(event_id uuid primary key references public.events on delete cascade,data jsonb not null default '{"team":[],"posts":[],"tasks":[]}',updated_at timestamptz not null default now(),check(octet_length(data::text)<200000));
create table public.audit_logs(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,actor_id uuid not null references auth.users,action text not null,details jsonb not null default '{}',created_at timestamptz not null default now());
create index audit_event_time on public.audit_logs(event_id,created_at desc);

create function private.has_role(actor uuid,ev uuid,roles text[]) returns boolean language sql stable security definer set search_path='' as $$select actor is not null and exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now())) and exists(select 1 from public.events e where e.id=ev and (exists(select 1 from public.organization_members m where m.organization_id=e.organization_id and m.user_id=actor) or exists(select 1 from public.event_staff s where s.event_id=e.id and s.user_id=actor and s.role=any(roles))))$$;
create function private.require_role(actor uuid,ev uuid,roles text[]) returns void language plpgsql security definer set search_path='' as $$begin if not private.has_role(actor,ev,roles) then raise exception 'forbidden' using errcode='42501';end if;end$$;
create function private.rate_limit(actor uuid,op text,quota integer) returns void language plpgsql security definer set search_path='' as $$declare n integer;begin if not exists(select 1 from auth.users where id=actor and email_confirmed_at is not null and (banned_until is null or banned_until<now())) then raise exception 'forbidden' using errcode='42501';end if;insert into private.rate_limits values(actor,op,date_trunc('minute',clock_timestamp()),1) on conflict(actor_id,operation,bucket) do update set amount=private.rate_limits.amount+1 returning amount into n;if n>quota then raise exception 'rate_limit';end if;end$$;
-- RLS is paired with explicit grants: API users have no direct mutation permissions.
do $$declare t text;begin foreach t in array array['organizations','organization_members','events','event_staff','ticket_types','registrations','access_logs','mail_campaigns','event_operations','audit_logs'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon, authenticated',t);execute format('grant select on public.%I to authenticated',t);end loop;foreach t in array array['credentials','wristbands','requests','invitations','rate_limits','email_outbox','webhook_receipts'] loop execute format('alter table private.%I enable row level security',t);end loop;end$$;
grant select on public.events,public.ticket_types to anon;
grant usage on schema private to authenticated,anon;
revoke all on all functions in schema private from public;
grant execute on function private.has_role(uuid,uuid,text[]) to authenticated,anon;
create policy org_own on public.organizations for select to authenticated using(exists(select 1 from public.organization_members m where m.organization_id=id and m.user_id=(select auth.uid())));
create policy org_members_own on public.organization_members for select to authenticated using(user_id=(select auth.uid()));
create policy event_visible on public.events for select to anon,authenticated using(status in('published','closed') or private.has_role((select auth.uid()),id,array['manager','accreditation','access']));
create policy staff_visible on public.event_staff for select to authenticated using(user_id=(select auth.uid()) or private.has_role((select auth.uid()),event_id,array['manager']));
create policy ticket_visible on public.ticket_types for select to anon,authenticated using(exists(select 1 from public.events e where e.id=event_id and (e.status in('published','closed') or private.has_role((select auth.uid()),e.id,array['manager']))));
create policy registration_visible on public.registrations for select to authenticated using(user_id=(select auth.uid()) or private.has_role((select auth.uid()),event_id,array['manager']));
create policy log_manager on public.access_logs for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']));
create policy campaigns_manager on public.mail_campaigns for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']));
create policy operations_manager on public.event_operations for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']));
create policy audit_manager on public.audit_logs for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']));

-- Service-only RPCs. The Edge gateway verifies the JWT and supplies the actor.
create function public.app_register(p_actor uuid,p_event uuid,p_ticket uuid,p_name text,p_registration uuid,p_hash text,p_privacy text) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events;t public.ticket_types;r public.registrations;mail text;begin
 perform private.rate_limit(p_actor,'register',5);
 select lower(btrim(email)) into mail from auth.users where id=p_actor and email_confirmed_at is not null and (banned_until is null or banned_until<now());if mail is null then raise exception 'verified_email_required';end if;
 if length(btrim(p_name)) not between 1 and 120 or p_hash !~ '^[a-f0-9]{64}$' or p_privacy<>'v1' then raise exception 'invalid_registration';end if;
 select * into e from public.events where id=p_event for update;
 if not found or e.status<>'published' or e.review_closed or e.registration_deadline<clock_timestamp() then raise exception 'registration_closed';end if;
 select * into r from public.registrations where event_id=p_event and user_id=p_actor;
 if found then if r.status='cancelled' then raise exception 'registration_cancelled';end if;return to_jsonb(r);end if;
 if exists(select 1 from public.registrations where event_id=p_event and email=mail) then raise exception 'duplicate_registration';end if;
 select * into t from public.ticket_types where id=p_ticket and event_id=p_event for update;if not found then raise exception 'invalid_ticket';end if;
 if e.registration_count>=e.capacity or t.registered>=t.capacity then raise exception 'capacity_reached';end if;
 insert into public.registrations(id,event_id,ticket_type_id,user_id,name,email,privacy_version) values(p_registration,p_event,p_ticket,p_actor,btrim(p_name),mail,p_privacy) returning * into r;
 insert into private.credentials(registration_id,token_hash) values(r.id,p_hash);
 update public.events set registration_count=registration_count+1 where id=p_event;
 update public.ticket_types set registered=registered+1 where id=p_ticket;
 insert into private.email_outbox(event_id,registration_id,kind,logical_key) values(p_event,r.id,'confirmation','confirmation:'||r.id||':1');
 return to_jsonb(r);end$$;

create function public.app_credentials(p_actor uuid,p_registration uuid) returns jsonb language plpgsql security definer set search_path='' as $$declare r public.registrations;c private.credentials;begin
 select * into r from public.registrations where id=p_registration and user_id=p_actor;if not found or r.status<>'confirmed' then raise exception 'forbidden' using errcode='42501';end if;
 select * into c from private.credentials where registration_id=r.id;return jsonb_build_object('registration_id',r.id,'version',c.version,'active',c.active,'stage',r.stage);end$$;

create function public.app_scan(p_actor uuid,p_event uuid,p_hash text,p_action text,p_request uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events;r public.registrations;old private.requests;payload text;answer jsonb;code text;expected text;target uuid;stamp timestamptz;begin
 if p_action is null or p_action not in('entry','break_exit','break_return','final_exit') then raise exception 'invalid_action';end if;
 perform private.require_role(p_actor,p_event,array['manager','accreditation','access']);perform private.rate_limit(p_actor,'scan',180);
 select * into e from public.events where id=p_event for update;
 payload:=encode(extensions.digest(p_hash||':'||p_action,'sha256'),'hex');select * into old from private.requests where event_id=p_event and actor_id=p_actor and request_id=p_request;
 if found then if old.payload_hash<>payload then raise exception 'idempotency_mismatch';end if;return old.response;end if;
 select registration_id into target from private.credentials where token_hash=p_hash and active and registration_id in(select id from public.registrations where event_id=p_event);
 if target is null then select registration_id into target from private.wristbands where event_id=p_event and token_hash=p_hash and status='active';end if;
 if target is null then code:='invalid_or_revoked';else
 select * into r from public.registrations where id=target and event_id=p_event for update;
 expected:=(array['entry','break_exit','break_return','final_exit'])[r.stage+1];
 if r.status<>'confirmed' then code:='cancelled';elsif e.review_closed or e.status<>'published' then code:='event_closed';elsif r.stage=4 then code:='completed';elsif p_action<>expected then code:='unexpected_stage';elsif p_action in('entry','break_return') and e.inside_count>=e.occupancy_capacity then code:='capacity_reached';else
 stamp:=clock_timestamp();
 update public.registrations set stage=stage+1,first_entry=case when p_action='entry' then stamp else first_entry end,break_exit=case when p_action='break_exit' then stamp else break_exit end,break_return=case when p_action='break_return' then stamp else break_return end,final_exit=case when p_action='final_exit' then stamp else final_exit end where id=r.id returning * into r;
 update public.events set inside_count=inside_count+case when p_action in('entry','break_return') then 1 else -1 end where id=p_event returning * into e;code:='allowed';end if;end if;
 answer:=jsonb_build_object('result',code,'stage',case when target is not null then r.stage end,'next_action',case when target is not null then (array['entry','break_exit','break_return','final_exit'])[r.stage+1] end,'inside',e.inside_count,'name',case when code='allowed' then r.name end,'at',stamp);
 insert into public.access_logs(event_id,registration_id,actor_id,action,result,request_id) values(p_event,target,p_actor,p_action,code,p_request);
 insert into private.requests values(p_event,p_actor,p_request,payload,answer);return answer;end$$;

create function public.app_event_save(p_actor uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.events;ev uuid;org uuid;cap integer;occ integer;begin
 perform private.rate_limit(p_actor,'event_save',20);ev:=coalesce(nullif(p_data->>'id','')::uuid,gen_random_uuid());org:=(p_data->>'organization_id')::uuid;cap:=(p_data->>'capacity')::integer;occ:=coalesce((p_data->>'occupancy_capacity')::integer,cap);
 if exists(select 1 from public.events where id=ev) then perform private.require_role(p_actor,ev,array['manager']);select * into e from public.events where id=ev for update;org:=e.organization_id;if p_data->>'status'='closed' and e.inside_count>0 then raise exception 'people_still_inside';end if;if occ<e.inside_count then raise exception 'capacity_below_current';end if;if cap<greatest(e.registration_count,e.inside_count) then raise exception 'capacity_below_current';end if;
 else if not exists(select 1 from public.organization_members where organization_id=org and user_id=p_actor) then raise exception 'forbidden' using errcode='42501';end if;end if;
 if length(coalesce(p_data->>'description',''))>10000 or jsonb_typeof(coalesce(p_data->'sessions','[]'))<>'array' then raise exception 'invalid_event';end if;
 insert into public.events(id,organization_id,slug,name,description,place,room,starts_at,ends_at,registration_deadline,capacity,occupancy_capacity,status,theme,sessions)
 values(ev,org,p_data->>'slug',btrim(p_data->>'name'),coalesce(p_data->>'description',''),coalesce(p_data->>'place',''),coalesce(p_data->>'room',''),(p_data->>'starts_at')::timestamptz,(p_data->>'ends_at')::timestamptz,(p_data->>'registration_deadline')::timestamptz,cap,occ,coalesce(p_data->>'status','draft'),coalesce(p_data->'theme','{}'),coalesce(p_data->'sessions','[]'))
 on conflict(id) do update set slug=excluded.slug,name=excluded.name,description=excluded.description,place=excluded.place,room=excluded.room,starts_at=excluded.starts_at,ends_at=excluded.ends_at,registration_deadline=excluded.registration_deadline,capacity=excluded.capacity,occupancy_capacity=excluded.occupancy_capacity,status=excluded.status,theme=excluded.theme,sessions=excluded.sessions returning * into e;
 if not exists(select 1 from public.ticket_types where event_id=ev) then insert into public.ticket_types(event_id,name,capacity) values(ev,'General',cap);end if;
 insert into public.audit_logs(event_id,actor_id,action) values(ev,p_actor,'event_saved');return to_jsonb(e);end$$;

create function public.app_ticket_save(p_actor uuid,p_event uuid,p_id uuid,p_name text,p_capacity integer) returns jsonb language plpgsql security definer set search_path='' as $$declare t public.ticket_types;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform 1 from public.events where id=p_event for update;
 if p_id is not null and not exists(select 1 from public.ticket_types where id=p_id and event_id=p_event) then raise exception 'invalid_ticket';end if;
 insert into public.ticket_types(id,event_id,name,capacity) values(coalesce(p_id,gen_random_uuid()),p_event,btrim(p_name),p_capacity) on conflict(id) do update set name=excluded.name,capacity=excluded.capacity returning * into t;
 insert into public.audit_logs(event_id,actor_id,action) values(p_event,p_actor,'ticket_saved');return to_jsonb(t);end$$;

create function public.app_review(p_actor uuid,p_event uuid,p_closed boolean) returns void language plpgsql security definer set search_path='' as $$declare e public.events;begin
 perform private.require_role(p_actor,p_event,array['manager']);select * into e from public.events where id=p_event for update;if p_closed and e.inside_count>0 then raise exception 'people_still_inside';end if;
 update public.events set review_closed=p_closed where id=p_event;insert into public.audit_logs(event_id,actor_id,action) values(p_event,p_actor,case when p_closed then 'review_closed' else 'review_reopened' end);end$$;

create function public.app_cancel(p_actor uuid,p_event uuid,p_registration uuid) returns void language plpgsql security definer set search_path='' as $$declare r public.registrations;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform 1 from public.events where id=p_event for update;select * into r from public.registrations where id=p_registration and event_id=p_event for update;if not found then raise exception 'not_found';end if;if r.status='cancelled' then return;end if;
 update public.registrations set status='cancelled' where id=r.id;update public.events set registration_count=registration_count-1,inside_count=inside_count-case when r.stage in(1,3) then 1 else 0 end where id=p_event;update public.ticket_types set registered=registered-1 where id=r.ticket_type_id;
 update private.credentials set active=false where registration_id=r.id;update private.wristbands set status='blocked' where registration_id=r.id and status='active';update private.email_outbox set status='suppressed' where registration_id=r.id and status in('pending','retry');insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'registration_cancelled',jsonb_build_object('registration_id',r.id));end$$;

create function public.app_bands(p_actor uuid,p_event uuid,p_batch uuid,p_bands jsonb) returns void language plpgsql security definer set search_path='' as $$declare item jsonb;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform private.rate_limit(p_actor,'bands',2);perform 1 from public.events where id=p_event for update;if jsonb_typeof(p_bands)<>'array' or jsonb_array_length(p_bands) not between 1 and 200 then raise exception 'invalid_batch';end if;
 for item in select value from jsonb_array_elements(p_bands) loop insert into private.wristbands(id,event_id,batch_id,token_hash) values((item->>'id')::uuid,p_event,p_batch,item->>'hash');end loop;insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'bands_generated',jsonb_build_object('batch_id',p_batch,'count',jsonb_array_length(p_bands)));end$$;

create function public.app_bind(p_actor uuid,p_event uuid,p_digital text,p_band text) returns jsonb language plpgsql security definer set search_path='' as $$declare r public.registrations;b private.wristbands;begin
 perform private.require_role(p_actor,p_event,array['manager','accreditation']);perform 1 from public.events where id=p_event for update;
 select r1.* into r from public.registrations r1 join private.credentials c on c.registration_id=r1.id where r1.event_id=p_event and c.token_hash=p_digital and c.active for update of r1;
 if not found or r.status<>'confirmed' or r.stage=4 then raise exception 'invalid_digital';end if;
 select * into b from private.wristbands where event_id=p_event and token_hash=p_band for update;if not found or b.status<>'unassigned' then raise exception 'band_unavailable';end if;
 update private.wristbands set registration_id=r.id,status='active' where id=b.id;update private.credentials set active=false where registration_id=r.id;insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'band_bound',jsonb_build_object('registration_id',r.id,'band_id',b.id));return jsonb_build_object('registration_id',r.id,'band_id',b.id,'name',r.name);end$$;

create function public.app_band_replace(p_actor uuid,p_event uuid,p_registration uuid,p_band text) returns void language plpgsql security definer set search_path='' as $$declare b private.wristbands;begin
 perform private.require_role(p_actor,p_event,array['manager','accreditation']);perform 1 from public.events where id=p_event for update;
 perform 1 from public.registrations where id=p_registration and event_id=p_event and status='confirmed' and stage<4 for update;if not found or not exists(select 1 from private.wristbands where registration_id=p_registration and event_id=p_event) then raise exception 'registration_unavailable';end if;
 select * into b from private.wristbands where event_id=p_event and token_hash=p_band for update;if not found or b.status<>'unassigned' then raise exception 'band_unavailable';end if;
 update private.wristbands set status='replaced' where registration_id=p_registration and status in('active','blocked');update private.wristbands set status='active',registration_id=p_registration where id=b.id;update private.credentials set active=false where registration_id=p_registration;
 insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'band_replaced',jsonb_build_object('registration_id',p_registration,'band_id',b.id));end$$;

create function public.app_band_block(p_actor uuid,p_event uuid,p_band uuid) returns void language plpgsql security definer set search_path='' as $$begin
 perform private.require_role(p_actor,p_event,array['manager','accreditation']);perform 1 from public.events where id=p_event for update;update private.wristbands set status='blocked' where id=p_band and event_id=p_event and status='active';if not found then raise exception 'band_unavailable';end if;
 insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'band_blocked',jsonb_build_object('band_id',p_band));end$$;

create function public.app_invite(p_actor uuid,p_event uuid,p_hash text,p_role text) returns void language plpgsql security definer set search_path='' as $$begin
 perform private.require_role(p_actor,p_event,array['manager']);perform private.rate_limit(p_actor,'invite',10);
 if p_role='manager' and not exists(select 1 from public.events e join public.organization_members m on m.organization_id=e.organization_id where e.id=p_event and m.user_id=p_actor) then raise exception 'forbidden' using errcode='42501';end if;
 insert into private.invitations(event_id,token_hash,role,expires_at,created_by) values(p_event,p_hash,p_role,now()+interval '48 hours',p_actor);end$$;
create function public.app_accept_invite(p_actor uuid,p_hash text) returns uuid language plpgsql security definer set search_path='' as $$declare i private.invitations;begin
 perform private.rate_limit(p_actor,'accept_invite',5);select * into i from private.invitations where token_hash=p_hash for update;if not found or i.consumed_by is not null or i.expires_at<now() then raise exception 'invalid_invitation';end if;
 if exists(select 1 from public.event_staff where event_id=i.event_id and user_id=p_actor) then raise exception 'already_staff';end if;
 insert into public.event_staff(event_id,user_id,role) values(i.event_id,p_actor,i.role);update private.invitations set consumed_by=p_actor where id=i.id;return i.event_id;end$$;
create function public.app_staff_remove(p_actor uuid,p_event uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$begin
 perform private.require_role(p_actor,p_event,array['manager']);if p_actor=p_user then raise exception 'cannot_remove_self';end if;
 if exists(select 1 from public.event_staff where event_id=p_event and user_id=p_user and role='manager') and not exists(select 1 from public.events e join public.organization_members m on m.organization_id=e.organization_id where e.id=p_event and m.user_id=p_actor) then raise exception 'forbidden' using errcode='42501';end if;
 delete from public.event_staff where event_id=p_event and user_id=p_user;insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'staff_removed',jsonb_build_object('user_id',p_user));end$$;

create function public.app_queue_mail(p_actor uuid,p_event uuid,p_phase text,p_audience text,p_subject text,p_body text,p_scheduled timestamptz,p_request uuid default gen_random_uuid()) returns jsonb language plpgsql security definer set search_path='' as $$declare e public.events;campaign uuid;n integer;existing public.mail_campaigns;payload text;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform private.rate_limit(p_actor,'queue_mail',5);select * into e from public.events where id=p_event for update;
 payload:=encode(extensions.digest(jsonb_build_array(p_event,p_phase,p_audience,p_subject,p_body,p_scheduled)::text,'sha256'),'hex');
 select * into existing from public.mail_campaigns where id=p_request;
 if found then if existing.event_id<>p_event or existing.created_by<>p_actor or existing.payload_hash<>payload then raise exception 'idempotency_mismatch';end if;return jsonb_build_object('id',existing.id,'recipients',(select count(*) from private.email_outbox where campaign_id=existing.id));end if;
 if p_phase not in('pre','post') or p_audience not in('registered','attended','absent','completed') or (p_phase='pre' and p_audience<>'registered') or (p_audience='absent' and not e.review_closed) then raise exception 'invalid_audience';end if;
 if length(btrim(p_subject)) not between 1 and 200 or p_subject ~ E'[\r\n]' or length(btrim(p_body)) not between 1 and 10000 then raise exception 'invalid_message';end if;
 insert into public.mail_campaigns(id,event_id,phase,audience,subject,body,payload_hash,scheduled_at,created_by) values(p_request,p_event,p_phase,p_audience,btrim(p_subject),p_body,payload,greatest(coalesce(p_scheduled,now()),now()),p_actor) returning id into campaign;
 insert into private.email_outbox(event_id,registration_id,campaign_id,kind,logical_key,not_before)
 select p_event,r.id,campaign,'campaign','campaign:'||campaign||':'||r.id,greatest(coalesce(p_scheduled,now()),now()) from public.registrations r where r.event_id=p_event and r.status='confirmed' and (p_audience='registered' or(p_audience='attended' and r.stage>0)or(p_audience='completed' and r.stage=4)or(p_audience='absent' and r.stage=0));get diagnostics n=row_count;
 if n=0 then raise exception 'no_recipients';end if;insert into public.audit_logs(event_id,actor_id,action,details) values(p_event,p_actor,'mail_queued',jsonb_build_object('campaign_id',campaign,'recipients',n));return jsonb_build_object('id',campaign,'recipients',n);end$$;

create function public.app_claim_mail(p_limit integer) returns jsonb language plpgsql security definer set search_path='' as $$declare result jsonb;begin
 -- Results uncertain beyond the provider idempotency window require manual reconciliation.
 update private.email_outbox set status='review',last_error='idempotency_window_expired' where status in('processing','retry') and first_attempt_at<now()-interval '23 hours' and (lease_until is null or lease_until<now());
 update private.email_outbox o set status='suppressed' from public.registrations r where r.id=o.registration_id and r.status='cancelled' and o.status in('pending','retry');
 with picked as(select id from private.email_outbox where ((status in('pending','retry') and not_before<=now())or(status='processing' and lease_until<now())) and attempts<5 order by not_before for update skip locked limit least(greatest(p_limit,1),20)),claimed as(update private.email_outbox o set status='processing',attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),lease_until=now()+interval '5 minutes',updated_at=now() from picked p where o.id=p.id returning o.*)
 select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'attempts',o.attempts,'kind',o.kind,'event',to_jsonb(e),'registration',to_jsonb(r),'credential_version',c.version,'credential_active',c.active,'subject',m.subject,'body',m.body,'audience',m.audience)), '[]'::jsonb) into result from claimed o join public.events e on e.id=o.event_id join public.registrations r on r.id=o.registration_id join private.credentials c on c.registration_id=r.id left join public.mail_campaigns m on m.id=o.campaign_id;
 return result;end$$;
create function public.app_finish_mail(p_id uuid,p_status text,p_provider text,p_error text) returns void language plpgsql security definer set search_path='' as $$begin
 if p_status not in('accepted','retry','failed','suppressed','review') then raise exception 'invalid_mail_status';end if;
 update private.email_outbox set status=case when p_status='retry' and attempts>=5 then 'failed' else p_status end,provider_id=coalesce(p_provider,provider_id),last_error=left(p_error,200),lease_until=null,not_before=now()+make_interval(secs=>least(3600,30*power(2,attempts)::integer)),updated_at=now() where id=p_id and status='processing';end$$;
create function public.app_mail_webhook(p_receipt text,p_provider text,p_type text) returns void language plpgsql security definer set search_path='' as $$begin
 insert into private.webhook_receipts(id) values(p_receipt) on conflict do nothing;if not found then return;end if;
 if p_type not in('delivered','bounced','complained') then return;end if;
 update private.email_outbox set status=p_type,updated_at=now() where provider_id=p_provider and status in('accepted','delivered');end$$;

create function public.app_dashboard(p_actor uuid,p_event uuid,p_offset integer default 0) returns jsonb language plpgsql security definer set search_path='' as $$begin
 perform private.require_role(p_actor,p_event,array['manager']);return jsonb_build_object(
 'registrations',(select coalesce(jsonb_agg(r order by r.created_at),'[]') from(select * from public.registrations where event_id=p_event order by created_at,id limit 200 offset greatest(p_offset,0)) r),
 'total',(select count(*) from public.registrations where event_id=p_event),
 'statistics',(select jsonb_build_object('confirmed',count(*) filter(where status='confirmed'),'attended',count(*) filter(where status='confirmed' and stage>0),'on_break',count(*) filter(where status='confirmed' and stage=2),'completed',count(*) filter(where status='confirmed' and stage=4),'pending',count(*) filter(where status='confirmed' and stage=0)) from public.registrations where event_id=p_event),
 'bands',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'registration_id',registration_id,'batch_id',batch_id,'status',status)),'[]') from private.wristbands where event_id=p_event),
 'logs',(select coalesce(jsonb_agg(l order by l.created_at desc),'[]') from(select * from public.access_logs where event_id=p_event order by created_at desc limit 200) l),
 'team',(select coalesce(jsonb_agg(jsonb_build_object('user_id',s.user_id,'role',s.role,'email',u.email)),'[]') from public.event_staff s join auth.users u on u.id=s.user_id where s.event_id=p_event),
 'mail',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'phase',m.phase,'subject',m.subject,'scheduled_at',m.scheduled_at,'deliveries',(select coalesce(jsonb_object_agg(status,n),'{}') from(select status,count(*) n from private.email_outbox where campaign_id=m.id group by status) c)) order by m.created_at desc),'[]') from public.mail_campaigns m where event_id=p_event),
 'outbox',(select coalesce(jsonb_object_agg(status,n),'{}') from(select status,count(*) n from private.email_outbox where event_id=p_event group by status) c));end$$;

-- Default EXECUTE is explicitly removed from EVERY public app RPC.
do $$declare f record;begin for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'app_%' loop execute format('revoke all on function %s from public,anon,authenticated',f.sig);execute format('grant execute on function %s to service_role',f.sig);end loop;end$$;
grant all on all tables in schema public to service_role;
revoke all on all tables in schema private from public,anon,authenticated;
