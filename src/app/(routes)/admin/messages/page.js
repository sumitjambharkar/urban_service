"use client";
import { useCallback, useEffect, useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Btn, Input, Badge, Spinner, Empty, Pagination, Textarea, fmtDate, notify, notifyError, confirmBox } from "@/admin/ui";
import { useAdmin } from "@/admin/AdminShell";

const TABS = [["inbox", "Inbox"], ["new", "Unread"], ["read", "Read"], ["archived", "Archived"]];

const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function MessagesPage() {
  const { refreshUnread } = useAdmin();
  const [status, setStatus] = useState("inbox");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [selected, setSelected] = useState([]);

  const load = useCallback(async () => {
    try {
      const r = await api.get("/api/messages", { params: { status, q, page } });
      setData(r.data); setSelected([]); refreshUnread();
    } catch (e) { notifyError(e); }
  }, [status, q, page, refreshUnread]);

  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const bulk = async (action, ids) => {
    if (action === "delete" && !(await confirmBox("Delete message(s)?", "This can't be undone."))) return;
    try { await api.patch("/api/messages", { action, ids }); setOpen(null); load(); } catch (e) { notifyError(e); }
  };

  const view = async (m) => {
    setOpen(m);
    if ((m.status || "new") === "new") {
      api.put(`/api/messages/${m._id}`, { status: "read" }).then(load).catch(() => {});
    }
  };

  const saveNote = async () => {
    try { await api.put(`/api/messages/${open._id}`, { note: open.note || "" }); notify("Note saved"); } catch (e) { notifyError(e); }
  };

  const exportCsv = () => {
    const rows = [["Date", "Name", "Phone", "Email", "Message", "Status"], ...(data?.items || []).map((m) => [fmtDate(m.createdAt), m.name, m.number, m.email, m.message, m.status || "new"])];
    const blob = new Blob([rows.map((r) => r.map(csvEscape).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "enquiries.csv"; a.click();
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Messages" subtitle="Enquiries submitted through the website contact form."
        actions={<><Input className="!w-56" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /><Btn variant="ghost" onClick={exportCsv}>Export CSV</Btn></>} />
      <div className="mb-3 flex gap-4 text-sm">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => { setStatus(k); setPage(1); }} className={`font-semibold ${status === k ? "text-navy underline decoration-gold decoration-2 underline-offset-4" : "text-ink-soft"}`}>
            {l}{k === "new" && data ? ` (${data.unread})` : ""}
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card className="!p-0 overflow-hidden">
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2 border-b border-border bg-cream p-3">
              <Btn small variant="ghost" onClick={() => bulk("read", selected)}>Mark read</Btn>
              <Btn small variant="ghost" onClick={() => bulk("new", selected)}>Mark unread</Btn>
              <Btn small variant="ghost" onClick={() => bulk("archive", selected)}>Archive</Btn>
              <Btn small variant="danger" onClick={() => bulk("delete", selected)}>Delete</Btn>
            </div>
          )}
          {!data ? <Spinner /> : data.items.length === 0 ? <Empty>No messages.</Empty> : (
            <ul className="divide-y divide-border">
              {data.items.map((m) => {
                const isNew = (m.status || "new") === "new";
                return (
                  <li key={m._id} className={`flex items-start gap-3 p-4 hover:bg-cream/60 ${open?._id === m._id ? "bg-cream" : ""}`}>
                    <input type="checkbox" className="mt-1.5" checked={selected.includes(m._id)} onChange={(e) => setSelected(e.target.checked ? [...selected, m._id] : selected.filter((x) => x !== m._id))} />
                    <button className="min-w-0 flex-1 text-left" onClick={() => view(m)}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${isNew ? "font-bold text-navy" : "text-ink"}`}>{m.name}</span>
                        <span className="shrink-0 text-xs text-ink-soft">{fmtDate(m.createdAt)}</span>
                      </div>
                      <p className="truncate text-xs text-ink-soft">{m.message}</p>
                    </button>
                    {isNew && <Badge tone="yellow">new</Badge>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <div>
          {open ? (
            <Card title={open.name} actions={<Badge tone="blue">{open.status || "new"}</Badge>}>
              <p className="mb-1 text-xs text-ink-soft">{fmtDate(open.createdAt)}</p>
              <p className="mb-1 text-sm"><a className="text-gold-dark" href={`tel:${open.number}`}>{open.number}</a></p>
              <p className="mb-3 text-sm"><a className="text-gold-dark" href={`mailto:${open.email}`}>{open.email}</a></p>
              <p className="mb-4 whitespace-pre-wrap rounded-s bg-cream p-3 text-sm">{open.message}</p>
              <Textarea placeholder="Internal note…" value={open.note || ""} onChange={(e) => setOpen({ ...open, note: e.target.value })} />
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn small variant="gold" onClick={saveNote}>Save note</Btn>
                <a href={`https://wa.me/${String(open.number).replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><Btn small variant="ghost">WhatsApp</Btn></a>
                <Btn small variant="ghost" onClick={() => bulk("archive", [open._id])}>Archive</Btn>
                <Btn small variant="danger" onClick={() => bulk("delete", [open._id])}>Delete</Btn>
              </div>
            </Card>
          ) : <p className="text-sm text-ink-soft">Select a message to read it.</p>}
        </div>
      </div>
      {data && <Pagination page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
