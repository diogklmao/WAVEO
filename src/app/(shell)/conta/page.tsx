/**
 * WAVEO — conta.
 *
 * Única página protegida da aplicação: sem sessão, redireciona para a
 * entrada (guardando o destino). Com sessão, mostra o perfil, a contagem
 * de favoritos sincronizados e a saída — e corre a migração dos favoritos
 * de convidado uma vez, sem perdas (ver `FavouritesSyncRunner`).
 */

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPanel } from "./panel";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerFavourites } from "@/lib/supabase/favourites-server";
import { getCurrentUser, readProfile } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Conta",
  description: "A sua conta WAVEO: perfil, favoritos sincronizados e sessão.",
};

export default async function ContaPage() {
  if (!isSupabaseConfigured()) redirect("/entrar");
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/conta");

  const [profile, favourites] = await Promise.all([
    readProfile(user.id),
    getServerFavourites(),
  ]);

  return (
    <div className="account-profile">
      <header>
        <p className="chapter-label">Conta WAVEO</p>
        <h1>A sua conta</h1>
        <p>Escolha a praia inicial e consulte os favoritos da conta.</p>
      </header>

      <AccountPanel
        email={user.email ?? ""}
        displayName={profile.data?.display_name ?? ""}
        avatarUrl={profile.data?.avatar_url ?? null}
        defaultSpot={profile.data?.default_spot_slug ?? ""}
        favouritesCount={favourites.length}
      />
    </div>
  );
}
