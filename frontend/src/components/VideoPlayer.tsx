"use client";

import { useState } from "react";
import type { Video } from "@/lib/api";

/**
 * YouTube videos load only after the visitor presses play (no third-party
 * requests or cookies before that); uploaded files use the native player.
 */
export function VideoPlayer({ video, playLabel }: { video: Video; playLabel: string }) {
  const [playing, setPlaying] = useState(false);

  if (video.source === "upload" && video.file) {
    return <video className="video-frame" controls preload="none" poster={video.poster?.url} src={video.file.url} />;
  }
  if (playing) {
    return (
      <iframe
        className="video-frame"
        src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}?autoplay=1&rel=0`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  return (
    <button type="button" className="video-frame video-facade" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${video.title}`}>
      <img src={video.poster?.url ?? `https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`} alt="" loading="lazy" />
      <span className="video-play" aria-hidden="true" />
    </button>
  );
}
