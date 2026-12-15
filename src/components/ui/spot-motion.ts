// Durações em milissegundos e deslocamentos em píxeis.
export const spotMotion = {
  stretch: 10,
  reveal: 390,
  revealDistance: 14,
  revealStagger: 48,
  photo: 540,
  refraction: 0.075,
  letter: 340,
  stagger: 9,
  rise: "0.16em",
  score: 450,
  reading: 510,
  reflection: 0.024,
  easeOut: "cubic-bezier(.2,.72,.24,1)",
} as const;

export function lightDevice() {
  const { deviceMemory, connection } = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return navigator.hardwareConcurrency <= 4 || (deviceMemory ?? 8) <= 4 || connection?.saveData === true;
}

// As leituras que mudam no mesmo instante partilham um único observador.
const playing = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;
const reduced = typeof window === "undefined" ? null : matchMedia("(prefers-reduced-motion: reduce), (update: slow)");

function finishAll() {
  for (const finish of playing.values()) finish();
}

export function whileVisible(element: HTMLElement, finish: () => void) {
  if (!reduced || document.hidden || reduced.matches || !window.IntersectionObserver) return null;
  const bounds = element.getBoundingClientRect();
  if (bounds.bottom <= 0 || bounds.top >= innerHeight ||
      bounds.right <= 0 || bounds.left >= innerWidth || !bounds.height) {
    return null;
  }
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) playing.get(entry.target)?.();
      }
    });
    document.addEventListener("visibilitychange", finishAll);
    reduced.addEventListener("change", finishAll);
  }
  playing.set(element, finish);
  observer.observe(element);
  return () => {
    if (playing.get(element) !== finish) return;
    observer?.unobserve(element);
    playing.delete(element);
    if (playing.size) return;
    observer?.disconnect();
    observer = undefined;
    document.removeEventListener("visibilitychange", finishAll);
    reduced.removeEventListener("change", finishAll);
  };
}
