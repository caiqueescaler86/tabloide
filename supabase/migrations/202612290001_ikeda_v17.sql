-- Estúdio Ikeda v17: private joint workspace, explicit membership; initial two stores.
-- One revision for the entire workspace prevents silent concurrent overwrites.
create table public.ikeda_members (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('admin','operator')),
  created_at timestamptz not null default now()
);
alter table public.ikeda_members enable row level security;
revoke all on public.ikeda_members from anon, authenticated;
grant select on public.ikeda_members to authenticated;
create policy "Read own membership" on public.ikeda_members for select to authenticated
using (auth.uid() is not null and email = lower(coalesce(auth.jwt()->>'email','')) and coalesce(auth.jwt()->>'is_anonymous','false')='false');

create function public.ikeda_is_member() returns boolean language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.ikeda_members where email=lower(coalesce(auth.jwt()->>'email','')));
$$;
revoke all on function public.ikeda_is_member() from public, anon;
grant execute on function public.ikeda_is_member() to authenticated;

create table public.ikeda_workspace (
  id integer primary key check (id=1),
  revision bigint not null default 1 check (revision>0),
  payload jsonb not null check (jsonb_typeof(payload)='object' and payload->>'schema'='17'),
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid()
);
alter table public.ikeda_workspace enable row level security;
revoke all on public.ikeda_workspace from anon, authenticated;
grant select, insert, update on public.ikeda_workspace to authenticated;
create policy "Members read workspace" on public.ikeda_workspace for select to authenticated using ((select public.ikeda_is_member()));
create policy "Members update workspace" on public.ikeda_workspace for update to authenticated using ((select public.ikeda_is_member())) with check ((select public.ikeda_is_member()));
create policy "Administrator imports initial workspace" on public.ikeda_workspace for insert to authenticated with check (exists(select 1 from public.ikeda_members where role='admin'));

create table public.ikeda_audit (
  id bigint generated always as identity primary key,
  revision bigint not null unique,
  actor_id uuid not null,
  actor_email text not null,
  recorded_at timestamptz not null default now(),
  changes jsonb not null
);
alter table public.ikeda_audit enable row level security;
revoke all on public.ikeda_audit from anon, authenticated;
grant select on public.ikeda_audit to authenticated;
create policy "Members read immutable audit" on public.ikeda_audit for select to authenticated using ((select public.ikeda_is_member()));
create schema if not exists ikeda_private;
revoke all on schema ikeda_private from public, anon, authenticated;

