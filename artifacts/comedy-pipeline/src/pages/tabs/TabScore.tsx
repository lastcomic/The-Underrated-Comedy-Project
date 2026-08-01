import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetCandidateScore, 
  useUpdateCandidateScore,
  getGetCandidateScoreQueryKey,
  getGetCandidateQueryKey
} from "@workspace/api-client-react";

const SCORE_DIMENSIONS = [
  { key: "comedyDistinction", label: "Comedy Distinction", max: 25 },
  { key: "audienceEnthusiasm", label: "Audience Enthusiasm", max: 20 },
  { key: "lackOfCoverage", label: "Lack of Coverage", max: 15 },
  { key: "shelfLife", label: "Shelf Life", max: 15 },
  { key: "careerContext", label: "Career Context", max: 10 },
  { key: "discoverability", label: "Discoverability", max: 10 },
  { key: "editorialConfidence", label: "Editorial Confidence", max: 5 },
];

export function TabScore({ id, candidate }: { id: number, candidate: any }) {
  const queryClient = useQueryClient();
  const { data: scoreData, isLoading } = useGetCandidateScore(id);
  const updateScore = useUpdateCandidateScore();

  const [scores, setScores] = useState<Record<string, number>>({});
  const [editorNotes, setEditorNotes] = useState("");

  useEffect(() => {
    if (scoreData) {
      const initial: Record<string, number> = {};
      SCORE_DIMENSIONS.forEach(d => {
        initial[d.key] = (scoreData as any)[d.key] || 0;
      });
      setScores(initial);
      setEditorNotes(scoreData.editorNotes || "");
    }
  }, [scoreData]);

  const total = Object.values(scores).reduce((a, b) => a + (b || 0), 0);

  const handleSlider = (key: string, value: number) => {
    setScores(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      await updateScore.mutateAsync({ 
        id, 
        data: { ...scores, editorNotes } 
      });
      queryClient.invalidateQueries({ queryKey: getGetCandidateScoreQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
      alert("Score saved.");
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) return <div className="font-mono text-muted-foreground">Loading scores...</div>;

  let totalColor = "text-primary";
  if (total > 40 && total <= 65) totalColor = "text-amber-600";
  if (total > 65) totalColor = "text-secondary";

  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <header className="flex items-end justify-between border-b pb-4">
        <div>
          <h2 className="font-serif text-3xl font-bold mb-2">Editorial Score</h2>
          {scoreData?.aiRecommended !== undefined && (
             <div className="font-mono text-sm text-muted-foreground bg-muted inline-block px-3 py-1 rounded">
               AI Recommended: {scoreData.aiRecommended}/100
             </div>
          )}
        </div>
        <div className={`font-mono text-6xl font-bold tracking-tighter ${totalColor}`}>
          {total}<span className="text-2xl text-muted-foreground">/100</span>
        </div>
      </header>

      <div className="space-y-8">
        {SCORE_DIMENSIONS.map(d => (
          <div key={d.key} className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="font-mono text-sm uppercase tracking-wider text-foreground font-medium">
                {d.label}
              </label>
              <div className="font-mono text-sm text-muted-foreground">
                <span className="font-bold text-foreground">{scores[d.key] || 0}</span> / {d.max}
              </div>
            </div>
            <input 
              type="range" 
              min="0" 
              max={d.max} 
              value={scores[d.key] || 0} 
              onChange={e => handleSlider(d.key, Number(e.target.value))}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>
        ))}
      </div>

      <div className="space-y-3 pt-6 border-t">
        <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Score Notes (Internal)</label>
        <textarea 
          value={editorNotes}
          onChange={e => setEditorNotes(e.target.value)}
          className="w-full px-4 py-3 border rounded-lg font-sans focus:border-primary focus:outline-none min-h-[100px]"
          placeholder="Justify the score choices here..."
        />
      </div>

      <div className="flex justify-end">
        <button 
          onClick={handleSave}
          disabled={updateScore.isPending}
          className="px-8 py-3 bg-foreground text-background font-medium rounded hover:bg-foreground/90 transition-colors disabled:opacity-50"
        >
          {updateScore.isPending ? "Saving..." : "Save Score"}
        </button>
      </div>
    </div>
  );
}
