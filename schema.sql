-- Twigo: complete database setup. Paste the whole file into Supabase > SQL Editor > Run.

create table if not exists trees(
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(name)<=30),
  pub jsonb not null,
  reveal_at timestamptz not null,
  owner_hash text not null);

create table if not exists items(
  id bigserial primary key,
  tree_id uuid not null references trees on delete cascade,
  kind text not null check(kind in('ball','star','bell','cane','flake','orange','bow','gift')),
  color text not null check(color ~ '^#[0-9a-f]{6}$'),
  data text not null check(length(data)<=3600000),
  created_at timestamptz not null default now());

alter table trees enable row level security;
alter table items enable row level security;   -- no policies: the site only uses the functions below

create or replace function h(t text) returns text language sql immutable as
$$select encode(sha256(convert_to(t,'UTF8')),'hex')$$;

create or replace function create_tree(p_name text,p_pub jsonb,p_reveal timestamptz,p_token text) returns uuid
language sql security definer set search_path=public as $$
  insert into trees(name,pub,reveal_at,owner_hash)
  values(p_name,p_pub,least(p_reveal,now()+interval '370 days'),h(p_token)) returning id $$;

create or replace function get_tree(p_id uuid) returns json
language sql security definer set search_path=public as $$
  select json_build_object('name',name,'pub',pub,'reveal_at',reveal_at,'items',
    coalesce((select json_agg(json_build_object('id',i.id,'kind',i.kind,'color',i.color,
      'early',i.created_at<=t.reveal_at) order by i.id) from items i where i.tree_id=t.id),'[]'::json))
  from trees t where id=p_id $$;

drop function if exists add_item(uuid,text,text,text);
create function add_item(p_tree uuid,p_kind text,p_color text,p_data text) returns bigint
language plpgsql security definer set search_path=public as $$
declare new_id bigint;
begin
  if (select count(*) from items where tree_id=p_tree)>=200 then raise 'This tree is full'; end if;
  insert into items(tree_id,kind,color,data) values(p_tree,p_kind,p_color,p_data) returning id into new_id;
  return new_id;
end $$;

create or replace function open_item(p_id bigint,p_token text) returns text
language sql security definer set search_path=public as $$
  select i.data from items i join trees t on t.id=i.tree_id
  where i.id=p_id and t.owner_hash=h(p_token) and now()>=t.reveal_at $$;

create or replace function delete_item(p_id bigint,p_token text) returns void
language sql security definer set search_path=public as $$
  delete from items i using trees t where i.id=p_id and t.id=i.tree_id and t.owner_hash=h(p_token) $$;

-- auto-delete every tree 14 days after its reveal date
create extension if not exists pg_cron;
select cron.schedule('cleanup','0 3 * * *',$$delete from public.trees where reveal_at < now() - interval '14 days'$$);