import React from "react";
import { Link, useParams } from "wouter";
import { useGetPublicArticle, useGetPublicStats, useSubscribeNewsletter } from "@workspace/api-client-react";
import { ScoreBadge } from "../components/ScoreBadge";
import { format } from "date-fns";

export function PublicArticle() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading } = useGetPublicArticle(slug || "");
  const article = data?.article;
  const candidate = data?.candidate;
  const sources = (data as any)?.sources as Array<{ id: number; url: string; title: string | null; publisher: string | null; pubDate: string | null; verified: boolean }> | undefined;
  const { data: stats } = useGetPublicStats();

  const subscribe = useSubscribeNewsletter();
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !name) return;
    try {
      await subscribe.mutateAsync({ data: { email, name } });
      setSubscribed(true);
      setEmail("");
      setName("");
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-muted-foreground">Loading...</div>;
  }

  if (!article) {
    return <div className="min-h-screen flex items-center justify-center font-serif text-2xl">Article not found.</div>;
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b py-4 px-6 flex items-center justify-between max-w-4xl mx-auto">
        <Link href="/" className="font-serif text-lg font-bold hover:text-primary transition-colors">
          The Underrated Comedy Project
        </Link>
        {article.publishedAt && (
          <div className="font-mono text-sm text-muted-foreground">
            {format(new Date(article.publishedAt), "MMM d, yyyy")}
          </div>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12 md:py-20">
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary border border-primary px-3 py-1 rounded-full">
              Underrated
            </span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-foreground leading-tight mb-6">
            {article.headline || candidate?.title}
          </h1>
          
          <div className="font-mono text-muted-foreground uppercase tracking-wider text-sm">
            {candidate?.comedianName} · {candidate?.title} · {candidate?.releaseYear || "Unknown Year"}
          </div>
        </div>

        {candidate?.thumbnailUrl && (
          <div className="w-full aspect-video rounded-xl overflow-hidden mb-12 shadow-md bg-muted">
            <img 
              src={candidate.thumbnailUrl} 
              alt={candidate.title || ""} 
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="prose prose-lg prose-neutral max-w-none font-sans leading-relaxed text-foreground/90 space-y-6">
          {(article.content || "").split('\n\n').map((block, i) => {
            const b = block.trim();
            if (!b) return null;
            if (b.startsWith('### ')) {
              return <h3 key={i} className="font-serif text-2xl font-bold mt-8 mb-4">{b.replace('### ', '')}</h3>;
            } else if (b.startsWith('## ')) {
              return <h2 key={i} className="font-serif text-3xl font-bold mt-12 mb-6">{b.replace('## ', '')}</h2>;
            } else if (b.startsWith('# ')) {
              return <h1 key={i} className="font-serif text-4xl font-bold mt-12 mb-6">{b.replace('# ', '')}</h1>;
            } else if (b.startsWith('> ')) {
              return (
                <blockquote key={i} className="border-l-4 border-primary pl-6 my-8 italic font-serif text-xl text-muted-foreground">
                  {b.replace(/^>\s?/gm, '')}
                </blockquote>
              );
            } else if (b.startsWith('- ') || b.startsWith('* ')) {
              const items = b.split('\n').map(line => line.replace(/^[-*]\s/, ''));
              return (
                <ul key={i} className="list-disc pl-6 mb-6 space-y-2">
                  {items.map((item, j) => <li key={j}>{item}</li>)}
                </ul>
              );
            } else {
              return <p key={i} className="mb-6">{b}</p>;
            }
          })}
        </div>

        {article.keyTakeaway && (
          <div className="mt-16 bg-card border-l-4 border-primary p-8 rounded-r-lg shadow-sm">
            <h4 className="font-mono text-sm uppercase tracking-wider text-primary mb-3">Key Takeaway</h4>
            <p className="font-serif italic text-xl leading-relaxed text-foreground">
              "{article.keyTakeaway}"
            </p>
          </div>
        )}

        {candidate?.youtubeUrl && (
          <div className="mt-16 text-center">
            <a 
              href={candidate.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-8 py-4 bg-foreground text-background font-sans font-medium rounded hover:bg-foreground/90 transition-transform hover:scale-105"
            >
              Watch {candidate.title || "Special"} on YouTube
            </a>
          </div>
        )}

        {sources && sources.length > 0 && (
          <div className="mt-16 pt-8 border-t space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground font-bold">Sources</h3>
            <ol className="space-y-2">
              {sources.map((source, i) => (
                <li key={source.id} className="flex items-start gap-3 font-sans text-sm">
                  <span className="font-mono text-muted-foreground text-xs mt-0.5 w-5 flex-shrink-0">{i + 1}.</span>
                  <div>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground hover:text-primary transition-colors underline underline-offset-2"
                    >
                      {source.title || source.url}
                    </a>
                    {(source.publisher || source.pubDate) && (
                      <span className="text-muted-foreground ml-2">
                        {[source.publisher, source.pubDate].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {(article as any)?.disclosureNote && (
          <div className="mt-8 pt-6 border-t text-sm font-sans text-muted-foreground italic">
            <span className="font-mono text-xs not-italic font-bold uppercase tracking-wider">Disclosure: </span>
            {(article as any).disclosureNote}
          </div>
        )}
      </main>

      <section className="bg-secondary text-secondary-foreground py-20 px-6 mt-12">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-3xl font-serif mb-4">Worth your attention, when it's worth writing.</h2>
          <p className="font-sans text-secondary-foreground/80 mb-8">
            Get occasional updates when we document a new special. No spam.
          </p>
          
          {subscribed ? (
            <div className="bg-primary/20 text-primary-foreground border border-primary p-4 rounded font-mono">
              Thank you for subscribing.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
              <input 
                type="text" 
                placeholder="First Name" 
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="px-4 py-3 bg-secondary-foreground/10 border border-secondary-foreground/20 rounded text-secondary-foreground placeholder:text-secondary-foreground/50 focus:outline-none focus:border-primary flex-1 font-sans"
              />
              <input 
                type="email" 
                placeholder="Email Address" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="px-4 py-3 bg-secondary-foreground/10 border border-secondary-foreground/20 rounded text-secondary-foreground placeholder:text-secondary-foreground/50 focus:outline-none focus:border-primary flex-1 font-sans"
              />
              <button 
                type="submit" 
                disabled={subscribe.isPending}
                className="px-6 py-3 bg-primary text-primary-foreground rounded font-sans font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {subscribe.isPending ? "Submitting..." : "Subscribe"}
              </button>
            </form>
          )}
        </div>
      </section>

      <footer className="py-8 text-center text-muted-foreground font-mono text-sm border-t">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-4 px-6">
          <span>The Underrated Comedy Project</span>
          <span>·</span>
          <a href="#" className="hover:text-foreground transition-colors">Editorial Methodology</a>
          <span>·</span>
          <a href="#" className="hover:text-foreground transition-colors">Disclosure</a>
        </div>
      </footer>
    </div>
  );
}
