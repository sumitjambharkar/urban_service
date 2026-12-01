"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader, Input, Select, Btn, Empty, Spinner, notify, notifyError } from "./ui";

/* ------------------------------------------------------------------ *
 * Editor screen (replaces pop-up dialogs): a full page with a back link,
 * a main column and a WordPress-style sidebar.
 * ------------------------------------------------------------------ */
export function EditorLayout({ title, backLabel = "Back to list", onBack, main, side }) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="mx-auto max-w-6xl">
      <button type="button" onClick={onBack} className="mb-3 text-sm font-semibold text-gold-dark hover:text-navy">← {backLabel}</button>
      <PageHeader title={title} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>{main}</div>
        <aside className="lg:sticky lg:top-6">{side}</aside>
      </div>
    </div>
  );
}

// Sidebar box with a title (like WordPress metaboxes)
export const SideBox = ({ title, children }) => (
  <section className="mb-4 overflow-hidden rounded-m border border-border bg-white shadow-s">
    <h3 className="border-b border-border bg-cream px-4 py-2.5 text-[13px] font-bold text-navy">{title}</h3>
    <div className="p-4">{children}</div>
  </section>
);

// "Publish" metabox: status, meta lines, primary save + cancel
export function PublishBox({ status, onStatus, statusOptions, meta = [], onSave, saving, saveLabel = "Save", onCancel, canSave = true }) {
  return (
    <SideBox title="Publish">
      {statusOptions && (
        <label className="mb-3 block text-[13px] font-semibold text-ink">
          Status
          <select value={status} onChange={(e) => onStatus(e.target.value)} className="mt-1 w-full rounded-s border border-border bg-white px-3 py-2 text-sm font-normal">
            {statusOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      )}
      {meta.map(([k, v]) => (
        <p key={k} className="mb-1 text-xs text-ink-soft"><span className="font-semibold">{k}:</span> {v}</p>
      ))}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
        <button type="button" onClick={onCancel} className="text-sm text-ink-soft hover:text-navy">Cancel</button>
        <Btn variant="gold" loading={saving} disabled={!canSave} onClick={onSave}>{saveLabel}</Btn>
      </div>
    </SideBox>
  );
}

// Main-column section card
export const Panel = ({ title, hint, children }) => (
  <section className="mb-5 rounded-m border border-border bg-white shadow-s">
    {title && (
      <header className="border-b border-border px-5 py-3">
        <h2 className="text-[15px] font-bold text-navy">{title}</h2>
        {hint && <p className="text-xs text-ink-soft">{hint}</p>}
      </header>
    )}
    <div className="p-5">{children}</div>
  </section>
);

const PER_PAGE = [10, 20, 50];
const cmp = (a, b) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "string" || typeof b === "string") return String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
  return a - b;
};

const rowLink = "text-gold-dark no-underline hover:text-navy hover:underline";

/**
 * WordPress-style list table: views (status tabs), bulk actions, search,
 * sortable columns, row actions, reorder arrows, inline confirmation and pagination.
 *
 * columns: [{ key, label, sort?: (row)=>value, render: (row)=>node, className?, hideOnMobile? }]
 * rowActions: (row) => [{ label, onClick?, href?, external?, danger?, confirm?: {title,text,button} }]
 * bulkActions: [{ key, label, run: async (ids)=>void, confirm?: {title,text,button} }]
 */
