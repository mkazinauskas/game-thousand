import { ReactNode } from "react";
import { Rank } from "@/lib/game/types";

const SKIN = "#f3cba5";
const GOLD = "#ffb938";
const IVORY = "#fdf8ec";
const INK = "#2b1a12";

const face = (
  <>
    <path d="M44 72h12v18q-6 6-12 0z" fill={SKIN} stroke="none" />
    <ellipse cx="50" cy="60" rx="13" ry="16" fill={SKIN} />
    <g fill="none">
      <path d="M41.5 54q3-2 6 0M52.5 54q3-2 6 0" />
      <path d="M50 58l-1.5 6h2.5" strokeWidth="0.9" />
    </g>
    <circle cx="44.7" cy="58" r="1.5" fill={INK} stroke="none" />
    <circle cx="55.3" cy="58" r="1.5" fill={INK} stroke="none" />
  </>
);

const smile = (
  <path d="M46 68.5q4 3.5 8 0" fill="none" stroke="#a8323a" strokeWidth="1.6" />
);

// clothes use currentColor, so each picture takes the colour of its suit
const robe = (
  <path d="M10 130c0-28 16-41 40-41s40 13 40 41z" fill="currentColor" />
);

const PICTURES: Partial<Record<Rank, ReactNode>> = {
  K: (
    <>
      <path d="M34 46v30q16 14 32 0V46z" fill="#8a8078" />
      {robe}
      <path d="M27 95q23 14 46 0l7 9q-30 20-60 0z" fill={IVORY} />
      <path d="M29 103v4M39 107v4M61 107v4M71 103v4" strokeWidth="2" />
      {face}
      <path
        d="M37 61c-1 22 6 37 13 37s14-15 13-37c-3 7-8 5-13 5s-10 2-13-5z"
        fill="#a79c92"
      />
      <path
        d="M50 66c-4-3-9-1-12 4 5 2 9 1 12-1 3 2 7 3 12 1-3-5-8-7-12-4z"
        fill="#c9c0b6"
      />
      <path
        d="M34 48l-4-21 11 10 9-17 9 17 11-10-4 21q-16-5-32 0z"
        fill={GOLD}
      />
      <circle cx="50" cy="39" r="3" fill="#c8203a" />
      <circle cx="40" cy="42" r="1.8" fill={IVORY} />
      <circle cx="60" cy="42" r="1.8" fill={IVORY} />
    </>
  ),
  Q: (
    <>
      <path
        d="M50 38c-15 0-20 11-19 24 1 16-3 28-6 36h50c-3-8-7-20-6-36 1-13-4-24-19-24z"
        fill="#c98a3a"
      />
      {robe}
      <path d="M34 91q16 26 32 0-16-6-32 0z" fill={SKIN} />
      {face}
      {smile}
      <path
        d="M36 57c1-10 6-14 14-15 8 1 13 5 14 15 2-14-4-20-14-20s-16 6-14 20z"
        fill="#c98a3a"
      />
      <path d="M35 43l-1-13 8 6 8-11 8 11 8-6-1 13q-15-6-30 0z" fill={GOLD} />
      <circle cx="50" cy="35" r="2.2" fill="#c8203a" />
      {/* amber beads */}
      <g fill={GOLD} strokeWidth="0.8">
        <circle cx="39" cy="92" r="2.5" />
        <circle cx="44" cy="96" r="2.8" />
        <circle cx="50" cy="98" r="3.2" />
        <circle cx="56" cy="96" r="2.8" />
        <circle cx="61" cy="92" r="2.5" />
      </g>
    </>
  ),
  J: (
    <>
      <path d="M34 46c-2 14-2 22 2 29h28c4-7 4-15 2-29z" fill="#6b3f22" />
      {robe}
      {face}
      {smile}
      <path d="M36 86l14 10 14-10 5 9-19 13-19-13z" fill={IVORY} />
      <path d="M66 36c4-14 12-20 19-20-1 10-6 19-17 25z" fill={IVORY} />
      <path d="M68 38q7-7 13-17" fill="none" />
      <path
        d="M31 48c-1-14 8-20 20-20s19 7 18 20q-19-7-38 0z"
        fill="currentColor"
      />
      <path d="M31 49q19-8 38 0v-6q-19-8-38 0z" fill={GOLD} />
    </>
  ),
};

export const hasPicture = (rank: Rank) => rank in PICTURES;

/** The jack, queen or king, filling the whole card behind its corner index. */
export function CourtPicture({ rank }: { rank: Rank }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 88 128"
      preserveAspectRatio="xMidYMax slice"
      stroke={INK}
      strokeWidth="1.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      className="absolute inset-0 size-full rounded-[inherit]"
    >
      {PICTURES[rank]}
    </svg>
  );
}
