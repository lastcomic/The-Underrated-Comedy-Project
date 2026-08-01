import { useState, useEffect, useRef, useCallback } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetArticle, 
  useUpdateArticle, 
  usePublishArticle,
  getGetArticleQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, Check, Globe, Eye, Code } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ArticleEditor() {
  const [, params] = useRoute("/projects/:id/article");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isPreview, setIsPreview] = useState(false);
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  
  const initializedForId = useRef<number | null>(null);
  const lastSaved = useRef({ headline: "", content: "" });

  const { data: article, isLoading, isError } = useGetArticle(id, {
    query: {
      enabled: !!id,
      queryKey: getGetArticleQueryKey(id)
    }
  });

  const updateArticle = useUpdateArticle();
  const publishArticle = usePublishArticle();
  const mutateFnRef = useRef(updateArticle.mutate);
  mutateFnRef.current = updateArticle.mutate;

  // Initialize state once
  useEffect(() => {
    if (article && initializedForId.current !== id) {
      initializedForId.current = id;
      setHeadline(article.headline || "");
      setContent(article.content || "");
      lastSaved.current = { headline: article.headline || "", content: article.content || "" };
    }
  }, [article, id]);

  const saveContent = useCallback((newHeadline: string, newContent: string) => {
    if (!id) return;
    
    mutateFnRef.current({ 
      id, 
      data: { headline: newHeadline, content: newContent } 
    }, {
      onSuccess: (data) => {
        // Update cache locally instead of invalidating to prevent refetch jumps
        queryClient.setQueryData(getGetArticleQueryKey(id), (old: any) => 
          old ? { ...old, headline: data.headline, content: data.content } : old
        );
      }
    });
  }, [id, queryClient]);

  const handleBlur = () => {
    if (headline !== lastSaved.current.headline || content !== lastSaved.current.content) {
      saveContent(headline, content);
      lastSaved.current = { headline, content };
      toast({ title: "Draft saved automatically.", duration: 2000 });
    }
  };

  const handlePublish = async () => {
    // save first
    if (headline !== lastSaved.current.headline || content !== lastSaved.current.content) {
      await updateArticle.mutateAsync({ id, data: { headline, content } });
      lastSaved.current = { headline, content };
    }
    
    try {
      const res = await publishArticle.mutateAsync({ id });
      toast({ title: "Article Published!", description: "It is now publicly accessible." });
      queryClient.setQueryData(getGetArticleQueryKey(id), res);
    } catch (err) {
      toast({ title: "Failed to publish", variant: "destructive" });
    }
  };

  if (isLoading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  if (isError || !article) return <div className="p-8 text-center text-destructive">Error loading article draft.</div>;

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="border-b border-border p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link href={`/projects/${id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="text-xs text-muted-foreground font-mono">Editing Draft</div>
            <div className="font-serif font-bold text-sm">
              {article.published ? "Published Article" : "Unpublished Draft"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-muted rounded-md p-1 mr-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-7 px-3 text-xs ${!isPreview ? 'bg-background shadow-sm' : ''}`}
              onClick={() => setIsPreview(false)}
            >
              <Code className="w-3 h-3 mr-2" /> Write
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-7 px-3 text-xs ${isPreview ? 'bg-background shadow-sm' : ''}`}
              onClick={() => setIsPreview(true)}
            >
              <Eye className="w-3 h-3 mr-2" /> Preview
            </Button>
          </div>

          <div className="text-xs text-muted-foreground font-mono mr-2">
            {updateArticle.isPending ? "Saving..." : "Saved"}
          </div>

          <Button 
            onClick={handlePublish} 
            disabled={publishArticle.isPending || article.published}
            variant={article.published ? "secondary" : "default"}
            className="h-8"
          >
            {article.published ? (
              <><Check className="w-4 h-4 mr-2" /> Published</>
            ) : publishArticle.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <><Globe className="w-4 h-4 mr-2" /> Publish Now</>
            )}
          </Button>
        </div>
      </header>

      {article.published && article.slug && (
        <div className="bg-primary/10 border-b border-primary/20 px-6 py-2 flex items-center justify-between">
          <span className="text-sm text-primary">This article is live.</span>
          <Link href={`/articles/${article.slug}`}>
            <Button variant="link" className="h-auto p-0 text-primary">View public page <ArrowLeft className="w-3 h-3 ml-1 rotate-135" /></Button>
          </Link>
        </div>
      )}

      <div className="flex-1 overflow-hidden flex">
        {/* Editor Side */}
        <div className={`flex-1 flex flex-col p-8 overflow-y-auto ${isPreview ? 'hidden md:flex md:border-r border-border md:w-1/2' : 'flex'}`}>
          <Input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            onBlur={handleBlur}
            placeholder="Write a compelling headline..."
            className="text-4xl font-serif font-bold border-none bg-transparent shadow-none px-0 h-auto rounded-none focus-visible:ring-0 placeholder:text-muted-foreground/30 mb-8"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleBlur}
            placeholder="Start writing the article here... Markdown is supported."
            className="flex-1 w-full bg-transparent resize-none outline-none font-serif text-lg leading-relaxed text-foreground placeholder:text-muted-foreground/30"
          />
        </div>

        {/* Preview Side */}
        <div className={`flex-1 bg-card overflow-y-auto p-12 ${!isPreview ? 'hidden md:flex' : 'flex'}`}>
          <div className="max-w-2xl mx-auto w-full prose prose-invert prose-lg prose-headings:font-serif prose-p:font-serif prose-a:text-primary">
            <h1 className="text-5xl font-black mb-8 leading-tight tracking-tight">
              {headline || "Untitled Draft"}
            </h1>
            <div className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {content ? (
                // Simple markdown-ish rendering for preview since we don't have a markdown library
                content.split('\n\n').map((para, i) => {
                  if (para.startsWith('# ')) return <h1 key={i} className="text-4xl font-bold mt-8 mb-4 text-foreground">{para.substring(2)}</h1>;
                  if (para.startsWith('## ')) return <h2 key={i} className="text-3xl font-bold mt-8 mb-4 text-foreground">{para.substring(3)}</h2>;
                  if (para.startsWith('### ')) return <h3 key={i} className="text-2xl font-bold mt-6 mb-3 text-foreground">{para.substring(4)}</h3>;
                  if (para.startsWith('- ')) return <ul key={i} className="list-disc pl-6 mb-6"><li className="mb-2 text-foreground">{para.substring(2)}</li></ul>;
                  if (para.startsWith('> ')) return <blockquote key={i} className="border-l-4 border-primary pl-4 italic my-6 text-muted-foreground">{para.substring(2)}</blockquote>;
                  return <p key={i} className="mb-6 text-foreground text-lg leading-loose">{para}</p>;
                })
              ) : (
                <p className="opacity-50 italic">Preview will appear here...</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
