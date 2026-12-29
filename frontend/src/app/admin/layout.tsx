import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "./admin.css";

import type { Metadata } from "next";
import { headers } from "next/headers";
import { AdminApp } from "@/admin/Shell";

export const metadata: Metadata = { title: "Website admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await headers(); // per-request rendering so the CSP nonce is applied
  return (
    <html lang="en">
      <body>
        <AdminApp>{children}</AdminApp>
      </body>
    </html>
  );
}
