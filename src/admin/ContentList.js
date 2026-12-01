"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/libs/api";
import { PageHeader, Card, Btn, Input, Select, Badge, Spinner, Empty, Pagination, fmtDate, notify, notifyError, confirmBox } from "./ui";

const STATUS_TABS = [
  ["all", "All"],
  ["published", "Published"],
  ["draft", "Drafts"],
  ["scheduled", "Scheduled"],
  ["trash", "Trash"],
];
const TONE = { published: "green", draft: "yellow", scheduled: "blue", trash: "red" };

export default function ContentList({ type, label, singular, base }) {
  const search = useSearchParams();
  const [status, setStatus] = useState(search.get("status") || "all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [bulk, setBulk] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get(`/api/cms/${type}`, { params: { status, q, page } });
      setData(r.data);
      setSelected([]);
    } catch (e) {
      notifyError(e);
    } finally {
      setLoading(false);
    }
  }, [type, status, q, page]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const act = async (action, ids) => {
    if (action === "delete" && !(await confirmBox("Delete permanently?", "This can't be undone."))) return;
    try {
      await api.patch(`/api/cms/${type}`, { action, ids });
      notify("Done");
      load();
    } catch (e) {
      notifyError(e);
    }
  };

  const applyBulk = () => {
    if (!bulk || !selected.length) return;
    act(bulk, selected);
    setBulk("");
  };

  const toggleAll = (checked) => setSelected(checked ? data.items.map((i) => i._id) : []);
  const counts = data?.counts || {};

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={label} actions={<Link href={`/admin/content/${type}/new`}><Btn variant="gold">+ Add new {singular.toLowerCase()}</Btn></Link>} />
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {STATUS_TABS.map(([key, name]) => (
          <button key={key} onClick={() => { setStatus(key); setPage(1); }}
            className={`font-semibold ${status === key ? "text-navy underline decoration-gold decoration-2 underline-offset-4" : "text-ink-soft hover:text-navy"}`}>
            {name} <span className="font-normal text-ink-soft">({counts[key] ?? 0})</span>
          </button>
        ))}
      </div>
      <Card className="!mb-0">
        <div className="-m-5 mb-0 flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div className="flex items-center gap-2">
            <Select value={bulk} onChange={(e) => setBulk(e.target.value)} className="!w-44">
              <option value="">Bulk actions</option>
              {status !== "trash" && <><option value="publish">Publish</option><option value="draft">Move to draft</option><option value="trash">Move to trash</option></>}
              {status === "trash" && <><option value="restore">Restore</option><option value="delete">Delete permanently</option></>}
            </Select>
            <Btn variant="ghost" onClick={applyBulk} disabled={!bulk || !selected.length}>Apply</Btn>
          </div>
          <Input className="!w-64" placeholder={`Search ${label.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <div className="-mx-5 -mb-5 mt-5 overflow-x-auto">
          {loading && !data ? <Spinner /> : !data?.items.length ? <Empty>No {label.toLowerCase()} found.</Empty> : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="w-10 px-4 py-2.5"><input type="checkbox" checked={selected.length === data.items.length} onChange={(e) => toggleAll(e.target.checked)} /></th>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Author</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Modified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((item) => {
                  const st = item.status || "published";
                  return (
                    <tr key={item._id} className="hover:bg-cream/60">
                      <td className="px-4 py-3"><input type="checkbox" checked={selected.includes(item._id)} onChange={(e) => setSelected(e.target.checked ? [...selected, item._id] : selected.filter((x) => x !== item._id))} /></td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          {item.image && <img src={item.image} alt="" className="h-10 w-10 shrink-0 rounded-s object-cover" />}
                          <div className="min-w-0">
                            <Link href={`/admin/content/${type}/${item._id}`} className="font-semibold text-navy no-underline hover:text-gold-dark">{item.name || "(no title)"}</Link>
                            <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-soft">
                              <span>/{item.slug}</span>
                              {st !== "trash" ? (
                                <>
                                  <Link href={`/admin/content/${type}/${item._id}`} className="text-gold-dark">Edit</Link>
                                  <a href={`${base}/${item.slug}`} target="_blank" rel="noreferrer" className="text-gold-dark">View</a>
                                  <button className="text-danger" onClick={() => act("trash", [item._id])}>Trash</button>
                                </>
                              ) : (
                                <>
                                  <button className="text-gold-dark" onClick={() => act("restore", [item._id])}>Restore</button>
                                  <button className="text-danger" onClick={() => act("delete", [item._id])}>Delete permanently</button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-ink-soft">{item.author || "—"}</td>
                      <td className="px-3 py-3"><Badge tone={TONE[st]}>{st}</Badge></td>
                      <td className="px-3 py-3 text-xs text-ink-soft">{fmtDate(item.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {data && <Pagination page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
