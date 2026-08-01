import React, { useState } from "react";
import { Link } from "wouter";
import { useListPublicArticles, useGetPublicStats, useSubscribeNewsletter } from "@workspace/api-client-react";
import { ScoreBadge } from "../components/ScoreBadge";

export function Home() {
  const { data: stats } = useGetPublicStats();
  const { data, isLoading } = useListPublicArticles();
  const articles = data?.articles;
  
  const subscribe = useSubscribeNewsletter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [subscribed, setSubscribed] = useState(false);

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

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="py-12 px-6 text-center border-b max-w-4xl mx-auto w-full">
        {stats && (
          <div className="text-muted-foreground font-mono text-sm mb-6 uppercase tracking-wider">
            {stats.publishedCount} specials documented
          </div>
        )}
        <h1 className="text-5xl md:text-7xl font-serif text-foreground font-semibold tracking-tight mb-4">
          The Underrated<br/>Comedy Project
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground font-sans max-w-2xl mx-auto mb-8">
          Finding stand-up specials that deserved a bigger audience.
        </p>
        <p className="font-serif italic text-foreground text-lg md:text-xl max-w-2xl mx-auto leading-relaxed border-l-4 border-primary pl-6 py-2 text-left">
          "We are not reviewing what just came out. We are preserving what deserves another audience."
        </p>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-16">
        {isLoading ? (
          <div className="text-center font-mono text-muted-foreground">Loading archive...</div>
        ) : !articles || articles.length === 0 ? (
          <div className="py-24 text-center text-muted-foreground font-serif italic text-xl">
            The archive is currently empty. Check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {articles.map((article) => (
              <Link key={article.slug} href={`/articles/${article.slug}`} className="group block">
                <article className="bg-card border rounded-lg overflow-hidden transition-shadow hover:shadow-lg flex flex-col h-full">
                  <div className="aspect-video relative overflow-hidden bg-muted">
                    {article.thumbnailUrl ? (
                      <img 
                        src={article.thumbnailUrl} 
                        alt={article.headline} 
                        className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground font-mono">
                        No Image
                      </div>
                    )}
                    <div className="absolute top-4 left-4">
                      <ScoreBadge score={article.underratedScore} />
                    </div>
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <div className="text-sm font-mono text-muted-foreground mb-3 uppercase tracking-wider">
                      {article.comedianName || article.specialTitle}
                    </div>
                    <h2 className="text-2xl font-serif font-bold mb-4 group-hover:text-primary transition-colors leading-tight">
                      {article.headline}
                    </h2>
                    <p className="text-muted-foreground font-sans line-clamp-2 mt-auto text-base">
                      {article.openingHook}
                    </p>
                  </div>
                </article>
              </Link>
            ))}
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
