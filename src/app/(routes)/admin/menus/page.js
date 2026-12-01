"use client";
import { useEffect, useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Field, Input, Toggle, Btn, Spinner, SaveBar, useSettings, Tabs } from "@/admin/ui";

// Link row: label + URL (+ quick-pick of site pages)
function LinkRow({ link, onChange, onRemove, onMove, first, last, suggestions, showNewTab }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-s border border-border bg-cream p-2">
      <Input className="!w-40 flex-1" placeholder="Label" value={link.label} onChange={(e) => onChange({ ...link, label: e.target.value })} />
      <Input className="!w-48 flex-1" placeholder="/url or https://…" value={link.href} list="site-links" onChange={(e) => onChange({ ...link, href: e.target.value })} />
      {showNewTab && (
        <label className="flex items-center gap-1 text-xs text-ink-soft"><input type="checkbox" checked={!!link.newTab} onChange={(e) => onChange({ ...link, newTab: e.target.checked })} /> New tab</label>
      )}
      <Btn variant="ghost" small disabled={first} onClick={() => onMove(-1)}>↑</Btn>
      <Btn variant="ghost" small disabled={last} onClick={() => onMove(1)}>↓</Btn>
      <Btn variant="ghost" small onClick={onRemove}>✕</Btn>
    </div>
  );
}

const move = (arr, i, d) => {
  const next = [...arr];
  const j = i + d;
  if (j < 0 || j >= next.length) return arr;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

export default function MenusPage() {
  const { data, set, save, saving, dirty, loading } = useSettings("menus");
  const [tab, setTab] = useState("header");
  const [links, setLinks] = useState([]);

  // Suggest existing pages/posts in the URL field
  useEffect(() => {
    const base = [["Home", "/"], ["About", "/about"], ["Blog", "/blog"], ["Services", "/services"], ["Service posts", "/service"], ["Gallery", "/gallery"], ["Contact", "/contact"]];
    Promise.all(["pages", "posts"].map((t) => api.get(`/api/cms/${t}`, { params: { status: "published", limit: 100 } }).then((r) => r.data.items.map((i) => [i.name, t === "pages" ? `/${i.slug}` : `/blog/${i.slug}`])).catch(() => [])))
      .then(([pages, posts]) => setLinks([...base, ...pages, ...posts]));
  }, []);

  if (loading) return <Spinner />;
  const header = data.header;
  const footer = data.footer;

  const setCol = (i, col) => set("footer", footer.map((c, j) => (j === i ? col : c)));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Menus & Footer" subtitle="Control the navigation bar and footer link columns." />
      <datalist id="site-links">{links.map(([l, h]) => <option key={h} value={h}>{l}</option>)}</datalist>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: "header", label: "Main menu" }, { key: "footer", label: "Footer" }]} />

      {tab === "header" && (
        <Card title="Main navigation" hint="Shown in the top bar and mobile menu, in this order.">
          {header.map((l, i) => (
            <LinkRow key={i} link={l} showNewTab first={i === 0} last={i === header.length - 1}
              onChange={(v) => set("header", header.map((x, j) => (j === i ? v : x)))}
              onRemove={() => set("header", header.filter((_, j) => j !== i))}
              onMove={(d) => set("header", move(header, i, d))} />
          ))}
          <Btn variant="ghost" small onClick={() => set("header", [...header, { label: "", href: "/" }])}>+ Add menu item</Btn>
        </Card>
      )}

      {tab === "footer" && (
        <>
          {footer.map((col, ci) => (
            <Card key={ci} title={`Column ${ci + 1}`} actions={
              <div className="flex gap-1">
                <Btn variant="ghost" small disabled={ci === 0} onClick={() => set("footer", move(footer, ci, -1))}>←</Btn>
                <Btn variant="ghost" small disabled={ci === footer.length - 1} onClick={() => set("footer", move(footer, ci, 1))}>→</Btn>
                <Btn variant="danger" small onClick={() => set("footer", footer.filter((_, j) => j !== ci))}>Remove</Btn>
              </div>
            }>
              <Field label="Column title"><Input value={col.title} onChange={(e) => setCol(ci, { ...col, title: e.target.value })} /></Field>
              {(col.links || []).map((l, li) => (
                <LinkRow key={li} link={l} first={li === 0} last={li === col.links.length - 1}
                  onChange={(v) => setCol(ci, { ...col, links: col.links.map((x, j) => (j === li ? v : x)) })}
                  onRemove={() => setCol(ci, { ...col, links: col.links.filter((_, j) => j !== li) })}
                  onMove={(d) => setCol(ci, { ...col, links: move(col.links, li, d) })} />
              ))}
              <Btn variant="ghost" small onClick={() => setCol(ci, { ...col, links: [...(col.links || []), { label: "", href: "/" }] })}>+ Add link</Btn>
            </Card>
          ))}
          <Btn variant="ghost" className="mb-5" onClick={() => set("footer", [...footer, { title: "New column", links: [] }])}>+ Add column</Btn>
          <Card title="Social links">
            <Toggle checked={data.showSocialInFooter} onChange={(v) => set("showSocialInFooter", v)} label="Show social links column in footer" hint="Social URLs are set in Site Settings → Social." />
          </Card>
        </>
      )}
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </div>
  );
}
