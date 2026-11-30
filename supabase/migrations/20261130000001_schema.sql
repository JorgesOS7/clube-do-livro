-- Clube do Livro: primeira entrega
create type public.app_role as enum ('admin', 'moderator', 'reader');
create type public.profile_status as enum ('invited', 'active');
create type public.event_kind as enum ('meeting', 'social');
create type public.reaction_kind as enum ('love', 'laugh', 'thought', 'shock');
create type public.hidden_reason as enum ('spoiler', 'offensive', 'off_topic');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null,
  role public.app_role not null default 'reader',
  status public.profile_status not null default 'active',
  created_at timestamptz not null default now()
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role public.app_role not null check (role <> 'admin'),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  total_chapters int check (total_chapters > 0),
  cover_url text,
  month date not null unique check (month = date_trunc('month', month)::date)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  kind public.event_kind not null,
  title text not null,
  starts_at timestamptz not null,
  location text not null default '',
  description text not null default '',
  created_by uuid references public.profiles (id) on delete set null
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reaction_kind not null,
  primary key (post_id, user_id, kind)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  depth int not null default 0 check (depth between 0 and 2),
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_by uuid references public.profiles (id) on delete set null,
  hidden_reason public.hidden_reason
);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (comment_id, user_id)
);

create index on public.comments (post_id, created_at);
create index on public.events (starts_at);

-- Funções de apoio
create or replace function public.current_role() returns public.app_role
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role() in ('admin', 'moderator'), false) $$;

-- Calcula depth/valida nível ao inserir comentário
create or replace function public.comments_set_depth() returns trigger
language plpgsql as $$
declare parent_depth int;
begin
  if new.parent_id is null then
    new.depth := 0;
  else
    select depth into parent_depth from public.comments where id = new.parent_id and post_id = new.post_id;
    if parent_depth is null then raise exception 'comentário pai inválido'; end if;
    if parent_depth >= 2 then raise exception 'limite de 2 níveis de resposta'; end if;
    new.depth := parent_depth + 1;
  end if;
  return new;
end $$;
create trigger comments_depth before insert on public.comments
  for each row execute function public.comments_set_depth();

-- Criação do profile ao registrar usuário (convite ou primeiro admin)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invites%rowtype; is_first boolean;
begin
  select not exists (select 1 from public.profiles) into is_first;
  if is_first then
    insert into public.profiles (id, name, email, role, status)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), new.email, 'admin', 'active');
    return new;
  end if;
  select * into inv from public.invites
    where lower(email) = lower(new.email) and accepted_at is null and expires_at > now();
  if not found then raise exception 'cadastro apenas por convite'; end if;
  insert into public.profiles (id, name, email, role, status)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), new.email, inv.role, 'invited');
  update public.invites set accepted_at = now() where id = inv.id;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- RPCs
create or replace function public.set_member_role(target uuid, new_role public.app_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() <> 'admin' then raise exception 'apenas admin'; end if;
  if target = auth.uid() then raise exception 'não é possível alterar o próprio perfil'; end if;
  update public.profiles set role = new_role where id = target;
end $$;

create or replace function public.set_comment_hidden(comment uuid, hide boolean, reason public.hidden_reason default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'apenas moderação'; end if;
  if hide then
    if reason is null then raise exception 'motivo obrigatório'; end if;
    update public.comments set hidden_at = now(), hidden_by = auth.uid(), hidden_reason = reason where id = comment;
  else
    update public.comments set hidden_at = null, hidden_by = null, hidden_reason = null where id = comment;
  end if;
end $$;

-- View que esconde conteúdo oculto de quem não é staff
create or replace view public.comment_feed with (security_invoker = false) as
select
  c.id, c.post_id, c.parent_id, c.depth, c.created_at,
  (c.hidden_at is not null) as is_hidden,
  case when c.hidden_at is null or public.is_staff() then c.body end as body,
  case when c.hidden_at is null or public.is_staff() then c.author_id end as author_id,
  case when public.is_staff() then c.hidden_reason end as hidden_reason,
  case when public.is_staff() then c.hidden_by end as hidden_by,
  case when public.is_staff() then c.hidden_at end as hidden_at,
  (select count(*) from public.comment_likes l where l.comment_id = c.id) as likes,
  exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.user_id = auth.uid()) as liked_by_me
from public.comments c
where auth.uid() is not null;

-- RLS
alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.books enable row level security;
alter table public.events enable row level security;
alter table public.posts enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = public.current_role());

create policy invites_admin on public.invites for all to authenticated
  using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy books_read on public.books for select to authenticated using (true);
create policy books_admin on public.books for all to authenticated
  using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

create policy events_read on public.events for select to authenticated using (true);
create policy events_staff on public.events for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy posts_read on public.posts for select to authenticated using (true);
create policy posts_staff on public.posts for all to authenticated
  using (public.is_staff()) with check (public.is_staff() and author_id = auth.uid());

create policy reactions_read on public.reactions for select to authenticated using (true);
create policy reactions_own on public.reactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Leitor não lê a tabela diretamente (conteúdo oculto): só via comment_feed. Staff e autor leem.
create policy comments_read_staff on public.comments for select to authenticated using (public.is_staff());
create policy comments_insert on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy comments_delete_admin on public.comments for delete to authenticated using (public.current_role() = 'admin');

create policy likes_read on public.comment_likes for select to authenticated using (true);
create policy likes_own on public.comment_likes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Permissões de colunas: ocultar/reexibir só via RPC
revoke update on public.comments from authenticated;
