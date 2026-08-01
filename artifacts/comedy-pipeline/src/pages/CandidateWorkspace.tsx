import React, { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCandidate,
  useUpdateCandidate,
  getGetCandidateQueryKey
} from "@workspace/api-client-react";
import { StatusBadge } from "../components/StatusBadge";
import { ScoreBadge } from "../components/ScoreBadge";
import { TabResearch } from "./tabs/TabResearch";
import { TabScore } from "./tabs/TabScore";
import { TabArticle } from "./tabs/TabArticle";
import { TabSocial } from "./tabs/TabSocial";

export function CandidateWorkspace() {
  const { id: idStr } = useParams<{ id: string }>();
  const id = Number(idStr);

  const [activeTab, setActiveTab] = useState("info");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "") || "info";
    setActiveTab(hash);
  }, []);

  const setTab = (tab: string) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };

  const { data: candidate, isLoading } = useGetCandidate(id, {
    query: {
      queryKey: getGetCandidateQueryKey(id),
      refetchInterval: (q) => (q.state.data?.status === "researching" || q.state.data?.pipelineStatus === "running" ? 3000 : false),
    }
  });

  if (isLoading) return <div className="p-8 font-mono text-muted-foreground">Loading workspace...</div>;
  if (!candidate) return <div className="p-8 font-serif text-2xl">Candidate not found.</div>;

  const tabs = [
    { id: "info", label: "Info" },
    { id: "research", label: "Research" },
    { id: "score", label: "Score" },
    { id: "article", label: "Article" },
    { id: "social", label: "Social" },
  ];

  return (
    <div className="space-y-6">
      <header className="bg-card border rounded-lg p-6 shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="flex gap-6">
          {candidate.thumbnailUrl ? (
            <img src={candidate.thumbnailUrl} alt="thumb" className="w-48 h-27 object-cover rounded-md border" />
          ) : (
            <div className="w-48 h-27 bg-muted rounded-md flex items-center justify-center text-xs font-mono text-muted-foreground">
              No Image
            </div>
          )}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <StatusBadge status={candidate.status} />
            </div>
            <h1 className="font-serif text-3xl font-bold">{candidate.title || candidate.youtubeId}</h1>
            <p className="font-mono text-muted-foreground">{candidate.comedianName} · {candidate.releaseYear || "Unknown Year"}</p>
          </div>
        </div>
      </header>

      <nav className="flex space-x-1 border-b">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-6 py-3 font-mono text-sm uppercase tracking-wider font-medium transition-colors border-b-2
              ${activeTab === t.id 
                ? "border-primary text-primary" 
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
              }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="pt-4 pb-20">
        {activeTab === "info" && <TabInfo id={id} candidate={candidate} />}
        {activeTab === "research" && <TabResearch id={id} candidate={candidate} setTab={setTab} />}
        {activeTab === "score" && <TabScore id={id} candidate={candidate} />}
        {activeTab === "article" && <TabArticle id={id} candidate={candidate} />}
        {activeTab === "social" && <TabSocial id={id} candidate={candidate} />}
      </div>
    </div>
  );
}

function TabInfo({ id, candidate }: { id: number, candidate: any }) {
  const queryClient = useQueryClient();
  const updateCandidate = useUpdateCandidate();
  
  const [formData, setFormData] = useState({
    comedianName: candidate.comedianName || "",
    title: candidate.title || "",
    releaseYear: candidate.releaseYear || "",
    editorNotes: candidate.editorNotes || "",
    suggestedAngle: candidate.suggestedAngle || ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateCandidate.mutateAsync({ id, data: { ...formData, releaseYear: Number(formData.releaseYear) || undefined } });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
      alert("Saved");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <section className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold border-b pb-2">Edit Details</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Comedian</label>
                <input name="comedianName" value={formData.comedianName} onChange={handleChange} className="w-full px-3 py-2 border bg-background rounded font-sans focus:border-primary focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Title</label>
                <input name="title" value={formData.title} onChange={handleChange} className="w-full px-3 py-2 border bg-background rounded font-sans focus:border-primary focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Release Year</label>
                <input name="releaseYear" type="number" value={formData.releaseYear} onChange={handleChange} className="w-full px-3 py-2 border bg-background rounded font-sans focus:border-primary focus:outline-none" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Editor Notes</label>
              <textarea name="editorNotes" value={formData.editorNotes} onChange={handleChange} className="w-full px-3 py-2 border bg-background rounded font-sans focus:border-primary focus:outline-none min-h-[100px]" />
            </div>
            <div className="space-y-1">
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Suggested Angle</label>
              <textarea name="suggestedAngle" value={formData.suggestedAngle} onChange={handleChange} className="w-full px-3 py-2 border bg-background rounded font-sans focus:border-primary focus:outline-none min-h-[60px]" />
            </div>
            <button type="submit" disabled={updateCandidate.isPending} className="px-6 py-2 bg-foreground text-background font-medium rounded hover:bg-foreground/90 disabled:opacity-50">
              {updateCandidate.isPending ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </section>
      </div>

      <div className="space-y-6">
        <section className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold border-b pb-2">Raw Metadata</h2>
          {candidate.rawMetadata ? (
            <div className="grid grid-cols-2 gap-4 font-mono text-sm">
              <div><span className="text-muted-foreground block text-xs">Channel</span>{candidate.rawMetadata.channelTitle}</div>
              <div><span className="text-muted-foreground block text-xs">Published</span>{new Date(candidate.rawMetadata.publishedAt).toLocaleDateString()}</div>
              <div><span className="text-muted-foreground block text-xs">Views</span>{Number(candidate.rawMetadata.viewCount).toLocaleString()}</div>
              <div><span className="text-muted-foreground block text-xs">Likes</span>{Number(candidate.rawMetadata.likeCount).toLocaleString()}</div>
              <div><span className="text-muted-foreground block text-xs">Duration</span>{candidate.rawMetadata.duration}</div>
            </div>
          ) : (
            <p className="text-muted-foreground font-sans">No raw metadata fetched.</p>
          )}
          
          <div className="pt-4 border-t">
             <a href={candidate.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-mono text-sm inline-flex items-center gap-1">
               Open on YouTube ↗
             </a>
          </div>
        </section>
      </div>
    </div>
  );
}
