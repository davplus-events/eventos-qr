create extension if not exists btree_gist with schema extensions;
create table public.staff_assignments(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,assignee uuid not null references auth.users,post text not null check(length(post) between 1 and 120),location text not null default '',starts_at timestamptz not null,ends_at timestamptz not null,active boolean not null default true,check(ends_at>starts_at),unique(id,event_id),exclude using gist(assignee extensions.gist_uuid_ops with =,tstzrange(starts_at,ends_at,'[)') with &&) where(active));
create index assignments_event on public.staff_assignments(event_id);
create table public.event_tasks(id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,title text not null check(length(title) between 1 and 200),assignee uuid references auth.users,due_at timestamptz not null,state text not null default 'pending' check(state in('pending','in_progress','done')));
create index tasks_event on public.event_tasks(event_id);
alter table public.staff_assignments enable row level security;
alter table public.event_tasks enable row level security;
revoke all on public.staff_assignments,public.event_tasks from anon,authenticated;
grant select on public.staff_assignments,public.event_tasks to authenticated;
grant all on public.staff_assignments,public.event_tasks to service_role;
create policy assignments_visible on public.staff_assignments for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']) or(assignee=(select auth.uid()) and private.has_role((select auth.uid()),event_id,array['accreditation','access'])));
create policy tasks_visible on public.event_tasks for select to authenticated using(private.has_role((select auth.uid()),event_id,array['manager']) or(assignee=(select auth.uid()) and private.has_role((select auth.uid()),event_id,array['accreditation','access'])));
create function private.require_assignee(ev uuid,person uuid) returns void language plpgsql security definer set search_path='' as $$begin if person is not null and not private.has_role(person,ev,array['manager','accreditation','access']) then raise exception 'invalid_assignee';end if;end$$;
revoke all on function private.require_assignee(uuid,uuid) from public;
create function public.app_assignment_save(p_actor uuid,p_event uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$declare target uuid;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform private.require_assignee(p_event,(p_data->>'assignee')::uuid);perform 1 from public.events where id=p_event for update;target:=coalesce(nullif(p_data->>'id','')::uuid,gen_random_uuid());
 if exists(select 1 from public.staff_assignments where id=target and event_id<>p_event) then raise exception 'forbidden' using errcode='42501';end if;
 insert into public.staff_assignments(id,event_id,assignee,post,location,starts_at,ends_at,active) values(target,p_event,(p_data->>'assignee')::uuid,p_data->>'post',coalesce(p_data->>'location',''),(p_data->>'starts_at')::timestamptz,(p_data->>'ends_at')::timestamptz,coalesce((p_data->>'active')::boolean,true)) on conflict(id) do update set assignee=excluded.assignee,post=excluded.post,location=excluded.location,starts_at=excluded.starts_at,ends_at=excluded.ends_at,active=excluded.active;
 insert into public.audit_logs(event_id,actor_id,action) values(p_event,p_actor,'assignment_saved');end$$;
create function public.app_task_save(p_actor uuid,p_event uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$declare target uuid;begin
 perform private.require_role(p_actor,p_event,array['manager']);perform private.require_assignee(p_event,nullif(p_data->>'assignee','')::uuid);target:=coalesce(nullif(p_data->>'id','')::uuid,gen_random_uuid());
 if exists(select 1 from public.event_tasks where id=target and event_id<>p_event) then raise exception 'forbidden' using errcode='42501';end if;
 insert into public.event_tasks(id,event_id,title,assignee,due_at,state) values(target,p_event,p_data->>'title',nullif(p_data->>'assignee','')::uuid,(p_data->>'due_at')::timestamptz,coalesce(p_data->>'state','pending')) on conflict(id) do update set title=excluded.title,assignee=excluded.assignee,due_at=excluded.due_at,state=excluded.state;
 insert into public.audit_logs(event_id,actor_id,action) values(p_event,p_actor,'task_saved');end$$;
revoke all on function public.app_assignment_save(uuid,uuid,jsonb),public.app_task_save(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.app_assignment_save(uuid,uuid,jsonb),public.app_task_save(uuid,uuid,jsonb) to service_role;
