import React, { useState } from "react";
import { Link } from "wouter";
import { 
  useGetAdminStats, 
  useCreateCandidate, 
  useFetchCandidateMetadata,
  useListCandidates
} from "@workspace/api-client-react";
import { StatusBadge } from "../components/StatusBadge";

export function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetAdminStats();
  const { data: recent, isLoading: recentLoading } = useListCandidates();
  
  const createCandidate = useCreateCandidate();
  const fetchMetadata = useFetchCandidateMetadata();

  const [url, setUrl] = useState("");
  const [comedian, setComedian] = useState("");
  const [title, setTitle] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !comedian || !title) return;

    try {
      const candidate = await createCandidate.mutateAsync({ 
        data: { youtubeUrl: url, comedianName: comedian, specialTitle: title } 
      });
      
      // Auto-fetch metadata
      await fetchMetadata.mutateAsync({ id: candidate.id });
      
      setUrl("");
      setComedian("");
      setTitle("");
      // Stats and recent list should revalidate if we invalidate cache, but let's just let it be or wait for focus.
    } catch (err) {
      console.error(err);
    }
  };

  if (statsLoading || recentLoading) {
    return <div className="font-mono text-muted-foreground">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-4xl font-bold mb-2">Dashboard</h1>
        <p className="font-sans text-muted-foreground">Overview of the editorial pipeline.</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: "Total Candidates", value: stats?.totalCandidates },
          { label: "In Inbox", value: stats?.inInbox ?? 0 },
          { label: "In Research", value: stats?.inResearch ?? 0 },
          { label: "Awaiting Approval", value: stats?.awaitingApproval ?? 0 },
          { label: "Published", value: stats?.published ?? 0 },
          { label: "Subscribers", value: stats?.totalSubscribers },
        ].map((stat, i) => (
          <div key={i} className="bg-card border p-6 rounded-lg shadow-sm">
            <div className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-2">{stat.label}</div>
            <div className="font-serif text-3xl font-bold">{stat.value ?? '-'}</div>
          </div>
        ))}
      </div>

      {/* Quick Add */}
      <section className="bg-card border p-6 rounded-lg shadow-sm">
        <h2 className="font-serif text-xl font-bold mb-4">Add to Inbox</h2>
        <form onSubmit={handleAdd} className="flex flex-col md:flex-row gap-4">
          <input 
            type="url" 
            placeholder="YouTube URL" 
            value={url}
            onChange={e => setUrl(e.target.value)}
            className="flex-1 px-4 py-2 border rounded font-sans focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            required
          />
          <input 
            type="text" 
            placeholder="Comedian Name" 
            value={comedian}
            onChange={e => setComedian(e.target.value)}
            className="w-48 px-4 py-2 border rounded font-sans focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            required
          />
          <input 
            type="text" 
            placeholder="Special Title" 
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-48 px-4 py-2 border rounded font-sans focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            required
          />
          <button 
            type="submit"
            disabled={createCandidate.isPending || fetchMetadata.isPending}
            className="px-6 py-2 bg-primary text-primary-foreground font-sans font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {createCandidate.isPending ? "Adding..." : "Add"}
          </button>
        </form>
      </section>

      {/* Recent Candidates */}
      <section>
        <h2 className="font-serif text-xl font-bold mb-4">Recent Candidates</h2>
        <div className="bg-card border rounded-lg overflow-hidden">
          <table className="w-full text-left font-sans text-sm">
            <thead className="bg-muted/50 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Special</th>
                <th className="px-4 py-3 font-medium">Comedian</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recent?.slice(0, 10).map(c => (
                <tr key={c.id} className="hover:bg-muted/10 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground">{c.title || c.youtubeId}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.comedianName}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link 
                      href={`/admin/candidates/${c.id}`}
                      className="text-primary hover:text-primary/80 font-medium"
                    >
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
              {(!recent || recent.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground italic font-serif">
                    No candidates found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