-- Enforce optimistic revision and prevent mutation/deletion of previously recorded offers.
-- Audit is generated exclusively in the DB, never supplied by the client.
create function ikeda_private.record_workspace() returns trigger language plpgsql security definer set search_path = '' as $$
declare old_campaigns jsonb; new_campaigns jsonb; entry record; previous jsonb; changed jsonb:='[]'; item jsonb; status text; prior_status text;
begin
  if auth.uid() is null or not exists(select 1 from public.ikeda_members where email=lower(coalesce(auth.jwt()->>'email',''))) then raise exception 'Access denied'; end if;
  if octet_length(new.payload::text)>4000000 then raise exception 'Workspace exceeds 4 MB metadata limit'; end if;
  if tg_op='INSERT' then
    if new.revision<>1 then raise exception 'Invalid initial revision'; end if;
    old_campaigns:='{}';
  else
    if new.id<>old.id or new.revision<>old.revision+1 then raise exception 'Revision conflict'; end if;
    old_campaigns:=coalesce(old.payload#>'{state,campaigns}','{}');
  end if;
  new_campaigns:=new.payload#>'{state,campaigns}';
  if jsonb_typeof(new_campaigns) is distinct from 'object' then raise exception 'Invalid campaigns'; end if;
  if tg_op='UPDATE' and exists(select 1 from jsonb_object_keys(old_campaigns) as k where not (new_campaigns ? k)) then raise exception 'Campaign deletion is not allowed'; end if;
  for entry in select key,value from jsonb_each(new_campaigns) loop
    previous:=old_campaigns->entry.key;
    if entry.value=previous then continue; end if;
    if entry.value->>'id' is distinct from entry.key or entry.value->>'store' not in ('irapuru','segunda') or jsonb_typeof(entry.value#>'{doc,products}') is distinct from 'array' or jsonb_array_length(entry.value#>'{doc,products}') not in (9,12,15) then raise exception 'Invalid campaign'; end if;
    status:=entry.value->>'state'; prior_status:=previous->>'state';
    if status is null or status not in ('draft','pending','approved','released','published','correction') then raise exception 'Invalid state'; end if;
    if tg_op='UPDATE' then
      if previous is null and status<>'draft' then raise exception 'New campaign must be draft'; end if;
      if prior_status in ('approved','released','published') and entry.value->'doc' is distinct from previous->'doc' then raise exception 'Report correction before editing protected version'; end if;
      if prior_status in ('released','published') and status not in (prior_status,'published','correction') then raise exception 'Invalid protected transition'; end if;
      if previous is not null and (entry.value->>'version')::int < (previous->>'version')::int then raise exception 'Version cannot decrease'; end if;
      if status in ('released','published','approved') and status is distinct from prior_status then
        if not exists(select 1 from jsonb_array_elements(entry.value->'events') e where e->>'action'='approve' and e->>'version'=entry.value->>'version' and length(trim(coalesce(e->>'reason','')))>0) then raise exception 'Approval reason required'; end if;
        if entry.value#>>'{doc,art_ok}' is distinct from 'true' or entry.value#>>'{doc,quality_standard}' is distinct from 'Ikeda padrão visual 2.0' or coalesce(entry.value#>>'{doc,name}','')='' or coalesce(entry.value#>>'{doc,theme}','')='' or coalesce(entry.value#>>'{doc,start}','')='' or coalesce(entry.value#>>'{doc,end}','')='' or entry.value#>>'{doc,start}'>entry.value#>>'{doc,end}' then raise exception 'Campaign review incomplete'; end if;
        for item in select value from jsonb_array_elements(entry.value#>'{doc,products}') loop
          if coalesce(item->>'name','')='' or item->>'review' is distinct from 'true' or item->>'rights' is distinct from 'true' or item->>'photo_stale'='true' or item->>'vision_status'='rejected' or coalesce(item->>'image','') !~ '^ikeda:[a-f0-9]{64}\.(png|jpg|webp)$' or coalesce(item->>'origin','') not in ('Foto oficial','Foto autorizada','Gerada por IA') or (item->>'origin'<>'Gerada por IA' and coalesce(item->>'source','')='') or jsonb_typeof(item->'price') is distinct from 'number' or jsonb_typeof(item->'old') is distinct from 'number' or (item->>'price')::numeric<=0 or (item->>'price')::numeric>(item->>'old')::numeric then raise exception 'Product review incomplete'; end if;
        end loop;
      end if;
    end if;
    changed:=changed||jsonb_build_array(jsonb_build_object('campaign',entry.key,'before',previous,'after',entry.value));
  end loop;
  new.updated_at:=now(); new.updated_by:=auth.uid();
  insert into public.ikeda_audit(revision,actor_id,actor_email,changes) values(new.revision,auth.uid(),lower(auth.jwt()->>'email'),jsonb_build_object('kind',case when tg_op='INSERT' then 'import' else 'save' end,'campaigns',changed,'library_changed',case when tg_op='INSERT' then true else new.payload->'settings' is distinct from old.payload->'settings' end));
  return new;
end $$;
revoke all on function ikeda_private.record_workspace() from public, anon, authenticated;
create trigger ikeda_workspace_audit before insert or update on public.ikeda_workspace for each row execute function ikeda_private.record_workspace();

-- Private content-addressed storage; users cannot replace or delete existing originals.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('ikeda-assets','ikeda-assets',false,6000000,array['image/jpeg','image/png','image/webp','font/ttf','application/octet-stream']) on conflict(id) do nothing;
create policy "Members read Ikeda assets" on storage.objects for select to authenticated using (bucket_id='ikeda-assets' and (select public.ikeda_is_member()));
create policy "Members upload hashed assets" on storage.objects for insert to authenticated with check (bucket_id='ikeda-assets' and (select public.ikeda_is_member()) and name ~ '^[a-f0-9]{64}\.(png|jpg|webp|ttf)$');

-- Quota checked server-side; callers cannot directly modify counters.
create table public.ikeda_usage (kind text not null, used_at timestamptz not null default now());
alter table public.ikeda_usage enable row level security;
revoke all on public.ikeda_usage from anon, authenticated;
grant select,insert,delete on public.ikeda_usage to service_role;
create function public.ikeda_reserve(p_kind text,p_limit integer,p_interval integer) returns boolean language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtext('ikeda-'||p_kind));
  delete from public.ikeda_usage where used_at<now()-interval '24 hours';
  if (select count(*) from public.ikeda_usage where kind=p_kind)>=p_limit or exists(select 1 from public.ikeda_usage where kind=p_kind and used_at>now()-make_interval(secs=>p_interval)) then return false; end if;
  insert into public.ikeda_usage(kind) values(p_kind); return true;
end $$;
revoke all on function public.ikeda_reserve(text,integer,integer) from public,anon,authenticated;
grant execute on function public.ikeda_reserve(text,integer,integer) to service_role;
