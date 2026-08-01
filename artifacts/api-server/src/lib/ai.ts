import { openai } from "@workspace/integrations-openai-ai-server";
import type { CommentData } from "./youtube";
import type { ArticleAngle } from "@workspace/db";

interface VideoContext {
  title: string;
  channelName: string;
  viewCount: number;
  likeCount: number;
  subscriberCount: number;
  description: string;
  youtubePublishedAt: string;
  durationSeconds: number;
  transcript: string | null;
  comments: CommentData[];
}

export async function generateResearchSummary(ctx: VideoContext): Promise<string> {
  const transcriptSnippet = ctx.transcript
    ? ctx.transcript.slice(0, 3000) + (ctx.transcript.length > 3000 ? "..." : "")
    : "No transcript available.";

  const commentSample = ctx.comments
    .slice(0, 15)
    .map((c) => `"${c.text}" (${c.likeCount} likes)`)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 2048,
    messages: [
      {
        role: "system",
        content: `You are an editorial researcher specializing in stand-up comedy and comedy specials. You write concise, insightful research summaries for editors who are preparing to write about a comedy special.`,
      },
      {
        role: "user",
        content: `Research the comedian and comedy special based on the following data. Write a structured summary covering: (1) who the comedian is and their background, (2) what this special is about thematically, (3) the critical and audience reception based on the comments, and (4) any interesting context about how this special fits into the comedian's career or the comedy landscape.

Title: ${ctx.title}
Channel: ${ctx.channelName}
Views: ${ctx.viewCount.toLocaleString()}
Likes: ${ctx.likeCount.toLocaleString()}
Subscribers: ${ctx.subscriberCount.toLocaleString()}
Published: ${ctx.youtubePublishedAt}
Duration: ${Math.round(ctx.durationSeconds / 60)} minutes

Description:
${ctx.description.slice(0, 500)}

Transcript excerpt:
${transcriptSnippet}

Top comments:
${commentSample || "No comments available."}

Write a 300-400 word research summary for an editorial team.`,
      },
    ],
  });

  return response.choices[0]?.message?.content || "Research summary unavailable.";
}

export interface UnderratedResult {
  score: number;
  explanation: string;
}

export async function calculateUnderratedScore(ctx: VideoContext): Promise<UnderratedResult> {
  // Calculate raw score components
  const publishedDate = new Date(ctx.youtubePublishedAt);
  const ageInDays = Math.max(1, (Date.now() - publishedDate.getTime()) / (1000 * 60 * 60 * 24));

  // View-to-subscriber ratio: lower ratio = more underrated
  const viewToSubRatio = ctx.subscriberCount > 0 ? ctx.viewCount / ctx.subscriberCount : 1;
  // Normalize: ratio < 0.1 = very underrated (score 80+), ratio > 5 = well-known (score 20-)
  const ratioScore = Math.max(0, Math.min(100, 100 - (viewToSubRatio / 5) * 100));

  // Like rate: high engagement relative to views suggests quality despite low reach
  const likeRate = ctx.viewCount > 0 ? ctx.likeCount / ctx.viewCount : 0;
  // Normalize: 5%+ like rate = high quality signal
  const engagementScore = Math.min(100, (likeRate / 0.05) * 50);

  // Age factor: older content with low views is more underrated
  const ageFactor = Math.min(1, ageInDays / 365);
  const ageScore = ageFactor * 30;

  // Raw weighted score
  const rawScore = ratioScore * 0.5 + engagementScore * 0.3 + ageScore * 0.2;
  const score = Math.round(Math.max(0, Math.min(100, rawScore)));

  // AI explanation
  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 512,
    messages: [
      {
        role: "system",
        content: `You are an editorial analyst who explains why comedy specials are underrated or overrated. Be direct, specific, and insightful.`,
      },
      {
        role: "user",
        content: `A comedy special has been given an Underrated Score of ${score}/100. Explain in 2-3 sentences why this score makes sense, referencing the actual data below.

Title: ${ctx.title}
Comedian: ${ctx.channelName}
Views: ${ctx.viewCount.toLocaleString()}
Subscribers: ${ctx.subscriberCount.toLocaleString()}
Likes: ${ctx.likeCount.toLocaleString()}
Published: ${ctx.youtubePublishedAt} (${Math.round(ageInDays)} days ago)
View-to-subscriber ratio: ${viewToSubRatio.toFixed(2)}
Like rate: ${(likeRate * 100).toFixed(1)}%

Score interpretation: 0-40 = widely seen / possibly overhyped, 41-65 = moderate reach, 66-100 = genuine hidden gem.`,
      },
    ],
  });

  const explanation = response.choices[0]?.message?.content || `Underrated Score: ${score}/100.`;

  return { score, explanation };
}

