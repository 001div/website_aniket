"use client";

import { SingletonForm } from "@/admin/ResourceManager";

export default function ProfilePage() {
  return (
    <SingletonForm
      resource="profile" title="Profile" intro="Shown on the homepage and the About page."
      fields={[
        { name: "name", label: "Name", bilingual: true, required: true, maxLength: 120 },
        { name: "designation", label: "Designation", bilingual: true, maxLength: 200 },
        { name: "portrait", label: "Portrait", type: "media", kind: "image", help: "An upright photograph (4:5) works best." },
        { name: "intro", label: "Short introduction", type: "textarea", bilingual: true, help: "Two or three sentences for the homepage." },
        { name: "mission", label: "Mission", type: "textarea", bilingual: true },
        { name: "vision", label: "Vision", type: "textarea", bilingual: true },
        { name: "biography", label: "Background", type: "markdown", bilingual: true },
        { name: "highlights", label: "Key figures", type: "highlights", help: "Up to six numbers shown on the homepage, for example “140 health camps held”." },
      ]}
    />
  );
}
