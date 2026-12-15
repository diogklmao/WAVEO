"use client";

/**
 * WAVEO — botão de favorito.
 *
 * Os favoritos vivem no cliente (`localStorage` para convidados, conta para
 * quem tem sessão), pelo que o servidor não sabe se um spot é favorito. Para
 * evitar o efeito desagradável de um coração que aparece vazio e salta para
 * cheio depois da hidratação, o botão começa num estado neutro e assume o
 * estado real assim que o hook o conhece.
 */

import { useFavourites } from "@/hooks/useFavourites";
import { IconBookmark } from "@/components/icons";
import { cx } from "@/components/ui/Surface";
import type { ButtonHTMLAttributes, ComponentType } from "react";

export function FavouriteButton({
  slug,
  spotName,
  variant = "icon",
  as: Button = "button",
  className,
}: {
  slug: string;
  spotName: string;
  variant?: "icon" | "labelled";
  as?: "button" | ComponentType<ButtonHTMLAttributes<HTMLButtonElement>>;
  className?: string;
}) {
  const { isFavourite, toggle, ready } = useFavourites();
  const active = ready && isFavourite(slug);

  const label = active
    ? `Remover ${spotName} dos favoritos`
    : `Adicionar ${spotName} aos favoritos`;

  return (
    <Button
      type="button"
      onClick={() => toggle(slug)}
      disabled={!ready}
      aria-busy={!ready}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex items-center gap-2 rounded-full border disabled:cursor-wait disabled:opacity-70",
        Button === "button" && "transition-all active:scale-95",
        variant === "icon" ? "size-11 justify-center" : "min-h-11 px-4 py-2.5 text-sm font-medium",
        variant === "labelled"
          ? cx(
              "border-white/50 bg-white/55 text-mist-200 backdrop-blur-md hover:bg-white/70",
              active && "border-rose-300/60 bg-rose-50 text-rose-700 hover:bg-rose-100",
            )
          : active
            ? "border-rose-300/50 bg-rose-300/15 text-rose-200 hover:bg-rose-300/25"
            : "border-white/20 bg-white/10 text-white/60 backdrop-blur-md hover:border-white/35 hover:text-white",
        className,
      )}
    >
      <IconBookmark
        size={variant === "icon" ? 18 : 16}
        filled={active}
        className={cx("transition-transform", active && "scale-110")}
      />
      {variant === "labelled" ? (
        <span>{active ? "Guardado" : "Guardar spot"}</span>
      ) : null}
    </Button>
  );
}
