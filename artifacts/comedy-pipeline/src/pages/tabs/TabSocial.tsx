import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetSocialAssets, 
  useGenerateSocialAssets,
  getGetSocialAssetsQueryKey
} from "@workspace/api-client-react";
import { Copy, Check, Share2 } from "lucide-react";

const PLATFORM_LABELS: Record<string, string> = {
  facebook: "Facebook Post",
  linkedin: "LinkedIn",
  newsletter: "Newsletter Snippet",
  youtube_community: "YouTube Community",
  instagram_carousel: "Instagram Carousel",
  video_script: "Video Script",
  quote_graphic: "Quote Graphic",
  discussion_question: "Discussion Question"
};

export function TabSocial({ id, candidate }: { id: number, candidate: any }) {
  const queryClient = useQueryClient();
  const { data: assets, isLoading } = useGetSocialAssets(id);
  const generate = useGenerateSocialAssets();

  const [copiedId, setCopiedId] = React.useState<number | null>(null);

  const handleGenerate = async () => {
    try {
      await generate.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getGetSocialAssetsQueryKey(id) });
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopy = (id: number, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading) return <div className="font-mono text-muted-foreground">Loading social assets...</div>;

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end border-b pb-4">
        <div>
          <h2 className="font-serif text-3xl font-bold mb-2">Social Assets</h2>
          <p className="font-sans text-muted-foreground">Platform-specific copy to distribute the article.</p>
        </div>
        <button 
          onClick={handleGenerate}
          disabled={generate.isPending}
          className="px-6 py-2 bg-primary text-primary-foreground font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          {generate.isPending ? "Generating..." : (assets && assets.length > 0 ? "Regenerate Assets" : "Generate Assets")}
        </button>
      </header>

      {!assets || assets.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground font-serif italic text-xl border border-dashed rounded-lg">
          No social assets generated yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assets.map((asset) => (
            <div key={asset.id} className="bg-card border rounded-lg overflow-hidden flex flex-col">
              <div className="bg-muted/50 px-4 py-2 border-b flex justify-between items-center">
                <span className="font-mono text-xs uppercase tracking-wider font-bold">
                  {PLATFORM_LABELS[asset.type] || asset.type}
                </span>
                <button 
                  onClick={() => handleCopy(asset.id, asset.content)}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                  title="Copy to clipboard"
                >
                  {copiedId === asset.id ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <div className="p-4 font-sans text-foreground whitespace-pre-wrap flex-1 text-sm">
                {asset.content}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
