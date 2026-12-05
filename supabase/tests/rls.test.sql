-- =============================================================================
-- WAVEO — testes de RLS (perfis e favoritos)
-- =============================================================================
-- Testa SELECT, INSERT, UPDATE e DELETE separadamente, com dois utilizadores
-- distintos e com o papel `anon`. Tudo corre dentro de uma transação que
-- termina em ROLLBACK: não fica nenhum dado de teste na base de dados.
--
-- Como correr:
--   - Recomendado: SQL Editor do projeto Supabase → cole este ficheiro → Run.
--   - Em alternativa, com a connection string do projeto:
--       psql "$SUPABASE_DB_URL" -f supabase/tests/rls.test.sql
--     (Project Settings → Database → Connection string).
--
-- Requer que as migrações 0001 e 0002 já estejam aplicadas. Se alguma
-- asserção falhar, a execução para com uma mensagem a indicar a política em
-- falta; um resultado sem mensagens e sem erro significa que passou tudo.
-- =============================================================================

begin;

-- --- Fixtures ---------------------------------------------------------------
-- Inserir em `auth.users` dispara o trigger que cria o perfil, tal como num
-- registo real (email ou Google). A senha fica vazia de propósito: estas
-- contas nunca conseguem autenticar-se e são apagadas no ROLLBACK.

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
values
  (
    '00000000-0000-4000-8000-00000000000a',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'rls-a@waveo.test', '',
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Utilizador A"}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-00000000000b',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'rls-b@waveo.test', '',
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Utilizador B"}'::jsonb
  );

-- Favoritos iniciais, inseridos como dono da tabela (ignora o RLS).
insert into public.favourites (user_id, spot_slug)
values
  ('00000000-0000-4000-8000-00000000000a', 'ericeira'),
  ('00000000-0000-4000-8000-00000000000b', 'peniche');

-- =============================================================================
-- Utilizador A
-- =============================================================================

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}',
  true
);

do $$
declare
  n int;
  affected int;
begin
  -- SELECT: vê apenas o seu perfil.
  select count(*) into n from public.profiles;
  if n <> 1 then
    raise exception 'profiles SELECT — esperava 1 perfil, obteve %', n;
  end if;
  if not exists (
    select 1 from public.profiles
    where id = '00000000-0000-4000-8000-00000000000a'
  ) then
    raise exception 'profiles SELECT — não vê o próprio perfil';
  end if;

  -- SELECT: vê apenas os seus favoritos.
  select count(*) into n from public.favourites;
  if n <> 1 then
    raise exception 'favourites SELECT — esperava 1 favorito, obteve %', n;
  end if;
  if not exists (
    select 1 from public.favourites
    where user_id = '00000000-0000-4000-8000-00000000000a'
      and spot_slug = 'ericeira'
  ) then
    raise exception 'favourites SELECT — não vê o próprio favorito';
  end if;

  -- UPDATE: pode atualizar o seu perfil.
  update public.profiles
     set display_name = 'A atualizado'
   where id = '00000000-0000-4000-8000-00000000000a';
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'profiles UPDATE — esperava 1 linha, atualizou %', affected;
  end if;

  -- UPDATE: não consegue tocar no perfil de B (o RLS filtra a linha).
  update public.profiles
     set display_name = 'intruso'
   where id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'profiles UPDATE — atualizou o perfil de outro utilizador';
  end if;

  -- INSERT: pode adicionar um favorito seu.
  insert into public.favourites (user_id, spot_slug)
  values ('00000000-0000-4000-8000-00000000000a', 'matosinhos');

  -- INSERT: a chave primária composta impede duplicados.
  begin
    insert into public.favourites (user_id, spot_slug)
    values ('00000000-0000-4000-8000-00000000000a', 'matosinhos');
    raise exception 'favourites INSERT — o duplicado foi aceite';
  exception
    when unique_violation then null;
  end;

  -- DELETE: não apaga o favorito de B.
  delete from public.favourites
   where user_id = '00000000-0000-4000-8000-00000000000b'
     and spot_slug = 'peniche';
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'favourites DELETE — apagou o favorito de outro utilizador';
  end if;
end;
$$;

-- INSERT de perfil para outro utilizador: negado pelo RLS.
do $$
declare
  denied boolean := false;
begin
  begin
    insert into public.profiles (id, display_name)
    values ('00000000-0000-4000-8000-00000000000b', 'intruso');
  exception
    when insufficient_privilege then denied := true;
  end;
  if not denied then
    raise exception 'profiles INSERT — criou o perfil de outro utilizador';
  end if;
end;
$$;

-- INSERT de favorito para outro utilizador: negado pelo RLS.
do $$
declare
  denied boolean := false;
begin
  begin
    insert into public.favourites (user_id, spot_slug)
    values ('00000000-0000-4000-8000-00000000000b', 'nazare');
  exception
    when insufficient_privilege then denied := true;
  end;
  if not denied then
    raise exception 'favourites INSERT — criou um favorito para outro utilizador';
  end if;
end;
$$;

-- UPDATE de favoritos: nenhuma política o permite, logo é negado.
do $$
declare
  denied boolean := false;
begin
  begin
    update public.favourites
       set spot_slug = 'nazare'
     where user_id = '00000000-0000-4000-8000-00000000000a';
  exception
    when insufficient_privilege then denied := true;
  end;
  if not denied then
    raise exception 'favourites UPDATE — a operação foi permitida';
  end if;
end;
$$;

-- =============================================================================
-- Utilizador B
-- =============================================================================

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}',
  true
);

do $$
declare
  n int;
begin
  -- O perfil de B não foi alterado por A.
  select count(*) into n
    from public.profiles
   where id = '00000000-0000-4000-8000-00000000000b'
     and display_name = 'Utilizador B';
  if n <> 1 then
    raise exception 'profiles UPDATE — A conseguiu alterar o perfil de B';
  end if;

  -- B vê apenas o seu favorito; o de A não aparece.
  select count(*) into n from public.favourites;
  if n <> 1 then
    raise exception 'favourites SELECT (B) — esperava 1 favorito, obteve %', n;
  end if;
  if exists (
    select 1 from public.favourites
    where user_id = '00000000-0000-4000-8000-00000000000a'
  ) then
    raise exception 'favourites SELECT (B) — vê favoritos de A';
  end if;
end;
$$;

-- =============================================================================
-- Anónimo
-- =============================================================================

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare
  n int;
  denied boolean := false;
begin
  select count(*) into n from public.profiles;
  if n <> 0 then
    raise exception 'profiles SELECT (anon) — viu % perfis', n;
  end if;

  select count(*) into n from public.favourites;
  if n <> 0 then
    raise exception 'favourites SELECT (anon) — viu % favoritos', n;
  end if;

  begin
    insert into public.favourites (user_id, spot_slug)
    values ('00000000-0000-4000-8000-00000000000a', 'nazare');
  exception
    when insufficient_privilege then denied := true;
  end;
  if not denied then
    raise exception 'favourites INSERT (anon) — foi permitido';
  end if;
end;
$$;

reset role;

rollback;
