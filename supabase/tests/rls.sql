-- Executar: psql -v ON_ERROR_STOP=1 -f rls.sql (tudo em transação, termina com ROLLBACK)
begin;
create temp table results(name text, ok boolean);
grant all on results to public;
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
create or replace function pg_temp.reset() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claims', '', true); end $$;
create or replace function pg_temp.check(n text, ok boolean) returns void language plpgsql as $$
begin insert into results values (n, ok); end $$;
grant execute on all functions in schema pg_temp to public;

-- usuários: o primeiro vira admin; os demais exigem convite
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
 ('00000000-0000-0000-0000-0000000000a1','admin@t.com','{"name":"Admin"}','authenticated','authenticated');
select pg_temp.check('primeiro usuario vira admin', (select role='admin' from profiles where id='00000000-0000-0000-0000-0000000000a1'));

do $$ begin
  insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000ff','intruso@t.com','authenticated','authenticated');
  perform pg_temp.check('cadastro sem convite bloqueado', false);
exception when others then perform pg_temp.check('cadastro sem convite bloqueado', sqlerrm like '%apenas por convite%');
end $$;

insert into invites (email, role) values ('mod@t.com','moderator'), ('leitor@t.com','reader');
do $$ begin
  insert into invites (email, role) values ('x@t.com','admin');
  perform pg_temp.check('convite nunca admin', false);
exception when check_violation then perform pg_temp.check('convite nunca admin', true);
end $$;
insert into auth.users (id, email, aud, role) values
 ('00000000-0000-0000-0000-0000000000b1','mod@t.com','authenticated','authenticated'),
 ('00000000-0000-0000-0000-0000000000c1','leitor@t.com','authenticated','authenticated');

-- dados base (como superusuário)
insert into posts (id, author_id, title, body) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','P','corpo');
insert into comments (id, post_id, author_id, body) values
 ('00000000-0000-0000-0000-00000000e001','00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000c1','comentario do leitor');

-- leitor
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
do $$ declare n int; begin
  begin insert into posts (author_id,title,body) values (auth.uid(),'x','y'); perform pg_temp.check('leitor nao publica post', false);
  exception when others then perform pg_temp.check('leitor nao publica post', true); end;
  begin insert into events (kind,title,starts_at) values ('meeting','x',now()); perform pg_temp.check('leitor nao cria evento', false);
  exception when others then perform pg_temp.check('leitor nao cria evento', true); end;
  begin insert into books (title,author,month) values ('x','y',date_trunc('month',now())::date + interval '1 month'); perform pg_temp.check('leitor nao troca livro', false);
  exception when others then perform pg_temp.check('leitor nao troca livro', true); end;
  begin perform set_comment_hidden('00000000-0000-0000-0000-00000000e001', true, 'spoiler'); perform pg_temp.check('leitor nao oculta', false);
  exception when others then perform pg_temp.check('leitor nao oculta', true); end;
  begin perform set_member_role('00000000-0000-0000-0000-0000000000b1','admin'); perform pg_temp.check('leitor nao troca perfil', false);
  exception when others then perform pg_temp.check('leitor nao troca perfil', true); end;
  select count(*) into n from invites; perform pg_temp.check('leitor nao ve convites', n=0);
  -- reagir e comentar
  insert into reactions values ('00000000-0000-0000-0000-00000000f001', auth.uid(), 'love');
  insert into comments (id,post_id,author_id,body) values ('00000000-0000-0000-0000-00000000e002','00000000-0000-0000-0000-00000000f001',auth.uid(),'oi');
  perform pg_temp.check('leitor reage e comenta', true);
  begin insert into reactions values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','love'); perform pg_temp.check('nao reage por outro', false);
  exception when others then perform pg_temp.check('nao reage por outro', true); end;
  begin insert into comments (post_id,author_id,body) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','falso'); perform pg_temp.check('nao comenta como outro', false);
  exception when others then perform pg_temp.check('nao comenta como outro', true); end;
  begin delete from comments where id='00000000-0000-0000-0000-00000000e002';
    get diagnostics n = row_count;
    perform pg_temp.check('leitor nao exclui comentario', n=0);
  exception when others then perform pg_temp.check('leitor nao exclui comentario', true); end;
  begin update profiles set role='admin' where id=auth.uid(); perform pg_temp.check('leitor nao se promove', (select role from profiles where id=auth.uid())='reader');
  exception when others then perform pg_temp.check('leitor nao se promove', true); end;
