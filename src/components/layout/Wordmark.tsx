import { useId } from "react";

export function Wordmark() {
  const sky = useId();
  return (
    <span className="wordmark">
      <svg viewBox="0 0 52 48" width="52" height="48" aria-hidden="true">
        <defs>
          <linearGradient id={sky} x2="0%" y2="100%">
            <stop stopColor="#ffe17b" />
            <stop offset="1" stopColor="#ff9a60" />
          </linearGradient>
        </defs>
        <path fill={`url(#${sky})`} d="M5 25a21 21 0 1 1 42 0c-6-3-10-2-16 0s-10 2-15 0-7-2-11 0Z" />
        <path fill="#ff9072" d="M1 30q8-6 17-2t17 0q8-3 16 0l-4 3q-6-2-12 1-9 4-18 0-7-3-16 0Z" />
        <path fill="#ec6092" d="M5 36q7-4 14-1t15 0q7-3 13-1l-5 4q-3-1-8 1-8 3-16-1-5-2-11 0Z" />
        <path fill="#b46daa" d="M13 42q5-1 10 1t13-1q-10 9-23 0Z" />
      </svg>
      WAVEO
    </span>
  );
}
