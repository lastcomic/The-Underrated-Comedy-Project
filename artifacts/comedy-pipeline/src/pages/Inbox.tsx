import React from "react";
import { Link } from "wouter";
import { useListCandidates, useFetchCandidateMetadata, useDeleteCandidate } from "@workspace/api-client-react";
import { StatusBadge } from "../components/StatusBadge";
import { Trash2, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function Inbox() {
  const queryClient = useQueryClient();
  const { data: candidates, isLoading } = useListCandidates({ status: 'inbox' });
  
  const fetchMetadata = useFetchCandidateMetadata();
  const deleteCandidate = useDeleteCandidate();

  const handleFetch = async (id: number) => {
    try {
      await fetchMetadata.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["listCandidates"] });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this candidate?")) return;
    try {
      await deleteCandidate.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["listCandidates"] });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) {
    return <div className="font-mono text-muted-foreground">Loading inbox...</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">Inbox</h1>
          <p className="font-sans text-muted-foreground">Raw submissions awaiting initial research.</p>
        </div>
        <div className="font-mono text-sm bg-muted px-3 py-1 rounded text-muted-foreground">
          {candidates?.length || 0} items
        </div>
      </header>

      <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-left font-sans text-sm">
          <thead className="bg-muted/50 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium w-24">Thumb</th>
              <th className="px-4 py-3 font-medium">Special</th>
              <th className="px-4 py-3 font-medium">Comedian</th>
              <th className="px-4 py-3 font-medium">Added</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {candidates?.map(c => (
              <tr key={c.id} className="hover:bg-muted/10 transition-colors">
                <td className="px-4 py-3">
                  {c.thumbnailUrl ? (
                    <img src={c.thumbnailUrl} alt="thumb" className="w-16 h-9 object-cover rounded" />
                  ) : (
                    <div className="w-16 h-9 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                      {c.youtubeId}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 font-medium text-foreground">{c.title || c.youtubeId}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.comedianName}</td>
                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button 
                    onClick={() => handleFetch(c.id)}
                    disabled={fetchMetadata.isPending && fetchMetadata.variables?.id === c.id}
                    className="p-2 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-primary/10 inline-flex"
                    title="Fetch Metadata"
                  >
                    <RefreshCw className={`w-4 h-4 ${fetchMetadata.isPending && fetchMetadata.variables?.id === c.id ? "animate-spin" : ""}`} />
                  </button>
                  <Link 
                    href={`/admin/candidates/${c.id}`}
                    className="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-colors rounded font-medium inline-block text-xs"
                  >
                    Open
                  </Link>
                  <button 
                    onClick={() => handleDelete(c.id)}
                    className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded hover:bg-destructive/10 inline-flex"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {(!candidates || candidates.length === 0) && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground italic font-serif text-lg">
                  Inbox is empty.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
