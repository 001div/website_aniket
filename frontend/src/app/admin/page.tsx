"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, when, type Row } from "@/admin/client";
import { useAuth } from "@/admin/Shell";

type Dashboard = {
  posts?: { published: number; drafts: number };
  media?: Record<string, number>;
  albums?: number;
  enquiries?: { new: number; in_progress: number };
  recent_posts?: Row[];
  recent_enquiries?: Row[];
};

export default function DashboardPage() {
  const { user, can } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => { api.get<Dashboard>("admin/dashboard").then(setData).catch(() => setData({})); }, []);

  return (
    <>
      <div className="a-head">
        <div><h1>Dashboard</h1><p>Signed in as {user.full_name}.</p></div>
        {can("posts", "w") && <Link href="/admin/posts" className="a-btn a-btn-primary">Write a post</Link>}
      </div>
      {!data ? <p className="a-note">Loading</p> : (
        <>
          <dl className="a-stats">
            {data.enquiries && <div className={data.enquiries.new ? "a-stat-alert" : ""}><dt>New enquiries</dt><dd>{data.enquiries.new}</dd><Link href="/admin/enquiries">Open enquiries</Link></div>}
            {data.enquiries && <div><dt>Enquiries in progress</dt><dd>{data.enquiries.in_progress}</dd></div>}
            {data.posts && <div><dt>Published posts</dt><dd>{data.posts.published}</dd></div>}
            {data.posts && <div><dt>Drafts</dt><dd>{data.posts.drafts}</dd></div>}
            {data.media && <div><dt>Images</dt><dd>{data.media.image ?? 0}</dd></div>}
            {data.albums !== undefined && <div><dt>Photo albums</dt><dd>{data.albums}</dd></div>}
          </dl>
          <div className="a-columns">
            {data.recent_enquiries && (
              <section className="a-panel">
                <h2>Latest enquiries</h2>
                {data.recent_enquiries.length === 0 ? <p className="a-note">No enquiries yet. Messages from the contact form appear here.</p> : (
                  <ul className="a-feed">
                    {data.recent_enquiries.map((e) => (
                      <li key={e.id}><Link href="/admin/enquiries">{String(e.subject)}</Link><span>{String(e.name)}, {when(e.created_at as string)}</span></li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {data.recent_posts && (
              <section className="a-panel">
                <h2>Recently edited posts</h2>
                {data.recent_posts.length === 0 ? <p className="a-note">No posts yet. Write the first one from Posts.</p> : (
                  <ul className="a-feed">
                    {data.recent_posts.map((p) => (
                      <li key={p.id}><Link href="/admin/posts">{String(p.title_en)}</Link><span>{p.status === "published" ? "Published" : "Draft"}, edited {when(p.updated_at as string)}</span></li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}
