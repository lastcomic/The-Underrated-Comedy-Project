import { useRoute } from "wouter";
import { useGetPublicArticle, getGetPublicArticleQueryKey } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

export default function PublicArticle() {
  const [, params] = useRoute("/articles/:slug");
  const slug = params?.slug || "";

  const { data, isLoading, isError } = useGetPublicArticle(slug, {
    query: {
      enabled: !!slug,
      queryKey: getGetPublicArticleQueryKey(slug),
      retry: false,
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4">
        <h1 className="text-4xl font-serif font-bold mb-4">Article Not Found</h1>
        <p className="text-muted-foreground text-center">This article may have been unpublished or moved.</p>
      </div>
    );
  }

  const { article, project } = data;

  const getScoreColor = (score: number) => {
    if (score <= 40) return "bg-red-500/10 text-red-400 border-red-500/20";
    if (score <= 65) return "bg-amber-500/10 text-amber-400 border-amber-500/20";
    return "bg-green-500/10 text-green-400 border-green-500/20";
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Editorial Header */}
      <header className="border-b border-border py-4 px-6 sticky top-0 bg-background/95 backdrop-blur z-10 flex items-center justify-between">
        <div className="font-serif font-bold text-xl tracking-tight text-foreground">
          Underrated.
        </div>
        {article.publishedAt && (
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
            {new Date(article.publishedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-6 pt-16 md:pt-24">
        {/* Article Meta */}
        <div className="mb-16">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="text-sm font-mono text-primary uppercase tracking-widest bg-primary/10 px-2 py-1 rounded">
              Comedy Criticism
            </span>
            {project.underratedScore != null && (
              <span className={`text-sm font-mono font-bold px-2 py-1 rounded border ${getScoreColor(project.underratedScore)}`}>
                Score: {project.underratedScore}/100
              </span>
            )}
          </div>
          
          <h1 className="text-5xl md:text-7xl font-serif font-black leading-none tracking-tight mb-8">
            {article.headline || "Untitled Commentary"}
          </h1>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
            <span>Subject: <strong className="text-foreground">{project.title}</strong></span>
            <span>•</span>
            <span>By <strong className="text-foreground">{project.channelName}</strong></span>
          </div>
        </div>

        {/* Thumbnail Hero if available */}
        {project.thumbnailUrl && (
          <div className="mb-16 aspect-video w-full rounded-xl overflow-hidden border border-border shadow-2xl relative">
            <img 
              src={project.thumbnailUrl} 
              alt={project.title || "Special Thumbnail"} 
              className="w-full h-full object-cover"
            />
            {/* Play overlay just for aesthetic context */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors pointer-events-none">
            </div>
          </div>
        )}

        {/* Article Content */}
        <article className="prose prose-invert prose-lg md:prose-xl prose-headings:font-serif prose-p:font-serif prose-p:leading-relaxed prose-a:text-primary max-w-none">
          {article.content ? (
            article.content.split('\n\n').map((para, i) => {
              if (para.startsWith('# ')) return <h1 key={i} className="text-4xl font-bold mt-12 mb-6 text-foreground">{para.substring(2)}</h1>;
              if (para.startsWith('## ')) return <h2 key={i} className="text-3xl font-bold mt-10 mb-5 text-foreground">{para.substring(3)}</h2>;
              if (para.startsWith('### ')) return <h3 key={i} className="text-2xl font-bold mt-8 mb-4 text-foreground">{para.substring(4)}</h3>;
              if (para.startsWith('- ')) return <ul key={i} className="list-disc pl-6 mb-8"><li className="mb-2 text-foreground/90">{para.substring(2)}</li></ul>;
              if (para.startsWith('> ')) return <blockquote key={i} className="border-l-4 border-primary pl-6 py-2 my-8 text-xl italic text-muted-foreground bg-primary/5 rounded-r-lg">{para.substring(2)}</blockquote>;
              return <p key={i} className="mb-8 text-foreground/90 leading-loose">{para}</p>;
            })
          ) : (
            <p className="italic opacity-50">Content missing.</p>
          )}
        </article>

        {/* Footer Area */}
        <footer className="mt-24 pt-8 border-t border-border/50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-center md:text-left">
              <h4 className="font-serif font-bold text-xl">Underrated</h4>
              <p className="text-sm text-muted-foreground mt-1">Championing overlooked comedy.</p>
            </div>
            {project.youtubeUrl && (
              <a 
                href={project.youtubeUrl} 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors"
              >
                Watch Original Special
              </a>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
