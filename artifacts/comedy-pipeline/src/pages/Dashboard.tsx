import { useState } from "react";
import { useLocation, Link } from "wouter";
import { 
  useListProjects, 
  useGetDashboardStats, 
  useCreateProject, 
  useRunPipeline,
  getListProjectsQueryKey,
  getGetDashboardStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Youtube, ArrowRight, BarChart2, Hash, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: projects, isLoading: projectsLoading } = useListProjects();
  
  const createProject = useCreateProject();
  const runPipeline = useRunPipeline();

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
      toast({ title: "Invalid URL", description: "Please enter a valid YouTube URL", variant: "destructive" });
      return;
    }

    try {
      const res = await createProject.mutateAsync({ data: { youtubeUrl: url } });
      toast({ title: "Project Created", description: "Pipeline initialized." });
      
      // Kick off the pipeline asynchronously
      runPipeline.mutate({ id: res.id });
      
      // Navigate to project
      setLocation(`/projects/${res.id}`);
      
      queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    } catch (err: any) {
      toast({ 
        title: "Error", 
        description: err.response?.data?.error || "Failed to create project.", 
        variant: "destructive" 
      });
    }
  };

  const getScoreColor = (score?: number | null) => {
    if (score == null) return "text-muted-foreground";
    if (score <= 40) return "text-red-500";
    if (score <= 65) return "text-amber-500";
    return "text-green-500";
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your editorial pipeline.</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium font-mono uppercase tracking-wider text-muted-foreground">Total Projects</CardTitle>
            <Hash className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">
              {statsLoading ? "-" : stats?.totalProjects || 0}
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium font-mono uppercase tracking-wider text-muted-foreground">Published</CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">
              {statsLoading ? "-" : stats?.publishedArticles || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium font-mono uppercase tracking-wider text-muted-foreground">Avg Score</CardTitle>
            <BarChart2 className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold font-mono ${getScoreColor(stats?.avgUnderratedScore)}`}>
              {statsLoading ? "-" : stats?.avgUnderratedScore != null ? Math.round(stats.avgUnderratedScore) : "--"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Input Section */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle>Analyze New Special</CardTitle>
          <CardDescription>Enter a YouTube URL to extract data, generate transcripts, and score the special.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="flex gap-4 items-center">
            <div className="relative flex-1">
              <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input 
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..." 
                className="pl-10 h-12 text-lg font-mono bg-background border-border"
              />
            </div>
            <Button 
              type="submit" 
              size="lg" 
              className="h-12 px-8 font-semibold"
              disabled={createProject.isPending}
            >
              {createProject.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Analyze"}
              {!createProject.isPending && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Project List */}
      <div className="space-y-4">
        <h2 className="text-xl font-serif font-bold">Pipeline Projects</h2>
        
        {projectsLoading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : projects && projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <div className="group block h-full">
                  <Card className="h-full hover:border-primary/50 transition-colors overflow-hidden flex flex-col">
                    <div className="aspect-video w-full bg-muted relative overflow-hidden">
                      {project.thumbnailUrl ? (
                        <img 
                          src={project.thumbnailUrl} 
                          alt={project.title || "Thumbnail"} 
                          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" 
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Youtube className="w-8 h-8 text-muted-foreground/30" />
                        </div>
                      )}
                      
                      {project.pipelineStatus === "running" && (
                        <div className="absolute top-2 right-2 bg-blue-500/90 text-white text-[10px] uppercase font-mono px-2 py-1 rounded backdrop-blur-sm animate-pulse">
                          Running
                        </div>
                      )}
                      {project.pipelineStatus === "completed" && (
                        <div className="absolute top-2 right-2 bg-green-500/90 text-white text-[10px] uppercase font-mono px-2 py-1 rounded backdrop-blur-sm">
                          Ready
                        </div>
                      )}
                      {project.pipelineStatus === "failed" && (
                        <div className="absolute top-2 right-2 bg-destructive/90 text-white text-[10px] uppercase font-mono px-2 py-1 rounded backdrop-blur-sm">
                          Failed
                        </div>
                      )}
                    </div>
                    
                    <CardContent className="p-4 flex-1 flex flex-col">
                      <div className="text-xs font-mono text-muted-foreground mb-2 truncate">
                        {project.channelName || "Unknown Channel"}
                      </div>
                      <h3 className="font-serif font-bold text-lg leading-tight line-clamp-2 mb-4 group-hover:text-primary transition-colors">
                        {project.title || "Untitled Special"}
                      </h3>
                      
                      <div className="mt-auto pt-4 border-t border-border flex items-center justify-between">
                        <div className="text-xs text-muted-foreground">
                          {new Date(project.createdAt).toLocaleDateString()}
                        </div>
                        {project.underratedScore != null && (
                          <div className={`font-mono font-bold text-sm ${getScoreColor(project.underratedScore)}`}>
                            Score: {project.underratedScore}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center text-muted-foreground flex flex-col items-center">
              <Youtube className="w-12 h-12 mb-4 opacity-20" />
              <p className="font-serif text-xl text-foreground">No projects yet.</p>
              <p className="mt-2 text-sm">Paste a YouTube URL above to analyze your first comedy special.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
