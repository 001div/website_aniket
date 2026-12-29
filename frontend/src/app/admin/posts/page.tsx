"use client";

import { useEffect, useState } from "react";
import { api, when, type Row } from "@/admin/client";
import type { Option } from "@/admin/fields";
import { ResourceManager } from "@/admin/ResourceManager";

const STATUS: Option[] = [{ value: "draft", label: "Draft (hidden from visitors)" }, { value: "published", label: "Published" }];

export default function PostsPage() {
  const [categories, setCategories] = useState<Option[]>([]);
  useEffect(() => {
    api.get<Row[]>("admin/categories").then((rows) => setCategories(rows.map((c) => ({ value: c.id, label: String(c.name_en) })))).catch(() => {});
  }, []);

  return (
    <ResourceManager
      resource="posts" title="Posts" noun="post" searchable
      intro="News, daily updates and activity reports. Published posts appear on the site within a minute."
      filters={[{ name: "status", label: "Status", options: [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }] }, { name: "category", label: "Category", options: categories }]}
      columns={[
        { key: "title_en", label: "Title" },
        { key: "status", label: "Status", render: (r) => <span className={`a-tag a-tag-${r.status}`}>{r.status === "published" ? "Published" : "Draft"}</span> },
        { key: "category_name", label: "Category" },
        { key: "published_at", label: "Published", render: (r) => when(r.published_at as string) },
        { key: "author_name", label: "Author" },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 200 },
        { name: "summary", label: "Summary", type: "textarea", bilingual: true, maxLength: 400, help: "One or two sentences shown in lists and search results." },
        { name: "body", label: "Full text", type: "markdown", bilingual: true },
        { name: "cover", label: "Cover image", type: "media", kind: "image" },
        { name: "category", label: "Category", type: "select", options: categories },
        { name: "location", label: "Place", bilingual: true, maxLength: 120 },
        { name: "status", label: "Status", type: "select", options: STATUS, required: true, initial: "draft" },
        { name: "published_at", label: "Publication date", type: "datetime", help: "Leave empty to use the moment you publish. A future date schedules the post." },
        { name: "is_featured", label: "Feature this post", type: "bool" },
        { name: "slug", label: "Web address", help: "Leave empty to create it from the English title.", maxLength: 80 },
      ]}
    />
  );
}
