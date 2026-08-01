import { useRoute, Link } from "wouter";
import { useGetProject, useDeleteProject, getGetProjectQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PipelineStageCard } from "@/components/pipeline/PipelineStageCard";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Trash2, ExternalLink, PlaySquare, PenTool, Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function PipelineView() {
  const [, params] = useRoute("/projects/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: project, isLoading, isError } = useGetProject(id, {
    query: {
      enabled: !!id,
      queryKey: getGetProjectQueryKey(id),
      // Auto-poll every 3s if running
      refetchInterval: (query) => {
        return query.state.data?.pipelineStatus === "running" ? 3000 : false;
      }
    }
  });

  const deleteProject = useDeleteProject();

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this project?")) {
      try {
        await deleteProject.mutateAsync({ id });
        toast({ title: "Project deleted" });
        window.location.href = "/";
      } catch (err) {
        toast({ title: "Failed to delete", variant: "destructive" });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="p-8 text-center text-destructive">
        Error loading project.
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score <= 40) return "from-red-600 to-red-400 text-transparent bg-clip-text";
    if (score <= 65) return "from-amber-500 to-orange-400 text-transparent bg-clip-text";
    return "from-emerald-400 to-green-500 text-transparent bg-clip-text";
  };

  // Helper to determine stage status
  const getStageStatus = (stageName: string, isDone: boolean) => {
    if (isDone) return "completed";
    if (project.pipelineStatus === "failed") return "failed";
    if (project.pipelineStatus === "running" && project.currentStage === stageName) return "running";
    if (project.pipelineStatus === "running" && !project.currentStage) return "running"; // fallback
    return "pending";
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="border-b border-border bg-background p-6 flex items-start justify-between shrink-0">
        <div className="flex gap-6 items-start">
          {project.thumbnailUrl ? (
            <img src={project.thumbnailUrl} alt="Thumbnail" className="w-48 aspect-video object-cover rounded-md shadow-sm border border-border" />
          ) : (
            <div className="w-48 aspect-video bg-muted rounded-md flex items-center justify-center border border-border">
              <PlaySquare className="w-8 h-8 text-muted-foreground/50" />
            </div>
          )}
          
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3 text-sm text-muted-foreground font-mono">
              <span>{project.channelName || "Unknown Channel"}</span>
              <span>•</span>
              <span>{project.viewCount?.toLocaleString() || 0} views</span>
            </div>
            <h1 className="text-3xl font-serif font-bold leading-tight">
              {project.title || "Untitled Special"}
            </h1>
            <div className="flex items-center gap-4 pt-2">
              <a href={project.youtubeUrl} target="_blank" rel="noreferrer" className="text-sm flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors">
                View on YouTube <ExternalLink className="w-3 h-3" />
              </a>
              {project.pipelineStatus === "running" && (
                <div className="flex items-center gap-2 text-sm text-blue-400 font-mono">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Pipeline Running...
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex flex-col gap-2 items-end">
          <Button variant="destructive" size="sm" onClick={handleDelete} className="opacity-50 hover:opacity-100">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="p-6 flex-1 overflow-y-auto space-y-6 max-w-4xl mx-auto w-full">
        
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-serif font-bold text-muted-foreground">Execution Pipeline</h2>
          
          <div className="flex gap-3">
            <Link href={`/projects/${project.id}/article`}>
              <Button variant="secondary" className="gap-2" disabled={!project.hasArticle && project.pipelineStatus !== "completed"}>
                <PenTool className="w-4 h-4" />
                Draft Article
              </Button>
            </Link>
            <Link href={`/projects/${project.id}/social`}>
              <Button variant="secondary" className="gap-2" disabled={!project.hasSocialContent && project.pipelineStatus !== "completed"}>
                <Share2 className="w-4 h-4" />
                Social Content
              </Button>
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          <PipelineStageCard 
            title="Video Metadata" 
            status={getStageStatus("fetch_video_data", !!project.title)}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground font-mono mb-1">Duration</div>
                <div>{project.durationSeconds ? `${Math.floor(project.durationSeconds / 60)}m ${project.durationSeconds % 60}s` : "--"}</div>
              </div>
              <div>
                <div className="text-muted-foreground font-mono mb-1">Published</div>
                <div>{project.youtubePublishedAt ? new Date(project.youtubePublishedAt).toLocaleDateString() : "--"}</div>
              </div>
              <div>
                <div className="text-muted-foreground font-mono mb-1">Likes</div>
                <div>{project.likeCount?.toLocaleString() || "--"}</div>
              </div>
              <div>
                <div className="text-muted-foreground font-mono mb-1">Subscribers</div>
                <div>{project.subscriberCount?.toLocaleString() || "--"}</div>
              </div>
            </div>
          </PipelineStageCard>

          <PipelineStageCard 
            title="Transcript Extraction" 
            status={getStageStatus("fetch_transcript", !!project.transcript)}
          >
            {project.transcript && (
              <div className="max-h-60 overflow-y-auto text-sm font-mono text-muted-foreground whitespace-pre-wrap bg-background p-4 rounded border border-border">
                {project.transcript.substring(0, 1000)}
                {project.transcript.length > 1000 && "\n\n...[truncated for preview]"}
              </div>
            )}
          </PipelineStageCard>

          <PipelineStageCard 
            title="Comment Analysis" 
            status={getStageStatus("fetch_comments", !!project.comments && project.comments.length > 0)}
          >
            {project.comments && project.comments.length > 0 && (
              <div className="space-y-3">
                {project.comments.slice(0, 5).map((c, i) => (
                  <div key={i} className="bg-background p-3 rounded border border-border text-sm flex gap-3">
                    <div className="flex-1 text-foreground">{c.text}</div>
                    <div className="text-xs text-muted-foreground font-mono shrink-0 pt-1">
                      👍 {c.likeCount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PipelineStageCard>

          <PipelineStageCard 
            title="Editorial Research" 
            status={getStageStatus("research", !!project.researchSummary)}
          >
            {project.researchSummary && (
              <div className="prose prose-invert prose-sm max-w-none text-muted-foreground">
                <p>{project.researchSummary}</p>
              </div>
            )}
          </PipelineStageCard>

          <PipelineStageCard 
            title="Underrated Score" 
            status={getStageStatus("underrated_score", project.underratedScore != null)}
            defaultOpen={project.underratedScore != null}
          >
            {project.underratedScore != null && (
              <div className="flex flex-col md:flex-row gap-8 items-center md:items-start p-4">
                <div className="shrink-0 flex flex-col items-center justify-center w-32 h-32 rounded-full border-4 border-muted relative">
                  <div className={`text-5xl font-black font-mono tracking-tighter bg-gradient-to-br ${getScoreColor(project.underratedScore)}`}>
                    {project.underratedScore}
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1 absolute bottom-4">
                    Score
                  </div>
                </div>
                
                <div className="flex-1">
                  <h4 className="font-serif font-bold text-lg mb-2">Editor's Verdict</h4>
                  <p className="text-foreground leading-relaxed">
                    {project.underratedExplanation}
                  </p>
                </div>
              </div>
            )}
          </PipelineStageCard>

          <PipelineStageCard 
            title="Article Angles" 
            status={getStageStatus("article_angles", !!project.articleAngles && project.articleAngles.length > 0)}
          >
            {project.articleAngles && project.articleAngles.length > 0 && (
              <div className="grid gap-4">
                {project.articleAngles.map((angle, i) => (
                  <div key={i} className="bg-background p-4 rounded-md border border-border hover:border-primary/50 transition-colors">
                    <h4 className="font-serif font-bold text-primary mb-1">{angle.title}</h4>
                    <p className="text-sm text-muted-foreground">{angle.description}</p>
                  </div>
                ))}
              </div>
            )}
          </PipelineStageCard>

        </div>
      </div>
    </div>
  );
}
