import { openai } from "@workspace/integrations-openai-ai-server";
import type { Candidate } from "@workspace/db";
import type { EditorialMemory } from "@workspace/db";

type CommentRow = { author: string; text: string; likeCount: number };

function buildContext(candidate: Candidate) {
  const comments = (candidate.comments as CommentRow[] | null) || [];
  const commentSample = comments
    .slice(0, 15)
    .map((c) => `"${c.text}" (${c.likeCount} likes)`)
    .join("\n");

  const manualMaterial = (candidate as any).sourceMaterial as string | null | undefined;
  const transcriptSnippet = manualMaterial
    ? manualMaterial.slice(0, 4000) + (manualMaterial.length > 4000 ? "..." : "")
    : candidate.transcript
      ? candidate.transcript.slice(0, 3000) + (candidate.transcript.length > 3000 ? "..." : "")
      : "No transcript available.";

  const specialName = candidate.specialTitle || candidate.title || "Unknown Special";
  const comedianName = candidate.comedianName || candidate.channelName || "Unknown Comedian";
  const views = candidate.viewCount?.toLocaleString() ?? "unknown";
  const subs = candidate.subscriberCount?.toLocaleString() ?? "unknown";
  const likes = candidate.likeCount?.toLocaleString() ?? "unknown";
  const published = candidate.youtubePublishedAt ?? "unknown";
  const duration = candidate.durationSeconds
    ? `${Math.floor(candidate.durationSeconds / 60)} minutes`
    : "unknown";

  return { specialName, comedianName, views, subs, likes, published, duration, transcriptSnippet, commentSample };
}

export interface ResearchResult {
  factualSummary: string;
  careerContext: string;
  releaseContext: string;
  existingCoverage: string;
  viewerReactionThemes: string;
  distinctiveQualities: string;
  whyOverlooked: string;
  idealAudience: string;
  comparablePerformers: string;
  potentialAngles: Array<{ title: string; description: string }>;
  claimsRequiringVerification: string;
  sources: Array<{ url: string; title: string }>;
}

