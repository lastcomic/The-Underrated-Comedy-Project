import React from "react";

export function SectionCard({ title, content }: { title: string, content?: string | null }) {
  if (!content) return null;
  return (
    <div className="bg-card border rounded-lg p-5 shadow-sm space-y-2">
      <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h3>
      <p className="font-sans text-foreground whitespace-pre-wrap leading-relaxed">{content}</p>
    </div>
  );
}
