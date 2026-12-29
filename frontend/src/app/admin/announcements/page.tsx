"use client";

import { when } from "@/admin/client";
import { ResourceManager } from "@/admin/ResourceManager";

export default function AnnouncementsPage() {
  return (
    <ResourceManager
      resource="announcements" title="Announcements" noun="announcement" searchable
      intro="The newest active announcement shows in the bar at the top of every page."
      columns={[
        { key: "text_en", label: "Announcement" },
        { key: "is_active", label: "Showing", render: (r) => (r.is_active ? "Yes" : "No") },
        { key: "starts_at", label: "From", render: (r) => when(r.starts_at as string) },
        { key: "ends_at", label: "Until", render: (r) => when(r.ends_at as string) || "No end date" },
      ]}
      fields={[
        { name: "text", label: "Text", bilingual: true, required: true, maxLength: 300 },
        { name: "link_url", label: "Link", help: "Optional. Use /contact for a page on this site, or a full https:// address.", maxLength: 300 },
        { name: "starts_at", label: "Show from", type: "datetime", required: true, initial: () => new Date().toISOString() },
        { name: "ends_at", label: "Show until", type: "datetime", help: "Leave empty to show until you turn it off." },
        { name: "is_active", label: "Show this announcement", type: "bool", initial: true },
      ]}
    />
  );
}
