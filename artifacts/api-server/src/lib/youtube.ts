import { logger } from "./logger";

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1).split("?")[0] || null;
    }
    if (
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "youtube.com" ||
      parsed.hostname === "m.youtube.com"
    ) {
      return parsed.searchParams.get("v");
    }
    return null;
  } catch {
    return null;
  }
}

export interface VideoData {
  title: string;
  channelName: string;
  channelId: string;
  viewCount: number;
  likeCount: number;
  subscriberCount: number;
  description: string;
  youtubePublishedAt: string;
  thumbnailUrl: string;
  durationSeconds: number;
}

export interface CommentData {
  author: string;
  text: string;
  likeCount: number;
}

export async function fetchVideoData(youtubeId: string): Promise<VideoData> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY environment variable is not set");
  }

  const videoUrl = `https://www.googleapis.com/youtube/v3/videos?id=${youtubeId}&part=snippet,statistics,contentDetails&key=${apiKey}`;
  const videoRes = await fetch(videoUrl);

  if (!videoRes.ok) {
    throw new Error(`YouTube API error: ${videoRes.status} ${videoRes.statusText}`);
  }

  const videoData = await videoRes.json() as {
    items?: Array<{
      snippet: {
        title: string;
        channelTitle: string;
        channelId: string;
        description: string;
        publishedAt: string;
        thumbnails: { maxres?: { url: string }; high?: { url: string }; default?: { url: string } };
      };
      statistics: {
        viewCount?: string;
        likeCount?: string;
      };
      contentDetails: {
        duration: string;
      };
    }>;
  };

  const item = videoData.items?.[0];
  if (!item) {
    throw new Error(`Video not found: ${youtubeId}`);
  }

  const channelId = item.snippet.channelId;
  const subscriberCount = await fetchSubscriberCount(channelId, apiKey);
  const durationSeconds = parseDuration(item.contentDetails.duration);
  const thumbnail =
    item.snippet.thumbnails.maxres?.url ||
    item.snippet.thumbnails.high?.url ||
    item.snippet.thumbnails.default?.url ||
    "";

  return {
    title: item.snippet.title,
    channelName: item.snippet.channelTitle,
    channelId,
    viewCount: parseInt(item.statistics.viewCount || "0", 10),
    likeCount: parseInt(item.statistics.likeCount || "0", 10),
    subscriberCount,
    description: item.snippet.description,
    youtubePublishedAt: item.snippet.publishedAt,
    thumbnailUrl: thumbnail,
    durationSeconds,
  };
}

async function fetchSubscriberCount(channelId: string, apiKey: string): Promise<number> {
  try {
    const url = `https://www.googleapis.com/youtube/v3/channels?id=${channelId}&part=statistics&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return 0;
    const data = await res.json() as {
      items?: Array<{ statistics: { subscriberCount?: string } }>;
    };
    return parseInt(data.items?.[0]?.statistics?.subscriberCount || "0", 10);
  } catch (err) {
    logger.warn({ err, channelId }, "Failed to fetch subscriber count");
    return 0;
  }
}

export async function fetchComments(youtubeId: string): Promise<CommentData[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return [];

  try {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?videoId=${youtubeId}&part=snippet&maxResults=50&order=relevance&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const data = await res.json() as {
      items?: Array<{
        snippet: {
          topLevelComment: {
            snippet: {
              authorDisplayName: string;
              textDisplay: string;
              likeCount: number;
            };
          };
        };
      }>;
    };

    return (data.items || []).map((item) => ({
      author: item.snippet.topLevelComment.snippet.authorDisplayName,
      text: item.snippet.topLevelComment.snippet.textDisplay,
      likeCount: item.snippet.topLevelComment.snippet.likeCount,
    }));
  } catch (err) {
    logger.warn({ err, youtubeId }, "Failed to fetch comments");
    return [];
  }
}

function parseDuration(iso8601: string): number {
  const match = iso8601.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);
  return hours * 3600 + minutes * 60 + seconds;
}
