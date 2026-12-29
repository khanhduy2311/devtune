import { norm, readVideos, type Track } from "../model.ts";
import { validVideo } from "./youtubeData.ts";

export function csvTracks(input: string) {
  const rows = input.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  let column = 0;
  const videos = new Set<string>();
  for (const row of rows) {
    const cells = row
      .split(/[,;\t]/)
      .map((cell) => cell.trim().replace(/^"|"$/g, ""));
    const header = cells.findIndex((v) =>
      /^(video id|id video|ma video|song id|video url|url video|videoid)$/i.test(
        norm(v),
      ),
    );
    if (header !== -1) {
      column = header;
      continue;
    }
    const cell = cells[column] || "";
    const id = validVideo(cell) ? cell : readVideos(cell).ids[0];
    if (id) videos.add(id);
  }
  return [...videos];
}

export function placeholders(videos: string[]): Track[] {
  return [...new Set(videos.filter(validVideo))].map((video) => ({
    id: "yt-" + video,
    video,
    title: "YouTube · " + video,
    author: "YouTube",
    cover: 7,
    duration: 0,
    plays: 1,
  }));
}