export async function generateResearchPacket(
  candidate: Candidate,
): Promise<ResearchResult> {
  const ctx = buildContext(candidate);

  const prompt = `You are a senior editorial researcher specializing in stand-up comedy. Your job is to build a thorough research packet for an editor who will write a critical article about a comedy special. 

IMPORTANT RULES:
- Never invent facts, quotes, credits, statistics, reviews, or audience reactions.
- Clearly separate verified facts from analysis/inference.
- Flag any claim that requires human verification.
- Be specific, not generic.

SPECIAL: "${ctx.specialName}"
COMEDIAN: ${ctx.comedianName}
Views: ${ctx.views} | Subscribers: ${ctx.subs} | Likes: ${ctx.likes}
Published: ${ctx.published} | Duration: ${ctx.duration}
Description: ${candidate.description?.slice(0, 400) || "Not available"}

Transcript excerpt:
${ctx.transcriptSnippet}

Top viewer comments:
${ctx.commentSample || "No comments available."}

Editor's notes: ${candidate.editorNotes || "None provided."}

Respond with a JSON object exactly matching this structure:
{
  "factualSummary": "2-3 paragraphs of verified facts only",
  "careerContext": "Where this fits in the comedian's career trajectory",
  "releaseContext": "What was happening in comedy/culture when this released",
  "existingCoverage": "What critical coverage exists (or note if minimal)",
  "viewerReactionThemes": "Common themes in how audiences respond",
  "distinctiveQualities": "What makes the comedic voice or craft distinctive",
  "whyOverlooked": "Most likely reasons this hasn't reached its deserved audience",
  "idealAudience": "Who would most appreciate this and why",
  "comparablePerformers": "2-3 comparable comedians or specials with brief explanation",
  "potentialAngles": [
    {"title": "Angle title", "description": "One sentence angle description"},
    {"title": "Angle title", "description": "One sentence angle description"},
    {"title": "Angle title", "description": "One sentence angle description"},
    {"title": "Angle title", "description": "One sentence angle description"}
  ],
  "claimsRequiringVerification": "List any specific claims in this packet that need human fact-checking",
  "sources": [
    {"url": "https://youtube.com/watch?v=${candidate.youtubeId}", "title": "YouTube video"},
    {"url": "https://www.youtube.com/channel/${candidate.channelId || 'unknown'}", "title": "Channel page"}
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 3000,
    messages: [
      { role: "system", content: "You are a rigorous editorial researcher. Always respond with valid JSON only. No markdown fences." },
      { role: "user", content: prompt },
    ],
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(text) as ResearchResult;
    // Ensure required fields
    return {
      factualSummary: parsed.factualSummary || "",
      careerContext: parsed.careerContext || "",
      releaseContext: parsed.releaseContext || "",
      existingCoverage: parsed.existingCoverage || "",
      viewerReactionThemes: parsed.viewerReactionThemes || "",
      distinctiveQualities: parsed.distinctiveQualities || "",
      whyOverlooked: parsed.whyOverlooked || "",
      idealAudience: parsed.idealAudience || "",
      comparablePerformers: parsed.comparablePerformers || "",
      potentialAngles: parsed.potentialAngles || [],
      claimsRequiringVerification: parsed.claimsRequiringVerification || "",
      sources: parsed.sources || [],
    };
  } catch {
    return {
      factualSummary: text.slice(0, 500),
      careerContext: "", releaseContext: "", existingCoverage: "",
      viewerReactionThemes: "", distinctiveQualities: "", whyOverlooked: "",
      idealAudience: "", comparablePerformers: "", potentialAngles: [],
      claimsRequiringVerification: "", sources: [],
    };
  }
}

export interface ScoreRecommendation {
  comedyDistinction: number;
  audienceEnthusiasm: number;
  lackOfCoverage: number;
  shelfLife: number;
  careerContext: number;
  discoverability: number;
  editorialConfidence: number;
  total: number;
  rationale: string;
}

export async function recommendScore(
  candidate: Candidate,
  researchSummary: string,
): Promise<ScoreRecommendation> {
  const ctx = buildContext(candidate);

  const publishedDate = new Date(candidate.youtubePublishedAt || Date.now());
  const ageInDays = Math.max(1, (Date.now() - publishedDate.getTime()) / (1000 * 60 * 60 * 24));
  const viewToSubRatio = (candidate.subscriberCount || 1) > 0
    ? (candidate.viewCount || 0) / (candidate.subscriberCount || 1)
    : 1;

  const prompt = `You are an editorial analyst for "The Underrated Comedy Project." Score this comedy special on each dimension. Be critical and specific — don't inflate scores. Each dimension has a max value shown.

SPECIAL: "${ctx.specialName}" by ${ctx.comedianName}
Views: ${ctx.views} | Subscribers: ${ctx.subs} | Likes: ${ctx.likes}
Age: ${Math.round(ageInDays)} days | View/Sub ratio: ${viewToSubRatio.toFixed(2)}
Published: ${ctx.published}

Research summary:
${researchSummary.slice(0, 800)}

SCORING DIMENSIONS (recommend a value within each range):
1. comedy_distinction (0–25): Is the comedic voice genuinely distinctive?
2. audience_enthusiasm (0–20): How enthusiastic is the existing audience response?
3. lack_of_coverage (0–15): How absent is meaningful critical/mainstream coverage? (15 = almost none, 0 = well covered)
4. shelf_life (0–15): How likely is this to remain worth watching in years?
5. career_context (0–10): Does this represent a meaningful career moment?
6. discoverability (0–10): How easy/hard is it to stumble upon this legitimately?
7. editorial_confidence (0–5): How confident are you in this recommendation?

Respond with JSON only:
{
  "comedyDistinction": <number 0-25>,
  "audienceEnthusiasm": <number 0-20>,
  "lackOfCoverage": <number 0-15>,
  "shelfLife": <number 0-15>,
  "careerContext": <number 0-10>,
  "discoverability": <number 0-10>,
  "editorialConfidence": <number 0-5>,
  "rationale": "2-3 sentences explaining the overall score"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 512,
    messages: [
      { role: "system", content: "Respond with valid JSON only. No markdown." },
      { role: "user", content: prompt },
    ],
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}") as ScoreRecommendation;
    const total = (parsed.comedyDistinction || 0) + (parsed.audienceEnthusiasm || 0) +
      (parsed.lackOfCoverage || 0) + (parsed.shelfLife || 0) + (parsed.careerContext || 0) +
      (parsed.discoverability || 0) + (parsed.editorialConfidence || 0);
    return { ...parsed, total };
  } catch {
    return {
      comedyDistinction: 12, audienceEnthusiasm: 10, lackOfCoverage: 8,
      shelfLife: 8, careerContext: 5, discoverability: 5, editorialConfidence: 3,
      total: 51, rationale: "Score estimated from available data.",
    };
  }
}

