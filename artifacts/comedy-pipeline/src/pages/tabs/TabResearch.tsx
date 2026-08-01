import React, { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetResearchPacket, 
  useRunCandidateResearch,
  getGetCandidateQueryKey,
  useUpdateCandidate
} from "@workspace/api-client-react";
import { SectionCard } from "../../components/SectionCard";
import { AlertTriangle, Loader2 } from "lucide-react";

export function TabResearch({ id, candidate, setTab }: { id: number, candidate: any, setTab: (t: string) => void }) {
  const queryClient = useQueryClient();
  const { data: packet, isLoading: packetLoading } = useGetResearchPacket(id);
  const runResearch = useRunCandidateResearch();
  const updateCandidate = useUpdateCandidate();

  const handleRun = async () => {
    try {
      await runResearch.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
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

  if (candidate.status === "inbox") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <h3 className="font-serif text-2xl">Ready for Research</h3>
        <p className="font-sans text-muted-foreground max-w-md">
          Run the AI research process to analyze the special, synthesize audience reactions, and generate editorial angles.
        </p>
        <button 
          onClick={handleRun}
          disabled={runResearch.isPending}
          className="px-8 py-3 bg-primary text-primary-foreground font-medium rounded hover:bg-primary/90 transition-colors"
        >
          {runResearch.isPending ? "Starting..." : "Run AI Research"}
        </button>
      </div>
    );
  }

  if (candidate.status === "researching" || candidate.pipelineStatus === "running") {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-6">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <h3 className="font-serif text-2xl animate-pulse">Research in progress...</h3>
        <p className="font-mono text-muted-foreground text-sm">Synthesizing audience reactions and evaluating criteria.</p>
      </div>
    );
  }

  if (packetLoading) return <div className="font-mono text-muted-foreground">Loading research packet...</div>;

  if (!packet) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="font-serif text-xl italic text-muted-foreground">No research packet found.</p>
        <button onClick={handleRun} className="px-6 py-2 bg-secondary text-secondary-foreground rounded">
          Run Research
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-end">
        <h2 className="font-serif text-3xl font-bold">Research Packet</h2>
        <button onClick={handleRun} className="px-4 py-2 bg-muted text-muted-foreground hover:bg-muted/80 text-sm font-medium rounded">
          Re-run Research
        </button>
      </div>

      {packet.claimsRequiringVerification && (
        <div className="bg-destructive/10 border-l-4 border-destructive p-6 rounded-r-lg space-y-3">
          <div className="flex items-center gap-2 text-destructive font-bold">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-mono uppercase tracking-wider text-sm">Claims Requiring Verification</h3>
          </div>
          <p className="font-sans text-sm text-foreground/80 whitespace-pre-wrap">{packet.claimsRequiringVerification}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SectionCard title="Factual Summary" content={packet.factualSummary} />
        <SectionCard title="Career Context" content={packet.careerContext} />
        <SectionCard title="Release Context" content={packet.releaseContext} />
        <SectionCard title="Existing Coverage" content={packet.existingCoverage} />
        <SectionCard title="Viewer Reaction Themes" content={packet.viewerReactionThemes ?? undefined} />
        <SectionCard title="Distinctive Qualities" content={packet.distinctiveQualities ?? undefined} />
        <SectionCard title="Why Overlooked" content={packet.whyOverlooked} />
        <SectionCard title="Ideal Audience" content={packet.idealAudience} />
      </div>

      {packet.potentialAngles && packet.potentialAngles.length > 0 && (
        <section className="space-y-4">
          <h3 className="font-serif text-2xl font-bold border-b pb-2">Potential Angles</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packet.potentialAngles.map((angle: any, i: number) => (
              <div key={i} className="bg-card border rounded-lg p-6 shadow-sm flex flex-col h-full group hover:border-primary/50 transition-colors">
                <h4 className="font-serif text-xl font-bold mb-2 group-hover:text-primary transition-colors">{angle.title}</h4>
                <p className="font-sans text-muted-foreground flex-1 mb-6">{angle.description}</p>
                <button 
                  onClick={() => handleUseAngle(angle.title + "\n\n" + angle.description)}
                  className="w-full py-2 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-medium rounded transition-colors text-sm"
                >
                  Use This Angle
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
