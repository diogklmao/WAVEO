-- =============================================================================
-- WAVEO — migração 0002: avatar de perfil e perfil vindo do OAuth
-- =============================================================================
-- Como aplicar: cole este ficheiro no SQL Editor do projeto Supabase (depois
-- da 0001) e execute. Ou: `supabase db push`.
--
-- O que acrescenta:
--  - `profiles.avatar_url` — URL pública da imagem no bucket `avatars`.
--    A imagem em si NÃO vive na tabela; só a referência.
--  - bucket `avatars` público para leitura (um avatar é mostrado a quem vê o
--    site) e escrevível APENAS pelo dono, numa pasta com o seu uid. Limite de
--    1 MB e apenas JPEG/PNG/WebP.
--  - trigger de registo atualizado para aproveitar o nome e a fotografia que o
--    Google devolve no primeiro início de sessão.
-- =============================================================================

-- --- Coluna do avatar -------------------------------------------------------

alter table public.profiles
  add column if not exists avatar_url text;

-- --- Perfil automático no registo (inclui OAuth) ----------------------------
-- Mantém a mesma função da 0001 mas passa a preferir `full_name` (Google) ao
-- prefixo do email, e copia a fotografia do fornecedor quando existir.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(new.email, '@', 1)
    ),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- --- Bucket de avatares -----------------------------------------------------
-- `public = true` significa que a leitura do ficheiro não exige sessão. Isso é
-- intencional: o avatar aparece na interface pública. A escrita continua
-- protegida pelas políticas abaixo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars public read" on storage.objects;
drop policy if exists "avatars own insert" on storage.objects;
drop policy if exists "avatars own update" on storage.objects;
drop policy if exists "avatars own delete" on storage.objects;

-- Qualquer pessoa lê os avatares (é o objetivo de um avatar público).
create policy "avatars public read"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Só o dono escreve na pasta `<uid>/…`. O caminho é montado pelo servidor a
-- partir de `auth.uid()`, nunca a partir de dados do cliente.
create policy "avatars own insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars own update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars own delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
