"use client";

import dynamic from "next/dynamic";

const GameBoard = dynamic(
  () => import("./GameBoard").then((mod) => mod.GameBoard),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950" />
    ),
  }
);

export function GameBoardLoader() {
  return <GameBoard />;
}
