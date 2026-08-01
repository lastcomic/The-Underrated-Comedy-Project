import React from "react";

export function ScoreBadge({ score }: { score: number | undefined | null }) {
  if (score === undefined || score === null) return null;

  let bgClass = "bg-primary text-primary-foreground"; // 0-40
  if (score > 40 && score <= 65) {
    bgClass = "bg-amber-700 text-primary-foreground"; // amber #B45309
  } else if (score > 65) {
    bgClass = "bg-secondary text-secondary-foreground"; // navy #0D1B2A
  }

  return (
    <span className={`inline-flex items-center justify-center font-mono font-bold px-2 py-0.5 rounded text-sm ${bgClass}`}>
      {score}/100
    </span>
  );
}
