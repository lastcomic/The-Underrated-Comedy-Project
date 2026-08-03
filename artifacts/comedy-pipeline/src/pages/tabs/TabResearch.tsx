import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useGetResearchPacket,
  useRunCandidateResearch,
  useUpdateCandidate,
  getGetCandidateQueryKey,
} from "@workspace/api-client-react";
import { SectionCard } from "../../components/SectionCard";
import { AlertTriangle, Loader2, Plus, Trash2, CheckCircle2, Circle, ExternalLink } from "lucide-react";

type Source = {
  id: number;
  url: string;
  title: string | null;
  publisher: string | null;
  pubDate: string | null;
  notes: string | null;
  verified: boolean;
  retrievedAt: string;
  candidateId?: number | null;
  researchPacketId?: number | null;
};

const API_BASE = "/api";
const getToken = () => localStorage.getItem("admin_token");

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export function TabResearch({ id, candidate, setTab }: { id: number; candidate: any; setTab: (t: string) => void }) {
  const queryClient = useQueryClient();
  const { data: packet, isLoading: packetLoading } = useGetResearchPacket(id);
  const runResearch = useRunCandidateResearch();
  const updateCandidate = useUpdateCandidate();

  // Source material / transcript state
  const [sourceMaterial, setSourceMaterial] = useState<string>(candidate.sourceMaterial || "");
  const [materialSaving, setMaterialSaving] = useState(false);

  // Sources list
  const sourcesKey = ["sources", id];
  const { data: sources = [], isLoading: sourcesLoading } = useQuery<Source[]>({
    queryKey: sourcesKey,
    queryFn: () => apiFetch(`/candidates/${id}/sources`),
  });

  // New source form
  const [showAddSource, setShowAddSource] = useState(false);
  const [newSource, setNewSource] = useState({ url: "", title: "", publisher: "", pubDate: "", notes: "", verified: false });

  const addSourceMutation = useMutation({
    mutationFn: (data: typeof newSource) => apiFetch(`/candidates/${id}/sources`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sourcesKey });
      setNewSource({ url: "", title: "", publisher: "", pubDate: "", notes: "", verified: false });
      setShowAddSource(false);
    },
  });

  const deleteSourceMutation = useMutation({
    mutationFn: (sourceId: number) => apiFetch(`/sources/${sourceId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  });

  const toggleVerifiedMutation = useMutation({
    mutationFn: ({ sourceId, verified }: { sourceId: number; verified: boolean }) =>
      apiFetch(`/sources/${sourceId}`, { method: "PATCH", body: JSON.stringify({ verified }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  });

  const handleSaveMaterial = async () => {
    if (sourceMaterial === (candidate.sourceMaterial || "")) return;
    setMaterialSaving(true);
    try {
      await updateCandidate.mutateAsync({ id, data: { sourceMaterial } as any });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
    } finally {
      setMaterialSaving(false);
    }
  };

  const handleRun = async () => {
    try {
      await runResearch.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: sourcesKey });
    } catch (err) {
      console.error(err);
    }
  };

  const handleUseAngle = async (angle: string) => {
    try {
      await updateCandidate.mutateAsync({ id, data: { suggestedAngle: angle } });
      setTab("article");
    } catch (err) {
      console.error(err);
    }
  };

  const isRunning = candidate.status === "researching" || candidate.pipelineStatus === "running";

  return (
    <div className="space-y-10">
      {/* Source Material */}
      <section className="bg-card border rounded-lg p-6 space-y-3">
        <h3 className="font-serif text-lg font-bold">Source Material</h3>
        <p className="font-sans text-sm text-muted-foreground">
          Paste transcript excerpts, viewer comments, or any raw text you want the AI to use for research.
          This supplements YouTube metadata but never replaces your editorial judgment.
        </p>
        <textarea
          value={sourceMaterial}
          onChange={e => setSourceMaterial(e.target.value)}
          onBlur={handleSaveMaterial}
          rows={8}
          className="w-full px-4 py-3 border rounded font-mono text-sm leading-relaxed focus:outline-none focus:border-primary resize-y"
          placeholder="Paste transcript, comments, or other source material here..."
        />
        {materialSaving && <p className="font-mono text-xs text-muted-foreground">Saving...</p>}
      </section>

      {/* Sources */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-bold">Sources</h3>
          <button
            onClick={() => setShowAddSource(v => !v)}
            className="flex items-center gap-2 px-4 py-2 text-sm border rounded font-medium hover:bg-muted/30 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Source
          </button>
        </div>

        {showAddSource && (
          <div className="bg-muted/20 border rounded-lg p-5 space-y-4">
            <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground font-bold">New Source</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-mono text-xs text-muted-foreground">URL *</label>
                <input
                  value={newSource.url}
                  onChange={e => setNewSource(p => ({ ...p, url: e.target.value }))}
                  className="w-full px-3 py-2 border rounded font-sans text-sm focus:outline-none focus:border-primary"
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-xs text-muted-foreground">Title</label>
                <input
                  value={newSource.title}
                  onChange={e => setNewSource(p => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-2 border rounded font-sans text-sm focus:outline-none focus:border-primary"
                  placeholder="Article or page title"
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-xs text-muted-foreground">Publisher</label>
                <input
                  value={newSource.publisher}
                  onChange={e => setNewSource(p => ({ ...p, publisher: e.target.value }))}
                  className="w-full px-3 py-2 border rounded font-sans text-sm focus:outline-none focus:border-primary"
                  placeholder="Publication name"
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-xs text-muted-foreground">Publication Date</label>
                <input
                  type="date"
                  value={newSource.pubDate}
                  onChange={e => setNewSource(p => ({ ...p, pubDate: e.target.value }))}
                  className="w-full px-3 py-2 border rounded font-sans text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-mono text-xs text-muted-foreground">Relevant Notes</label>
                <textarea
                  value={newSource.notes}
                  onChange={e => setNewSource(p => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2 border rounded font-sans text-sm focus:outline-none focus:border-primary min-h-[60px]"
                  placeholder="What's relevant about this source?"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSource.verified}
                    onChange={e => setNewSource(p => ({ ...p, verified: e.target.checked }))}
                    className="w-4 h-4 accent-primary"
                  />
                  <span className="font-sans text-sm">I have verified this source</span>
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => addSourceMutation.mutate(newSource)}
                disabled={!newSource.url || addSourceMutation.isPending}
                className="px-5 py-2 bg-primary text-primary-foreground text-sm font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {addSourceMutation.isPending ? "Saving..." : "Add Source"}
              </button>
              <button onClick={() => setShowAddSource(false)} className="px-5 py-2 text-sm border rounded hover:bg-muted/30">
                Cancel
              </button>
            </div>
          </div>
        )}

        {sourcesLoading ? (
          <p className="font-mono text-sm text-muted-foreground">Loading sources...</p>
        ) : sources.length === 0 ? (
          <p className="font-serif italic text-muted-foreground text-sm py-4 border border-dashed rounded text-center">
            No sources yet. Add one manually or run AI research to generate suggestions.
          </p>
        ) : (
          <div className="space-y-3">
            {sources.map(source => (
              <div key={source.id} className="bg-card border rounded-lg p-4 flex items-start gap-4">
                <button
                  onClick={() => toggleVerifiedMutation.mutate({ sourceId: source.id, verified: !source.verified })}
                  className="mt-0.5 flex-shrink-0 text-muted-foreground hover:text-primary transition-colors"
                  title={source.verified ? "Mark unverified" : "Mark verified"}
                >
                  {source.verified
                    ? <CheckCircle2 className="w-5 h-5 text-green-600" />
                    : <Circle className="w-5 h-5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-sans font-medium text-sm text-foreground hover:text-primary transition-colors truncate"
                    >
                      {source.title || source.url}
                    </a>
                    <ExternalLink className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  </div>
                  <div className="flex flex-wrap gap-3 mt-1 font-mono text-xs text-muted-foreground">
                    {source.publisher && <span>{source.publisher}</span>}
                    {source.pubDate && <span>{source.pubDate}</span>}
                    {source.researchPacketId && !source.candidateId && <span className="text-blue-600">AI-suggested</span>}
                    {!source.verified && <span className="text-amber-600">Unverified</span>}
                  </div>
                  {source.notes && (
                    <p className="font-sans text-xs text-muted-foreground mt-1 italic">{source.notes}</p>
                  )}
                </div>
                <button
                  onClick={() => { if (confirm("Delete this source?")) deleteSourceMutation.mutate(source.id); }}
                  className="flex-shrink-0 text-muted-foreground hover:text-destructive transition-colors p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Research */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-t pt-6">
          <h3 className="font-serif text-xl font-bold">AI Research Packet</h3>
          <button
            onClick={handleRun}
            disabled={runResearch.isPending || isRunning}
            className="px-5 py-2 bg-primary text-primary-foreground text-sm font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {(runResearch.isPending || isRunning) && <Loader2 className="w-4 h-4 animate-spin" />}
            {packetLoading || !packet ? "Run AI Research" : "Re-run Research"}
          </button>
        </div>

        {isRunning && (
          <div className="flex flex-col items-center py-16 space-y-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="font-serif text-xl animate-pulse">Research in progress...</p>
            <p className="font-mono text-sm text-muted-foreground">This takes 30–60 seconds.</p>
          </div>
        )}

        {!isRunning && !packet && !packetLoading && (
          <div className="py-12 text-center border border-dashed rounded-lg">
            <p className="font-serif text-xl italic text-muted-foreground mb-2">No research packet yet.</p>
            <p className="font-sans text-sm text-muted-foreground">Add source material above, then run AI Research.</p>
          </div>
        )}

        {!isRunning && packet && (
          <div className="space-y-8">
            {packet.claimsRequiringVerification && (
              <div className="bg-amber-50 border-l-4 border-amber-500 p-5 rounded-r-lg space-y-2">
                <div className="flex items-center gap-2 text-amber-800 font-bold">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-mono text-sm uppercase tracking-wider">Claims Requiring Verification</span>
                </div>
                <p className="font-sans text-sm text-amber-900 whitespace-pre-wrap">{packet.claimsRequiringVerification}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SectionCard title="Factual Summary" content={packet.factualSummary ?? undefined} />
              <SectionCard title="Career Context" content={packet.careerContext ?? undefined} />
              <SectionCard title="Release Context" content={packet.releaseContext ?? undefined} />
              <SectionCard title="Existing Coverage" content={packet.existingCoverage ?? undefined} />
              <SectionCard title="Viewer Reaction Themes" content={packet.viewerReactionThemes ?? undefined} />
              <SectionCard title="Distinctive Qualities" content={packet.distinctiveQualities ?? undefined} />
              <SectionCard title="Why Overlooked" content={packet.whyOverlooked ?? undefined} />
              <SectionCard title="Ideal Audience" content={packet.idealAudience ?? undefined} />
              <SectionCard title="Comparable Performers" content={packet.comparablePerformers ?? undefined} />
            </div>

            {packet.potentialAngles && packet.potentialAngles.length > 0 && (
              <section className="space-y-4">
                <h4 className="font-serif text-xl font-bold border-b pb-2">Potential Angles</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {packet.potentialAngles.map((angle, i) => (
                    <div key={i} className="bg-card border rounded-lg p-5 flex flex-col group hover:border-primary/50 transition-colors">
                      <h5 className="font-serif font-bold mb-2 group-hover:text-primary transition-colors">{angle.title}</h5>
                      <p className="font-sans text-sm text-muted-foreground flex-1 mb-4">{angle.description}</p>
                      <button
                        onClick={() => handleUseAngle(angle.title + "\n\n" + angle.description)}
                        className="text-sm py-2 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-medium rounded transition-colors"
                      >
                        Use This Angle →
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
