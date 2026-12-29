"use client";

import { when } from "@/admin/client";
import { ResourceManager } from "@/admin/ResourceManager";

export default function VideosPage() {
  return (
    <ResourceManager
      resource="videos" title="Videos" noun="video" searchable
      intro="Add a YouTube link, or upload a short clip (MP4 or WebM, up to 28 MB). Use YouTube for anything longer."
      columns={[
        { key: "title_en", label: "Title" },
        { key: "source", label: "Source", render: (r) => (r.source === "youtube" ? "YouTube" : "Uploaded file") },
        { key: "is_published", label: "Published", render: (r) => (r.is_published ? "Yes" : "No") },
        { key: "published_at", label: "Date", render: (r) => when(r.published_at as string, false) },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 200 },
        { name: "description", label: "Description", type: "textarea", bilingual: true },
        { name: "source", label: "Source", type: "select", required: true, initial: "youtube", options: [{ value: "youtube", label: "YouTube" }, { value: "upload", label: "Uploaded file" }] },
        { name: "youtube_id", label: "YouTube link", help: "Paste the video's link from YouTube.", showIf: (v) => v.source === "youtube" },
        { name: "file", label: "Video file", type: "media", kind: "video", showIf: (v) => v.source === "upload" },
        { name: "poster", label: "Preview image", type: "media", kind: "image", help: "Optional for YouTube. Recommended for uploaded files." },
        { name: "published_at", label: "Date", type: "datetime", required: true, initial: () => new Date().toISOString() },
        { name: "is_published", label: "Show on the website", type: "bool", initial: true },
      ]}
    />
  );
}