end $$;
select pg_temp.reset();

-- moderador oculta; leitor nao ve conteudo
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select set_comment_hidden('00000000-0000-0000-0000-00000000e001', true, 'spoiler');
do $$ declare r record; begin
  select * into r from comment_feed where id='00000000-0000-0000-0000-00000000e001';
  perform pg_temp.check('moderador ve conteudo oculto', r.body is not null and r.hidden_reason='spoiler' and r.hidden_by is not null);
  begin perform set_comment_hidden('00000000-0000-0000-0000-00000000e001', true, null); perform pg_temp.check('motivo obrigatorio', false);
  exception when others then perform pg_temp.check('motivo obrigatorio', true); end;
  begin insert into events (kind,title,starts_at,created_by) values ('social','ok',now(),auth.uid()); perform pg_temp.check('moderador cria evento', true);
  exception when others then perform pg_temp.check('moderador cria evento', false); end;
  begin insert into books (title,author,month) values ('x','y',date_trunc('month',now())::date + interval '2 month'); perform pg_temp.check('moderador nao troca livro', false);
  exception when others then perform pg_temp.check('moderador nao troca livro', true); end;
  begin perform set_member_role('00000000-0000-0000-0000-0000000000c1','moderator'); perform pg_temp.check('moderador nao troca perfil', false);
  exception when others then perform pg_temp.check('moderador nao troca perfil', true); end;
end $$;
select pg_temp.reset();

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
do $$ declare r record; n int; begin
  select * into r from comment_feed where id='00000000-0000-0000-0000-00000000e001';
  perform pg_temp.check('leitor nao ve texto/autor/motivo ocultos', r.is_hidden and r.body is null and r.author_id is null and r.hidden_reason is null and r.hidden_by is null);
  select count(*) into n from comments where id='00000000-0000-0000-0000-00000000e001';
  perform pg_temp.check('leitor nao le tabela comments direto', n=0);
end $$;
select pg_temp.reset();

-- limite de 2 niveis
do $$ begin
  insert into comments (id,post_id,author_id,parent_id,body) values ('00000000-0000-0000-0000-00000000e010','00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-00000000e002','n1');
  insert into comments (id,post_id,author_id,parent_id,body) values ('00000000-0000-0000-0000-00000000e011','00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-00000000e010','n2');
  begin insert into comments (post_id,author_id,parent_id,body) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-00000000e011','n3'); perform pg_temp.check('limite de 2 niveis', false);
  exception when others then perform pg_temp.check('limite de 2 niveis', sqlerrm like '%2 níveis%'); end;
end $$;

-- admin
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform set_member_role('00000000-0000-0000-0000-0000000000c1','moderator');
  perform pg_temp.check('admin troca perfil', (select role from profiles where id='00000000-0000-0000-0000-0000000000c1')='moderator');
  insert into books (title,author,month) values ('Livro','Autor',date_trunc('month',now())::date + interval '3 month');
  perform pg_temp.check('admin troca livro', true);
  delete from comments where id='00000000-0000-0000-0000-00000000e002';
  perform pg_temp.check('admin exclui comentario', not exists (select 1 from comments where id='00000000-0000-0000-0000-00000000e002'));
  begin perform set_member_role(auth.uid(),'reader'); perform pg_temp.check('admin nao rebaixa a si', false);
  exception when others then perform pg_temp.check('admin nao rebaixa a si', true); end;
end $$;
select pg_temp.reset();

select name, case when ok then 'OK' else 'FALHOU' end as resultado from results order by ok, name;
rollback;