export default function DataTable({
  title,
  subtitle,
  noun = "item",
  items,
  loading,
  columns,
  searchText,
  statusOf,
  statuses = [],
  bulkActions = [],
  rowActions = () => [],
  onAdd,
  addLabel = "Add New",
  reorder, // { onSwap(a, b) }
  defaultSort = { key: "order", dir: "asc" },
  primaryKey = "title",
  headerExtra,
}) {
  const [q, setQ] = useState("");
  const [view, setView] = useState("all");
  const [sort, setSort] = useState(defaultSort);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState([]);
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(null); // inline confirmation: { title, text, button, run }

  // Drop selections that no longer exist (after delete/refresh)
  useEffect(() => {
    const ids = new Set(items.map((i) => i._id));
    setSelected((s) => s.filter((id) => ids.has(id)));
  }, [items]);

  const counts = useMemo(() => {
    const c = { all: items.length };
    statuses.forEach(([k]) => (c[k] = items.filter((i) => statusOf(i) === k).length));
    return c;
  }, [items, statuses, statusOf]);

  const sortCol = columns.find((c) => c.key === sort.key);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = items.filter((r) => (view === "all" || statusOf(r) === view) && (!needle || searchText(r).toLowerCase().includes(needle)));
    const get = sortCol?.sort || ((r) => r[sort.key]);
    return [...rows].sort((a, b) => cmp(get(a), get(b)) * (sort.dir === "desc" ? -1 : 1));
  }, [items, q, view, sort, sortCol, statusOf, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * perPage, current * perPage);

  // Reordering is only meaningful on the full list sorted by position
  const canReorder = !!reorder && sort.key === "order" && sort.dir === "asc" && !q.trim() && view === "all";
  const sortedAll = canReorder ? filtered : [];

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
    setPage(1);
  };

  const allOnPage = rows.length > 0 && rows.every((r) => selected.includes(r._id));
  const togglePage = (checked) =>
    setSelected((s) => (checked ? Array.from(new Set([...s, ...rows.map((r) => r._id)])) : s.filter((id) => !rows.some((r) => r._id === id))));
  const toggleOne = (id, checked) => setSelected((s) => (checked ? [...s, id] : s.filter((x) => x !== id)));

  const execBulk = async (action, ids) => {
    setBusy(true);
    try {
      await action.run(ids);
      notify(`${action.label}: ${ids.length} ${noun}${ids.length > 1 ? "s" : ""} updated`);
      setSelected([]);
      setBulk("");
    } catch (e) {
      notifyError(e);
    } finally {
      setBusy(false);
    }
  };

  const applyBulk = () => {
    const action = bulkActions.find((a) => a.key === bulk);
    if (!action || !selected.length) return;
    const ids = [...selected];
    if (action.confirm) {
      setAsk({
        title: action.confirm.title.replace("{n}", ids.length),
        text: action.confirm.text,
        button: action.confirm.button || action.label,
        run: () => execBulk(action, ids),
      });
    } else {
      execBulk(action, ids);
    }
  };

  const runRowAction = (a, row) => {
    if (a.confirm) {
      setAsk({ title: a.confirm.title, text: a.confirm.text, button: a.confirm.button || a.label, run: () => a.onClick(row) });
    } else {
      a.onClick(row);
    }
  };

  const arrow = (key) => (sort.key === key ? (sort.dir === "asc" ? " ▲" : " ▼") : "");
  const mobile = (c) => (c.hideOnMobile ? "max-md:hidden" : "");

  const bulkBar = (bottom) => (
    <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${bottom ? "border-t" : "border-b"} border-border`}>
      <div className="flex items-center gap-2">
        <Select value={bulk} onChange={(e) => setBulk(e.target.value)} className="!w-44">
          <option value="">Bulk actions</option>
          {bulkActions.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
        </Select>
        <Btn variant="ghost" onClick={applyBulk} disabled={!bulk || !selected.length} loading={busy}>Apply</Btn>
        {selected.length > 0 && <span className="text-xs text-ink-soft">{selected.length} selected</span>}
      </div>
      <div className="flex items-center gap-2 text-xs text-ink-soft">
        <span>{filtered.length} {noun}{filtered.length === 1 ? "" : "s"}</span>
        {pages > 1 && (
          <span className="flex items-center gap-1">
            <Btn variant="ghost" small disabled={current <= 1} onClick={() => setPage(1)} aria-label="First page">«</Btn>
            <Btn variant="ghost" small disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page">‹</Btn>
            <span className="px-1">{current} of {pages}</span>
            <Btn variant="ghost" small disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page">›</Btn>
            <Btn variant="ghost" small disabled={current >= pages} onClick={() => setPage(pages)} aria-label="Last page">»</Btn>
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {headerExtra}
            {onAdd && <Btn variant="gold" onClick={onAdd}>+ {addLabel}</Btn>}
          </>
        }
      />

      {/* Inline confirmation (no pop-up) */}
      {ask && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-m border border-danger/40 bg-danger/5 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-danger">{ask.title}</p>
            {ask.text && <p className="text-xs text-ink-soft">{ask.text}</p>}
          </div>
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={() => setAsk(null)}>Cancel</Btn>
            <Btn variant="danger" onClick={async () => { const run = ask.run; setAsk(null); await run(); }}>{ask.button}</Btn>
          </div>
        </div>
      )}

      {/* Views */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-1 text-sm">
          {[["all", "All"], ...statuses].map(([key, name], i) => (
            <span key={key} className="flex items-center gap-1">
              {i > 0 && <span className="text-border">|</span>}
              <button
                type="button"
                onClick={() => { setView(key); setPage(1); }}
                className={`px-1 font-semibold ${view === key ? "text-navy underline decoration-gold decoration-2 underline-offset-4" : "text-ink-soft hover:text-navy"}`}
              >
                {name} <span className="font-normal">({counts[key] ?? 0})</span>
              </button>
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="!w-28" aria-label="Rows per page">
            {PER_PAGE.map((n) => <option key={n} value={n}>{n} / page</option>)}
          </Select>
          <Input className="!w-60" type="search" placeholder={`Search ${noun}s…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="overflow-hidden rounded-m border border-border bg-white shadow-s">
        {bulkBar(false)}
        <div className="overflow-x-auto">
          {loading ? (
            <Spinner />
          ) : rows.length === 0 ? (
            <Empty>{items.length === 0 ? `No ${noun}s yet. Click “${addLabel}” to create one.` : `No ${noun}s match your filters.`}</Empty>
          ) : (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-border bg-cream text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="w-10 px-4 py-2.5"><input type="checkbox" aria-label="Select all" checked={allOnPage} onChange={(e) => togglePage(e.target.checked)} /></th>
                  {columns.map((c) => (
                    <th key={c.key} className={`px-3 py-2.5 ${c.className || ""} ${mobile(c)}`}>
                      {c.sort || c.sortable ? (
                        <button type="button" onClick={() => toggleSort(c.key)} className={`font-bold uppercase tracking-wide hover:text-navy ${sort.key === c.key ? "text-navy" : ""}`}>
                          {c.label}{arrow(c.key)}
                        </button>
                      ) : c.label}
                    </th>
                  ))}
                  {reorder && (
                    <th className="px-3 py-2.5 text-right">
                      <button type="button" onClick={() => toggleSort("order")} className={`font-bold uppercase tracking-wide hover:text-navy ${sort.key === "order" ? "text-navy" : ""}`}>Order{arrow("order")}</button>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const idx = sortedAll.findIndex((r) => r._id === row._id);
                  const actions = rowActions(row);
                  return (
                    <tr key={row._id} className={`align-top hover:bg-cream/60 ${selected.includes(row._id) ? "bg-gold/10" : ""}`}>
                      <td className="px-4 py-3"><input type="checkbox" aria-label="Select row" checked={selected.includes(row._id)} onChange={(e) => toggleOne(row._id, e.target.checked)} /></td>
                      {columns.map((c) => (
                        <td key={c.key} className={`px-3 py-3 ${c.className || ""} ${mobile(c)}`}>
                          {c.render(row)}
                          {c.key === primaryKey && actions.length > 0 && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-ink-soft">
                              {actions.map((a, i) => (
                                <span key={a.label} className="flex items-center gap-1">
                                  {i > 0 && <span>|</span>}
                                  {a.href ? (
                                    a.external ? (
                                      <a href={a.href} target="_blank" rel="noreferrer" className={rowLink}>{a.label}</a>
                                    ) : (
                                      <Link href={a.href} className={rowLink}>{a.label}</Link>
                                    )
                                  ) : (
                                    <button type="button" onClick={() => runRowAction(a, row)} className={a.danger ? "text-danger hover:underline" : rowLink}>{a.label}</button>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      ))}
                      {reorder && (
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          <button type="button" title="Move up" aria-label="Move up" disabled={!canReorder || idx <= 0} onClick={() => reorder.onSwap(row, sortedAll[idx - 1])} className="h-7 w-7 rounded border border-border text-navy hover:border-gold disabled:cursor-not-allowed disabled:opacity-30">↑</button>{" "}
                          <button type="button" title="Move down" aria-label="Move down" disabled={!canReorder || idx === -1 || idx >= sortedAll.length - 1} onClick={() => reorder.onSwap(row, sortedAll[idx + 1])} className="h-7 w-7 rounded border border-border text-navy hover:border-gold disabled:cursor-not-allowed disabled:opacity-30">↓</button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-border bg-cream text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="w-10 px-4 py-2.5"><input type="checkbox" aria-label="Select all" checked={allOnPage} onChange={(e) => togglePage(e.target.checked)} /></th>
                  {columns.map((c) => <th key={c.key} className={`px-3 py-2.5 ${c.className || ""} ${mobile(c)}`}>{c.label}</th>)}
                  {reorder && <th className="px-3 py-2.5 text-right">Order</th>}
                </tr>
              </tfoot>
            </table>
          )}
        </div>
        {!loading && rows.length > 0 && bulkBar(true)}
      </div>
      {!canReorder && reorder && <p className="mt-2 text-xs text-ink-soft">Reordering is available when sorted by Order (ascending) with no search or filter applied.</p>}
    </div>
  );
}
