import React, { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetCandidateArticle, 
  useGenerateArticle,
  useSaveArticle,
  useApproveArticle,
  useRejectArticle,
  usePublishArticle,
  getGetCandidateArticleQueryKey,
  getGetCandidateQueryKey
} from "@workspace/api-client-react";
import { StatusBadge } from "../../components/StatusBadge";
import { Check } from "lucide-react";

const FORMATS = [
  { id: "full_review", label: "Full Review" },
  { id: "why_deserves_audience", label: "Why It Deserves an Audience" },
  { id: "comedian_profile", label: "Comedian Profile" },
  { id: "craft_analysis", label: "Craft Analysis" },
  { id: "curated_list", label: "Curated List inclusion" },
  { id: "watch_next", label: "Watch Next" },
  { id: "comedy_history", label: "Comedy History Context" },
];

export function TabArticle({ id, candidate }: { id: number, candidate: any }) {
  const queryClient = useQueryClient();
  const { data: article, isLoading } = useGetCandidateArticle(id);
  
  const generate = useGenerateArticle();
  const save = useSaveArticle();
  const approve = useApproveArticle();
  const reject = useRejectArticle();
  const publish = usePublishArticle();

  const [genFormat, setGenFormat] = useState("full_review");
  const [genAngle, setGenAngle] = useState(candidate.suggestedAngle || "");
  const [genInstructions, setGenInstructions] = useState("");

  const [formData, setFormData] = useState({
    headline: "",
    searchTitle: "",
    metaDescription: "",
    openingHook: "",
    content: "",
    keyTakeaway: "",
    slug: "",
    disclosureNote: "",
  });

  const initializedForId = useRef<number | null>(null);
  const lastSaved = useRef<any>({});
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    if (article && initializedForId.current !== article.id) {
      initializedForId.current = article.id;
      const initial = {
        headline: article.headline || "",
        searchTitle: article.searchTitle || "",
        metaDescription: article.metaDescription || "",
        openingHook: article.openingHook || "",
        content: article.content || "",
        keyTakeaway: article.keyTakeaway || "",
        slug: article.slug || "",
        disclosureNote: article.disclosureNote || "",
      };
      setFormData(initial);
      lastSaved.current = initial;
    }
  }, [article]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const saveFnRef = useRef(save.mutateAsync);
  saveFnRef.current = save.mutateAsync;

  const handleBlur = useCallback(async (fieldName: string) => {
    const val = (formData as any)[fieldName];
    if (val !== lastSaved.current[fieldName]) {
      setSaveStatus("Saving...");
      try {
        await saveFnRef.current({ id, data: { [fieldName]: val } });
        lastSaved.current[fieldName] = val;
        setSaveStatus("Saved ✓");
        setTimeout(() => setSaveStatus(""), 2000);
      } catch (err) {
        setSaveStatus("Error");
      }
    }
  }, [formData, id]);

  const handleGenerate = async () => {
    try {
      await generate.mutateAsync({ id, data: { format: genFormat, angle: genAngle, instructions: genInstructions } });
      queryClient.invalidateQueries({ queryKey: getGetCandidateArticleQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAction = async (action: 'approve' | 'reject' | 'publish') => {
    try {
      if (action === 'approve') await approve.mutateAsync({ id });
      if (action === 'reject') await reject.mutateAsync({ id });
      if (action === 'publish') await publish.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetCandidateArticleQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getGetCandidateQueryKey(id) });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) return <div className="font-mono text-muted-foreground">Loading article...</div>;

  if (!article) {
    return (
      <div className="max-w-2xl mx-auto bg-card border rounded-lg p-8 space-y-6">
        <h2 className="font-serif text-2xl font-bold border-b pb-2">Generate Article</h2>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Format</label>
            <select 
              value={genFormat} onChange={e => setGenFormat(e.target.value)}
              className="w-full px-4 py-2 border rounded font-sans focus:border-primary focus:outline-none"
            >
              {FORMATS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Angle</label>
            <textarea 
              value={genAngle} onChange={e => setGenAngle(e.target.value)}
              className="w-full px-4 py-2 border rounded font-sans focus:border-primary focus:outline-none min-h-[100px]"
              placeholder="What makes this special unique?"
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Extra Instructions (Optional)</label>
            <textarea 
              value={genInstructions} onChange={e => setGenInstructions(e.target.value)}
              className="w-full px-4 py-2 border rounded font-sans focus:border-primary focus:outline-none min-h-[80px]"
            />
          </div>

          <button 
            onClick={handleGenerate}
            disabled={generate.isPending}
            className="w-full py-3 bg-primary text-primary-foreground font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {generate.isPending ? "Drafting with AI..." : "Generate Draft"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between border-b pb-4 sticky top-0 bg-background z-10 py-2">
        <div className="flex items-center gap-4">
          <h2 className="font-serif text-2xl font-bold">Article Editor</h2>
          <StatusBadge status={candidate.status} />
          {saveStatus && (
            <span className="font-mono text-xs text-primary flex items-center gap-1 transition-opacity">
              <Check className="w-3 h-3" /> {saveStatus}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {candidate.status !== 'published' && (
             <button onClick={() => handleAction('reject')} className="px-4 py-2 text-destructive border border-destructive rounded font-medium hover:bg-destructive/10 text-sm">
               Reject
             </button>
          )}
          {(candidate.status === 'drafting' || candidate.status === 'awaiting_approval') && (
            <button onClick={() => handleAction('approve')} className="px-4 py-2 text-primary border border-primary rounded font-medium hover:bg-primary/10 text-sm">
              Approve
            </button>
          )}
          {candidate.status === 'approved' && (
            <button onClick={() => handleAction('publish')} className="px-4 py-2 bg-secondary text-secondary-foreground rounded font-medium hover:bg-secondary/90 text-sm">
              Publish
            </button>
          )}
          {(candidate.status === 'approved' || candidate.status === 'published') && article.slug && (
            <a href={`/articles/${article.slug}`} target="_blank" className="px-4 py-2 bg-secondary text-secondary-foreground rounded font-medium hover:bg-secondary/90 text-sm">
              {candidate.status === 'published' ? 'View Live ↗' : 'Preview ↗'}
            </a>
          )}
        </div>
      </header>

      {article.headlineOptions && article.headlineOptions.length > 0 && (
        <div className="bg-muted/30 p-4 rounded-lg space-y-3">
          <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Generated Headlines</label>
          <div className="flex flex-wrap gap-2">
            {article.headlineOptions.map((h: string, i: number) => (
              <button 
                key={i} 
                onClick={() => { setFormData(prev => ({...prev, headline: h})); handleBlur('headline'); }}
                className="text-left px-3 py-2 bg-card border rounded shadow-sm hover:border-primary transition-colors font-serif text-sm"
              >
                {h}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6 max-w-4xl">
        <div className="space-y-2">
          <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Headline</label>
          <input 
            name="headline" value={formData.headline} onChange={handleChange} onBlur={() => handleBlur('headline')}
            className="w-full px-4 py-3 border rounded text-2xl font-serif focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Search Title</label>
            <input 
              name="searchTitle" value={formData.searchTitle} onChange={handleChange} onBlur={() => handleBlur('searchTitle')}
              className="w-full px-4 py-2 border rounded font-sans focus:border-primary focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Meta Description</label>
            <textarea 
              name="metaDescription" value={formData.metaDescription} onChange={handleChange} onBlur={() => handleBlur('metaDescription')}
              className="w-full px-4 py-2 border rounded font-sans focus:border-primary focus:outline-none min-h-[60px]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Opening Hook</label>
          <textarea 
            name="openingHook" value={formData.openingHook} onChange={handleChange} onBlur={() => handleBlur('openingHook')}
            className="w-full px-4 py-3 border rounded font-serif italic text-lg focus:border-primary focus:outline-none min-h-[80px]"
          />
        </div>

        <div className="space-y-2">
          <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground flex justify-between">
            <span>Body Content</span>
            <span className="normal-case font-sans">Supports Markdown</span>
          </label>
          <textarea 
            name="content" value={formData.content} onChange={handleChange} onBlur={() => handleBlur('content')}
            className="w-full px-6 py-4 border rounded font-sans leading-relaxed focus:border-primary focus:outline-none min-h-[500px]"
          />
        </div>

        <div className="space-y-2">
          <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Key Takeaway</label>
          <textarea 
            name="keyTakeaway" value={formData.keyTakeaway} onChange={handleChange} onBlur={() => handleBlur('keyTakeaway')}
            className="w-full px-4 py-3 border border-primary/50 bg-primary/5 rounded font-serif text-lg focus:border-primary focus:outline-none min-h-[80px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              URL Slug
              {article.slug && <span className="ml-2 normal-case font-sans text-muted-foreground/70">/articles/{article.slug}</span>}
            </label>
            <input 
              name="slug" value={formData.slug} onChange={handleChange} onBlur={() => handleBlur('slug')}
              className="w-full px-4 py-2 border rounded font-mono text-sm focus:border-primary focus:outline-none"
              placeholder="auto-generated on publish"
            />
          </div>
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Disclosure</label>
            <textarea 
              name="disclosureNote" value={formData.disclosureNote} onChange={handleChange} onBlur={() => handleBlur('disclosureNote')}
              className="w-full px-4 py-2 border rounded font-sans text-sm focus:border-primary focus:outline-none min-h-[60px]"
              placeholder="Disclosure statement shown at the bottom of the public article"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
