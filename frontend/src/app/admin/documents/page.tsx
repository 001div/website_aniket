"use client";

import { when, type Asset } from "@/admin/client";
import { ResourceManager } from "@/admin/ResourceManager";

export default function DocumentsPage() {
  return (
    <ResourceManager
      resource="documents" title="Documents" noun="document" searchable
      intro="Reports, circulars and forms that visitors can download from the Archives page (PDF, DOCX, XLSX or PPTX, up to 20 MB)."
      columns={[
        { key: "title_en", label: "Title" },
        { key: "file", label: "File", render: (r) => (r.file_detail as Asset | null)?.original_name ?? "" },
        { key: "is_published", label: "Published", render: (r) => (r.is_published ? "Yes" : "No") },
        { key: "published_at", label: "Date", render: (r) => when(r.published_at as string, false) },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 200 },
        { name: "description", label: "Description", type: "textarea", bilingual: true },
        { name: "file", label: "File", type: "media", kind: "document", required: true },
        { name: "published_at", label: "Date", type: "datetime", required: true, initial: () => new Date().toISOString() },
        { name: "is_published", label: "Show on the website", type: "bool", initial: true },
      ]}
    />
  );
}
