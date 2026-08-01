import { logger } from "./logger";

export async function fetchTranscript(youtubeId: string): Promise<string | null> {
  try {
    // Dynamic import to avoid issues if package is not available
    const { YoutubeTranscript } = await import("youtube-transcript");
    const transcript = await YoutubeTranscript.fetchTranscript(youtubeId);
    if (!transcript || transcript.length === 0) return null;
    return transcript.map((t: { text: string }) => t.text).join(" ");
  } catch (err) {
    logger.warn({ err, youtubeId }, "Transcript not available for video");
    return null;
  }
}
