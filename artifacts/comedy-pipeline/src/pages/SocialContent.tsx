import { useRoute, Link } from "wouter";
import { 
  useGetSocialContent, 
  useGenerateSocialContent,
  getGetSocialContentQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, Copy, Sparkles, Twitter, Instagram, LayoutTemplate } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function SocialContent() {
  const [, params] = useRoute("/projects/:id/social");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: social, isLoading, isError } = useGetSocialContent(id, {
    query: {
      enabled: !!id,
      queryKey: getGetSocialContentQueryKey(id)
    }
  });

  const generateSocial = useGenerateSocialContent();

  const handleGenerate = async () => {
    try {
      await generateSocial.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetSocialContentQueryKey(id) });
      toast({ title: "Social content generated!" });
    } catch (err) {
      toast({ title: "Failed to generate", variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  if (isLoading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;

  const hasContent = social?.twitterThread || social?.instagramCaption || social?.teaserBlurb;

  return (
    <div className="p-8 max-w-5xl mx-auto h-full flex flex-col">
      <header className="flex items-center justify-between mb-8 shrink-0">
        <div className="flex items-center gap-4">
          <Link href={`/projects/${id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-serif font-bold text-foreground">Social Promotion</h1>
            <p className="text-sm text-muted-foreground font-mono">Generated copy for distribution</p>
          </div>
        </div>

        <Button 
          onClick={handleGenerate} 
          disabled={generateSocial.isPending}
          variant={hasContent ? "secondary" : "default"}
        >
          {generateSocial.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
          {hasContent ? "Regenerate Drafts" : "Generate Social Copy"}
        </Button>
      </header>

      {isError && !social ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-muted-foreground max-w-md">
            <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg font-serif">No social content generated yet.</p>
            <p className="text-sm mt-2">Click Generate to let AI craft Twitter threads, Instagram captions, and newsletter blurbs based on the pipeline data.</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-6 pb-12">
          
          <Card className="border-t-4 border-t-blue-400">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Twitter className="w-5 h-5 text-blue-400" /> X (Twitter) Thread
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(social?.twitterThread || "")} disabled={!social?.twitterThread}>
                <Copy className="w-4 h-4 mr-2" /> Copy
              </Button>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/20 rounded-md p-4 min-h-[100px] whitespace-pre-wrap font-sans text-sm leading-relaxed border border-border">
                {social?.twitterThread || <span className="text-muted-foreground italic">Waiting to generate...</span>}
              </div>
            </CardContent>
          </Card>

          <Card className="border-t-4 border-t-pink-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Instagram className="w-5 h-5 text-pink-500" /> Instagram Caption
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(social?.instagramCaption || "")} disabled={!social?.instagramCaption}>
                <Copy className="w-4 h-4 mr-2" /> Copy
              </Button>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/20 rounded-md p-4 min-h-[100px] whitespace-pre-wrap font-sans text-sm leading-relaxed border border-border">
                {social?.instagramCaption || <span className="text-muted-foreground italic">Waiting to generate...</span>}
              </div>
            </CardContent>
          </Card>

          <Card className="border-t-4 border-t-emerald-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <LayoutTemplate className="w-5 h-5 text-emerald-500" /> Newsletter Blurb
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(social?.teaserBlurb || "")} disabled={!social?.teaserBlurb}>
                <Copy className="w-4 h-4 mr-2" /> Copy
              </Button>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/20 rounded-md p-4 min-h-[100px] whitespace-pre-wrap font-serif text-base leading-relaxed border border-border">
                {social?.teaserBlurb || <span className="text-muted-foreground italic">Waiting to generate...</span>}
              </div>
            </CardContent>
          </Card>

        </div>
      )}
    </div>
  );
}
