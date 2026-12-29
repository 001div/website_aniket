"use client";

import { ResourceManager } from "@/admin/ResourceManager";

export default function CategoriesPage() {
  return (
    <ResourceManager
      resource="categories" title="Categories" noun="category" intro="Categories group posts and appear as filters on the news page."
      columns={[{ key: "name_en", label: "Name" }, { key: "name_hi", label: "Hindi name" }, { key: "slug", label: "Web address" }]}
      fields={[{ name: "name", label: "Name", bilingual: true, required: true, maxLength: 80 }, { name: "slug", label: "Web address", help: "Leave empty to create it from the English name.", maxLength: 80 }]}
    />
  );
}
