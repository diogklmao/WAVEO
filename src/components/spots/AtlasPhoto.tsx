import "./atlas.css";
import Image from "next/image";
import Link from "next/link";
import { spotPhotos } from "@/lib/spot-media";

export function AtlasPhoto({ slug, name, priority = false }: { slug: string; name: string; priority?: boolean }) {
  const photo = spotPhotos[slug];
  if (!photo) return null;
  return (
    <figure className="atlas-photo">
      <Image src={`/img/spots/${slug}.webp`} alt={photo.alt} fill sizes="(max-width: 700px) 100vw, 52vw" priority={priority} />
      <figcaption className="glass glass-control">
        {name} <span aria-hidden="true">/</span> <Link href="/sobre#fotografias" aria-label={`Créditos da fotografia de ${name}`}>Fotografia ↗</Link>
      </figcaption>
    </figure>
  );
}