export interface ArticleDraft {
  headlineOptions: string[];
  headline: string;
  searchTitle: string;
  metaDescription: string;
  openingHook: string;
  content: string;
  keyTakeaway: string;
  disclosureNote: string;
}

export async function generateArticleDraft(
  candidate: Candidate,
  researchSummary: string,
  format: string,
  angle: string,
  totalScore: number,
  memoryEntries: EditorialMemory[],
): Promise<ArticleDraft> {
  const ctx = buildContext(candidate);

  const memoryGuidance = memoryEntries.length > 0
    ? "\n\nEDITOR'S STYLE MEMORY (apply these lessons):\n" +
      memoryEntries.map((m) => `- [${m.category}] ${m.lesson}${m.example ? ` (e.g., "${m.example}")` : ""}`).join("\n")
    : "";

  const formatGuides: Record<string, string> = {
    full_review: "Write a full critical review (900–1,200 words): assessment of craft, material, performance, and verdict.",
    why_deserves_audience: "Write a persuasive piece (900–1,100 words) making the case for why this deserves more attention.",
    comedian_profile: "Write a profile (1,000–1,400 words) of the comedian using this special as the anchor.",
    craft_analysis: "Write a craft-focused analysis (900–1,200 words) of technique, structure, and comedic voice.",
    curated_list: "Write a curated recommendation piece (800–1,000 words) that places this alongside 3–4 comparable specials.",
    watch_next: "Write a 'watch this next' recommendation (600–900 words): sharp, pointed, no padding.",
    comedy_history: "Write a comedy history piece (1,000–1,500 words) placing this in a broader historical context.",
  };

  const formatGuide = formatGuides[format] || formatGuides.full_review;

  const prompt = `You are a senior comedy critic writing for The Underrated Comedy Project — an independent editorial publication that champions overlooked stand-up specials. Your writing is intelligent, specific, and honest. You write like a respected critic, not a promoter.

WRITING STANDARDS:
- Intelligent, conversational, specific, curious, respectful
- Editorial rather than promotional
- Never use: generic praise, clickbait, fake enthusiasm, marketing clichés, unsupported declarations, excessive adjectives, AI-sounding summaries
- Always: be specific to THIS special and THIS comedian${memoryGuidance}

FORMAT: ${formatGuide}

SPECIAL: "${ctx.specialName}" by ${ctx.comedianName}
Underrated Score: ${totalScore}/100
Published: ${ctx.published} | Duration: ${ctx.duration}
Views: ${ctx.views} | Subscribers: ${ctx.subs}

Research:
${researchSummary}

Chosen angle: ${angle || "Best editorial judgment"}

Respond with JSON only:
{
  "headlineOptions": ["Headline 1", "Headline 2", "Headline 3", "Headline 4", "Headline 5"],
  "headline": "Best headline option",
  "searchTitle": "SEO-optimized title (60 chars max)",
  "metaDescription": "Meta description (155 chars max)",
  "openingHook": "The opening paragraph only (2-3 sentences, strong hook)",
  "content": "Full article body (opening hook + article body, properly paragraphed with \\n\\n between paragraphs)",
  "keyTakeaway": "One-sentence key takeaway for a callout box",
  "disclosureNote": "AI-assisted research and drafting. All facts verified by the editor before publication."
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 3000,
    messages: [
      { role: "system", content: "Respond with valid JSON only. No markdown fences." },
      { role: "user", content: prompt },
    ],
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}") as ArticleDraft;
    return {
      headlineOptions: parsed.headlineOptions || [],
      headline: parsed.headline || ctx.specialName,
      searchTitle: parsed.searchTitle || ctx.specialName,
      metaDescription: parsed.metaDescription || "",
      openingHook: parsed.openingHook || "",
      content: parsed.content || "",
      keyTakeaway: parsed.keyTakeaway || "",
      disclosureNote: parsed.disclosureNote || "AI-assisted research and drafting. All facts verified by the editor before publication.",
    };
  } catch {
    return {
      headlineOptions: [`The Case for ${ctx.specialName}`],
      headline: `The Case for ${ctx.specialName}`,
      searchTitle: ctx.specialName,
      metaDescription: `A critical look at ${ctx.specialName} by ${ctx.comedianName}.`,
      openingHook: "",
      content: response.choices[0]?.message?.content || "",
      keyTakeaway: "",
      disclosureNote: "AI-assisted research and drafting.",
    };
  }
}

const SOCIAL_TYPES = [
  "facebook", "linkedin", "newsletter", "youtube_community",
  "instagram_carousel", "video_script", "quote_graphic",
  "quote_graphic_2", "quote_graphic_3",
  "discussion_question", "discussion_question_2", "discussion_question_3",
] as const;

export async function generateSocialAssets(
  headline: string,
  content: string,
  specialName: string,
  comedianName: string,
  totalScore: number,
  articleSlug: string | null,
): Promise<Array<{ type: string; content: string }>> {
  const articleUrl = articleSlug
    ? `https://underrated.comedy/articles/${articleSlug}`
    : "https://underrated.comedy";

  const prompt = `You are a social media editor for The Underrated Comedy Project. Write copy that is smart and specific — not clickbait, not generic, not promotional-sounding.

Article headline: ${headline}
Special: ${specialName} by ${comedianName}
Underrated Score: ${totalScore}/100
Article URL: ${articleUrl}
Article excerpt: ${content.slice(0, 600)}

Generate social copy for each format. Respond with JSON only:
{
  "facebook": "Facebook post (2-3 paragraphs, conversational, specific to the special)",
  "linkedin": "LinkedIn post (craft-focused angle, 200-300 words)",
  "newsletter": "Newsletter version (300-400 words, personal editor voice)",
  "youtube_community": "YouTube community post (1-2 paragraphs, direct address to comedy fans)",
  "instagram_carousel": "Instagram carousel copy (slide 1: hook, slide 2-4: key points, slide 5: CTA)",
  "video_script": "60-second narrated video script with clear pacing markers [PAUSE], [CUT]",
  "quote_graphic_1": "Short pull quote from the article or about the special (max 120 chars)",
  "quote_graphic_2": "Second pull quote (max 120 chars)",
  "quote_graphic_3": "Third pull quote (max 120 chars)",
  "discussion_question_1": "Discussion question for audience engagement",
  "discussion_question_2": "Second discussion question",
  "discussion_question_3": "Third discussion question"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 2000,
    messages: [
      { role: "system", content: "Respond with valid JSON only. No markdown fences." },
      { role: "user", content: prompt },
    ],
  });

  try {
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}") as Record<string, string>;
    return [
      { type: "facebook", content: parsed.facebook || "" },
      { type: "linkedin", content: parsed.linkedin || "" },
      { type: "newsletter", content: parsed.newsletter || "" },
      { type: "youtube_community", content: parsed.youtube_community || "" },
      { type: "instagram_carousel", content: parsed.instagram_carousel || "" },
      { type: "video_script", content: parsed.video_script || "" },
      { type: "quote_graphic", content: parsed.quote_graphic_1 || "" },
      { type: "quote_graphic", content: parsed.quote_graphic_2 || "" },
      { type: "quote_graphic", content: parsed.quote_graphic_3 || "" },
      { type: "discussion_question", content: parsed.discussion_question_1 || "" },
      { type: "discussion_question", content: parsed.discussion_question_2 || "" },
      { type: "discussion_question", content: parsed.discussion_question_3 || "" },
    ].filter((a) => a.content);
  } catch {
    return [];
  }
}
