import Image from "next/image";

export function Wordmark() {
  return (
    <span className="wordmark">
      <Image src="/img/waveo.svg" alt="" width={52} height={48} unoptimized />
      WAVEO
    </span>
  );
}
