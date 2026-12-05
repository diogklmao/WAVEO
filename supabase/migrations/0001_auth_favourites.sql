-- =============================================================================
-- WAVEO — migração 0001: contas, perfis e favoritos no servidor
-- =============================================================================
-- Como aplicar: cole este ficheiro no SQL Editor do projeto Supabase e
-- execute. Ou, com o Supabase CLI ligado ao projeto: `supabase db push`.
--
-- Desenho:
--  - `profiles`: uma linha por utilizador (id = auth.users.id), criada
--    automaticamente pelo trigger em cada registo.
--  - `favourites`: (user_id, spot_slug). O slug é a única referência à praia;
--    os dados das praias continuam em `src/lib/spots.ts` e nunca são
--    duplicados aqui. A chave primária composta impede duplicados.
--  - RLS ativo nas duas tabelas: cada utilizador só vê e toca nas suas linhas.
--    A `service_role` nunca é usada pela aplicação.
-- =============================================================================

-- --- Perfis ---------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  default_spot_slug text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- --- Favoritos ------------------------------------------------------------

create table public.favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  spot_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, spot_slug)
);

create index favourites_user_created_idx
  on public.favourites (user_id, created_at desc);

-- --- Perfil automático no registo ------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(new.email, '@', 1)
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- --- Row Level Security ----------------------------------------------------

alter table public.profiles enable row level security;
alter table public.favourites enable row level security;

-- Perfis: cada utilizador lê e atualiza apenas o seu.
create policy "own profile read"
  on public.profiles for select
  using (auth.uid() = id);

create policy "own profile update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Favoritos: propriedade total (ler, adicionar, remover). Não há UPDATE —
-- favoritos adicionam-se e removem-se, nunca se editam.
create policy "own favourites read"
  on public.favourites for select
  using (auth.uid() = user_id);

create policy "own favourites add"
  on public.favourites for insert
  with check (auth.uid() = user_id);

create policy "own favourites remove"
  on public.favourites for delete
  using (auth.uid() = user_id);
