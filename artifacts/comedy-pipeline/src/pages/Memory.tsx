import React, { useState } from "react";
import { useListMemory, useCreateMemoryEntry, useDeleteMemoryEntry } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

const CATEGORIES = [
  "Headline Pattern",
  "Article Format",
  "Topic Performance",
  "Comparison Style",
  "Phrases to Avoid",
  "Editor Correction",
  "Other"
];

export function Memory() {
  const queryClient = useQueryClient();
  const { data: memories, isLoading } = useListMemory();
  const createMemory = useCreateMemoryEntry();
  const deleteMemory = useDeleteMemoryEntry();

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [lesson, setLesson] = useState("");
  const [example, setExample] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lesson || !category) return;
    try {
      await createMemory.mutateAsync({ data: { category, lesson, example } });
      queryClient.invalidateQueries({ queryKey: ["listMemory"] });
      setLesson("");
      setExample("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this memory entry?")) return;
    try {
      await deleteMemory.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["listMemory"] });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) return <div className="font-mono text-muted-foreground">Loading memory...</div>;

  const grouped = CATEGORIES.map(cat => ({
    category: cat,
    entries: memories?.filter(m => m.category === cat) || []
  }));

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-4xl font-bold mb-2">Editorial Memory</h1>
        <p className="font-sans text-muted-foreground max-w-2xl">
          System prompts and learned heuristics that guide AI generation. Adding entries here shapes future research and drafting.
        </p>
      </header>

      <section className="bg-card border p-6 rounded-lg shadow-sm">
        <h2 className="font-serif text-xl font-bold mb-4">Add Memory Entry</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Category</label>
              <select 
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-4 py-2 border bg-background rounded font-sans focus:outline-none focus:border-primary"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Lesson / Rule</label>
              <textarea 
                value={lesson}
                onChange={e => setLesson(e.target.value)}
                placeholder="e.g. Do not use the word 'masterpiece' unless the score is > 90."
                className="w-full px-4 py-2 border bg-background rounded font-sans focus:outline-none focus:border-primary min-h-[80px]"
                required
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Example (Optional)</label>
              <textarea 
                value={example}
                onChange={e => setExample(e.target.value)}
                placeholder="e.g. Good: 'A confident, restrained hour.' Bad: 'A masterful tour-de-force.'"
                className="w-full px-4 py-2 border bg-background rounded font-sans focus:outline-none focus:border-primary min-h-[60px]"
              />
            </div>
          </div>
          <button 
            type="submit"
            disabled={createMemory.isPending}
            className="px-6 py-2 bg-primary text-primary-foreground font-sans font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {createMemory.isPending ? "Adding..." : "Add Entry"}
          </button>
        </form>
      </section>

      <section className="space-y-8">
        {grouped.map(group => (
          <div key={group.category} className="space-y-4">
            <h3 className="font-serif text-2xl font-bold border-b pb-2 text-foreground/90">{group.category}</h3>
            {group.entries.length === 0 ? (
              <p className="text-muted-foreground italic font-serif py-4">No entries in this category.</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {group.entries.map(entry => (
                  <div key={entry.id} className="bg-card border rounded-lg p-5 flex justify-between gap-4 group">
                    <div className="space-y-3 flex-1">
                      <p className="font-sans font-medium text-foreground">{entry.lesson}</p>
                      {entry.example && (
                        <div className="bg-background border p-3 rounded text-sm font-sans text-muted-foreground border-l-2 border-l-primary/50">
                          {entry.example}
                        </div>
                      )}
                    </div>
                    <button 
                      onClick={() => handleDelete(entry.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors h-fit p-1 opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
