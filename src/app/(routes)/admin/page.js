"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/libs/api";
import { Card, PageHeader, Badge, Spinner, Btn, fmtDate, notifyError } from "@/admin/ui";
import { useAdmin } from "@/admin/AdminShell";

const STATS = [
  { key: "posts", label: "Posts", href: "/admin/content/posts" },
  { key: "services", label: "Service posts", href: "/admin/content/services" },
  { key: "pages", label: "Pages", href: "/admin/content/pages" },
  { key: "drafts", label: "Drafts", href: "/admin/content/posts?status=draft" },
  { key: "media", label: "Media files", href: "/admin/media" },
  { key: "unread", label: "New messages", href: "/admin/messages", accent: true },
];

const typeHref = (t) => `/admin/content/${t}`;

export default function Dashboard() {
  const { user } = useAdmin();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/api/dashboard").then((r) => setData(r.data)).catch(notifyError);
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={`Welcome back${user?.name ? `, ${user.name}` : ""}`}
        subtitle="Manage everything on your website from here."
        actions={
          <>
            <Link href="/admin/content/posts/new"><Btn variant="gold">+ New post</Btn></Link>
            <Link href="/admin/content/pages/new"><Btn variant="ghost">+ New page</Btn></Link>
          </>
        }
      />
      {!data ? <Spinner /> : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {STATS.map((s) => (
              <Link key={s.key} href={s.href} className={`rounded-m border bg-white p-4 no-underline shadow-s transition hover:-translate-y-0.5 hover:shadow-m ${s.accent && data.counts[s.key] > 0 ? "border-gold" : "border-border"}`}>
                <div className="text-[28px] font-bold text-navy">{data.counts[s.key]}</div>
                <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{s.label}</div>
              </Link>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Recently edited">
              {data.recentContent.length === 0 ? <p className="text-sm text-ink-soft">Nothing yet.</p> : (
                <ul className="divide-y divide-border">
                  {data.recentContent.map((c) => (
                    <li key={c._id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <Link href={`${typeHref(c.type)}/${c._id}`} className="block truncate text-sm font-semibold text-navy no-underline hover:text-gold-dark">{c.name || "(no title)"}</Link>
                        <span className="text-xs text-ink-soft">{c.type} · {fmtDate(c.updatedAt)}</span>
                      </div>
                      <Badge tone={c.status === "draft" ? "yellow" : "green"}>{c.status || "published"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Latest enquiries" actions={<Link href="/admin/messages" className="text-xs font-bold text-gold-dark">View all</Link>}>
              {data.messages.length === 0 ? <p className="text-sm text-ink-soft">No messages yet.</p> : (
                <ul className="divide-y divide-border">
                  {data.messages.map((m) => (
                    <li key={m._id} className="py-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-navy">{m.name}</span>
                        <span className="text-xs text-ink-soft">{fmtDate(m.createdAt)}</span>
                      </div>
                      <p className="truncate text-xs text-ink-soft">{m.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Card title="Quick links">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Edit homepage", "/admin/homepage"],
                ["Edit menus", "/admin/menus"],
                ["Upload media", "/admin/media"],
                ["SEO settings", "/admin/seo"],
                ["Service tiles", "/admin/service-tiles"],
                ["Gallery", "/admin/gallery"],
                ["Site settings", "/admin/settings"],
                ["Users", "/admin/users"],
              ].map(([label, href]) => (
                <Link key={href} href={href} className="rounded-s border border-border bg-cream px-4 py-3 text-sm font-semibold text-navy no-underline hover:border-gold">{label} →</Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
