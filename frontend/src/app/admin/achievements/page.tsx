"use client";

import { ResourceManager } from "@/admin/ResourceManager";

export default function AchievementsPage() {
  return (
    <ResourceManager
      resource="achievements" title="Achievements" noun="achievement" searchable
      intro="Awards, recognitions and milestones. They are listed by date, newest first."
      columns={[
        { key: "title_en", label: "Title" },
        { key: "date", label: "Date" },
        { key: "issuer_en", label: "Awarded by" },
        { key: "is_published", label: "Published", render: (r) => (r.is_published ? "Yes" : "No") },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 200 },
        { name: "issuer", label: "Awarded by", bilingual: true, maxLength: 200 },
        { name: "description", label: "Description", type: "textarea", bilingual: true },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "image", label: "Photograph", type: "media", kind: "image" },
        { name: "is_published", label: "Show on the website", type: "bool", initial: true },
      ]}
    />
  );
}