export async function generateArticleAngles(ctx: VideoContext, researchSummary: string): Promise<ArticleAngle[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 1024,
    messages: [
      {
        role: "system",
        content: `You are a senior comedy critic and editor. You generate distinct, compelling article angles for writing about comedy specials. Each angle should be a genuinely different way to approach the piece.`,
      },
      {
        role: "user",
        content: `Generate exactly 4 distinct article angles for writing about this comedy special. Each angle should have a specific hook and a different editorial lens. Respond as JSON: { "angles": [{ "title": "...", "description": "..." }] }

Special: ${ctx.title}
Comedian: ${ctx.channelName}
Research: ${researchSummary.slice(0, 800)}`,
      },
    ],
  });

  try {
    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content) as { angles?: ArticleAngle[] };
    return (parsed.angles || []).slice(0, 5);
  } catch {
    return [
      { title: "The Hidden Gem", description: "Why this special deserves a much wider audience." },
      { title: "The Comedian's Voice", description: "What makes this comedian's perspective unique." },
    ];
  }
}

export async function generateArticleDraft(
  ctx: VideoContext,
  researchSummary: string,
  angle: ArticleAngle,
  underratedScore: number,
): Promise<{ headline: string; content: string }> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 2048,
    messages: [
      {
        role: "system",
        content: `You are a comedy critic writing for a serious editorial publication that champions overlooked stand-up specials. Your writing is intelligent, specific, and avoids both puff-piece praise and cheap cynicism. Write in a clean, confident editorial voice.`,
      },
      {
        role: "user",
        content: `Write an approximately 800-word editorial article about this comedy special. Use the angle provided as your editorial lens.

Special: ${ctx.title}
Comedian: ${ctx.channelName}
Underrated Score: ${underratedScore}/100
Published: ${ctx.youtubePublishedAt}
Duration: ${Math.round(ctx.durationSeconds / 60)} minutes

Research:
${researchSummary}

Article angle:
Title: ${angle.title}
Description: ${angle.description}

Respond as JSON: { "headline": "...", "content": "..." }
The headline should be specific and editorial — not generic. The content should be a full article with a strong opening, developed argument, and memorable close.`,
      },
    ],
  });

  try {
    const text = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(text) as { headline?: string; content?: string };
    return {
      headline: parsed.headline || ctx.title,
      content: parsed.content || "Article draft unavailable.",
    };
  } catch {
    const raw = response.choices[0]?.message?.content || "";
    return {
      headline: ctx.title,
      content: raw || "Article draft unavailable.",
    };
  }
}

export async function generateSocialContent(
  title: string,
  channelName: string,
  headline: string,
  content: string,
  underratedScore: number,
  slug: string | null,
): Promise<{ twitterThread: string; instagramCaption: string; teaserBlurb: string }> {
  const articleUrl = slug ? `/articles/${slug}` : "";

  const response = await openai.chat.completions.create({
    model: "gpt-5.6-terra",
    max_completion_tokens: 1024,
    messages: [
      {
        role: "system",
        content: `You are a social media editor for a comedy criticism publication. Write punchy, intelligent social copy that drives clicks without being clickbait.`,
      },
      {
        role: "user",
        content: `Write social media content for this article about a comedy special.

Special: ${title}
Comedian: ${channelName}
Headline: ${headline}
Underrated Score: ${underratedScore}/100
Article excerpt: ${content.slice(0, 600)}
${articleUrl ? `Article URL: ${articleUrl}` : ""}

Respond as JSON:
{
  "twitterThread": "Opening tweet (max 280 chars) that hooks, does not use hashtags",
  "instagramCaption": "2-3 short paragraphs, conversational, ends with a call to action",
  "teaserBlurb": "One punchy sentence (max 120 chars) for use in newsletters and previews"
}`,
      },
    ],
  });

  try {
    const text = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(text) as {
      twitterThread?: string;
      instagramCaption?: string;
      teaserBlurb?: string;
    };
    return {
      twitterThread: parsed.twitterThread || "",
      instagramCaption: parsed.instagramCaption || "",
      teaserBlurb: parsed.teaserBlurb || "",
    };
  } catch {
    return {
      twitterThread: `${headline} — ${title} deserves your attention.`,
      instagramCaption: `We wrote about ${title} by ${channelName}. Read it.`,
      teaserBlurb: `${channelName}'s ${title} is better than you think.`,
    };
  }
}
