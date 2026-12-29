"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, refreshSession, type AdminUser } from "./client";

type Auth = { user: AdminUser; setUser: (u: AdminUser | null) => void; can: (resource: string, need?: "r" | "w" | "d") => boolean };
const AuthContext = createContext<Auth | null>(null);
const SetUserContext = createContext<(u: AdminUser | null) => void>(() => {});

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside the admin shell");
  return ctx;
};
export const useSetUser = () => useContext(SetUserContext);

const ROLE_NAMES: Record<string, string> = { super_admin: "Super Admin", content_manager: "Content Manager", editor: "Editor", enquiry_manager: "Enquiry Manager" };

// [path, label, permission resource]
const NAV: { title: string; items: [string, string, string | null][] }[] = [
  { title: "", items: [["/admin", "Dashboard", null]] },
  { title: "Publishing", items: [["/admin/posts", "Posts", "posts"], ["/admin/announcements", "Announcements", "announcements"], ["/admin/categories", "Categories", "categories"]] },
  { title: "Media", items: [["/admin/media", "Media library", "media"], ["/admin/albums", "Photo albums", "albums"], ["/admin/videos", "Videos", "videos"], ["/admin/documents", "Documents", "documents"]] },
  { title: "Pages", items: [["/admin/banners", "Homepage banners", "banners"], ["/admin/profile", "Profile", "profile"], ["/admin/achievements", "Achievements", "achievements"]] },
  { title: "Visitors", items: [["/admin/enquiries", "Enquiries", "enquiries"]] },
  { title: "Administration", items: [["/admin/settings", "Website settings", "settings"], ["/admin/users", "Administrators", "users"], ["/admin/audit", "Activity log", "audit"]] },
];

export function AdminApp({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const onLogin = pathname === "/admin/login";

  useEffect(() => {
    refreshSession().then((u) => {
      setUser(u);
      setReady(true);
    });
    const signedOut = () => setUser(null);
    window.addEventListener("admin:signed-out", signedOut);
    return () => window.removeEventListener("admin:signed-out", signedOut);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user && !onLogin) router.replace("/admin/login");
    if (user && onLogin) router.replace("/admin");
    if (user?.must_change_password && pathname !== "/admin/account") router.replace("/admin/account");
  }, [ready, user, onLogin, pathname, router]);

  useEffect(() => setMenu(false), [pathname]);

  const can = useCallback((resource: string, need: "r" | "w" | "d" = "r") => !!user?.permissions[resource]?.includes(need), [user]);

  if (!ready) return <p className="a-loading">Loading</p>;
  if (onLogin) return <SetUserContext.Provider value={setUser}>{!user && children}</SetUserContext.Provider>;
  if (!user) return <p className="a-loading">Redirecting to sign in</p>;

  async function signOut() {
    await authApi.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, can }}>
      <div className="a-shell">
        <aside className={menu ? "a-side a-side-open" : "a-side"}>
          <p className="a-side-title">Website admin</p>
          <nav aria-label="Admin sections">
            {NAV.map((group) => {
              const items = group.items.filter(([, , res]) => res === null || can(res));
              if (items.length === 0) return null;
              return (
                <div key={group.title}>
                  {group.title && <h2>{group.title}</h2>}
                  <ul>
                    {items.map(([href, label]) => {
                      const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
                      return <li key={href}><Link href={href} aria-current={active ? "page" : undefined}>{label}</Link></li>;
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </aside>
        <div className="a-main">
          <header className="a-top">
            <button type="button" className="a-btn a-menu" onClick={() => setMenu(!menu)} aria-expanded={menu}>Menu</button>
            <a href="/" target="_blank" rel="noopener">View website</a>
            <span className="a-top-user">
              <Link href="/admin/account">{user.full_name}</Link>
              <small>{ROLE_NAMES[user.role] ?? user.role}</small>
            </span>
            <button type="button" className="a-btn" onClick={signOut}>Sign out</button>
          </header>
          <main className="a-content">{children}</main>
        </div>
      </div>
    </AuthContext.Provider>
  );
}

export function Forbidden() {
  return <p className="a-note">Your role does not include this section. Ask a Super Admin if you need access.</p>;
}
