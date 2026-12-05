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
import { PageIntro } from "@/components/layout/PageIntro";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerFavourites } from "@/lib/supabase/favourites-server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Conta",
  description: "A sua conta WAVEO: perfil, favoritos sincronizados e sessão.",
};

export default async function ContaPage() {
  if (!isSupabaseConfigured()) redirect("/entrar");
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/entrar?next=/conta");

  const [profile, favourites] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, avatar_url, default_spot_slug")
      .eq("id", auth.user.id)
      .maybeSingle(),
    getServerFavourites(),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        eyebrow="Conta WAVEO"
        title="A sua conta"
        description="Perfil e favoritos sincronizados entre dispositivos. Sair da conta não apaga nada — os favoritos do servidor ficam guardados."
      />

      <AccountPanel
        email={auth.user.email ?? ""}
        displayName={profile.data?.display_name ?? ""}
        avatarUrl={profile.data?.avatar_url ?? null}
        defaultSpot={profile.data?.default_spot_slug ?? ""}
        favouritesCount={favourites.length}
      />
    </div>
  );
}
