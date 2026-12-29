"use client";

import type { Asset } from "@/admin/client";
import { ResourceManager } from "@/admin/ResourceManager";

export default function BannersPage() {
  return (
    <ResourceManager
      resource="banners" title="Homepage banners" noun="banner"
      intro="Large images on the homepage. They rotate in the order set here."
      columns={[
        { key: "title_en", label: "Title" },
        { key: "image", label: "Image", render: (r) => { const a = r.image_detail as Asset | null; return a?.thumb_url ? <img src={a.thumb_url} alt="" className="a-thumb" /> : null; } },
        { key: "order", label: "Order" },
        { key: "is_active", label: "Showing", render: (r) => (r.is_active ? "Yes" : "No") },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 160 },
        { name: "subtitle", label: "Supporting line", bilingual: true, maxLength: 300 },
        { name: "image", label: "Image", type: "media", kind: "image", required: true, help: "A wide photograph works best (about 21:9, at least 1600 pixels wide)." },
        { name: "link_url", label: "Link", help: "Optional. Use /news for a page on this site, or a full https:// address.", maxLength: 300 },
        { name: "link_label", label: "Link text", bilingual: true, maxLength: 60 },
        { name: "order", label: "Order", type: "number", help: "Lower numbers show first." },
        { name: "is_active", label: "Show this banner", type: "bool", initial: true },
      ]}
    />
  );
}
