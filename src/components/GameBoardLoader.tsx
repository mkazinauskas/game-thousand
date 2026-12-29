"use client";

import dynamic from "next/dynamic";

const GameBoard = dynamic(
  () => import("./GameBoard").then((mod) => mod.GameBoard),
  {
    ssr: false,
  }
);

export function GameBoardLoader() {
  return <GameBoard />;
}
