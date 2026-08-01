import React from "react";
import { Link } from "wouter";
import { useListCandidates } from "@workspace/api-client-react";
import { StatusBadge } from "../components/StatusBadge";
import { ScoreBadge } from "../components/ScoreBadge";

export function Drafts() {
  const { data: candidates, isLoading } = useListCandidates();

  // Filter for drafting or awaiting_approval
  const drafts = candidates?.filter(c => c.status === 'drafting' || c.status === 'awaiting_approval') || [];

  if (isLoading) {
    return <div className="font-mono text-muted-foreground">Loading drafts...</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">Drafts & Approvals</h1>
          <p className="font-sans text-muted-foreground">Articles in progress or ready for review.</p>
        </div>
        <div className="font-mono text-sm bg-muted px-3 py-1 rounded text-muted-foreground">
          {drafts.length} items
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {drafts.map(c => (
          <Link key={c.id} href={`/admin/candidates/${c.id}#article`} className="group block">
            <div className="bg-card border rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-full">
              <div className="relative aspect-video bg-muted">
                {c.thumbnailUrl ? (
                  <img src={c.thumbnailUrl} alt="thumb" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono text-xs">
                    No Image
                  </div>
                )}
                <div className="absolute top-3 left-3 flex gap-2">
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <div className="p-5 flex flex-col flex-1">
                <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-2">
                  {c.comedianName}
                </div>
                <h3 className="font-serif text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                  {c.title}
                </h3>
                <div className="mt-auto pt-4 border-t flex items-center justify-between">
                  <span className="text-sm font-medium text-primary flex items-center gap-1 group-hover:underline">
                    Edit Article →
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    Updated {new Date(c.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}

        {drafts.length === 0 && (
          <div className="col-span-full py-16 text-center text-muted-foreground italic font-serif text-lg bg-card border rounded-lg border-dashed">
            No drafts or pending approvals.
          </div>
        )}
      </div>
    </div>
  );
}
