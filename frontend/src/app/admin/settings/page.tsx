"use client";

import { SingletonForm } from "@/admin/ResourceManager";

export default function SettingsPage() {
  return (
    <SingletonForm
      resource="settings" title="Website settings" intro="Name, contact details and links used across the whole site."
      fields={[
        { name: "site_name", label: "Website name", bilingual: true, required: true, maxLength: 120 },
        { name: "tagline", label: "Tagline", bilingual: true, maxLength: 200 },
        { name: "meta_description", label: "Search engine description", type: "textarea", bilingual: true, maxLength: 300, help: "Shown under the site name in Google results. About 150 characters." },
        { name: "logo", label: "Logo", type: "media", kind: "image" },
        { name: "phone", label: "Phone", maxLength: 30 },
        { name: "whatsapp", label: "WhatsApp number", help: "With country code, digits only. Example: 919800000000", maxLength: 20 },
        { name: "email", label: "Public email address", type: "email" },
        { name: "address", label: "Office address", type: "textarea", bilingual: true },
        { name: "office_hours", label: "Office hours", bilingual: true, maxLength: 200 },
        { name: "notification_emails", label: "Send new enquiry alerts to", help: "One or more email addresses, separated by commas.", maxLength: 500 },
        { name: "facebook_url", label: "Facebook page" },
        { name: "x_url", label: "X profile" },
        { name: "instagram_url", label: "Instagram profile" },
        { name: "youtube_url", label: "YouTube channel" },
      ]}
    />
  );
}
