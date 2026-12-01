"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Btn, Input, Field, Spinner, Empty, Pagination, fmtDate, notify, notifyError, confirmBox } from "@/admin/ui";
import { uploadFiles } from "@/admin/MediaPicker";

const size = (b = 0) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

export default function MediaPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [active, setActive] = useState(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/api/media", { params: { q, page, limit: 36 } });
      setItems(r.data.items); setPages(r.data.pages); setTotal(r.data.total);
    } catch (e) { notifyError(e); } finally { setLoading(false); }
  }, [q, page]);

  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const upload = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const saved = await uploadFiles(files);
      notify(`${saved.length} file(s) uploaded`);
      setPage(1); load();
    } catch (e) { notifyError(e); } finally { setUploading(false); }
  };

  const saveActive = async () => {
    try {
      const r = await api.put(`/api/media/${active._id}`, { title: active.title, alt: active.alt });
      setItems((list) => list.map((m) => (m._id === r.data.data._id ? r.data.data : m)));
      notify("Saved");
    } catch (e) { notifyError(e); }
  };

  const remove = async () => {
    if (!(await confirmBox("Delete this file?", "It will be removed from the library and Cloudinary. Pages that use it will show a broken image."))) return;
    try { await api.delete(`/api/media/${active._id}`); setActive(null); notify("Deleted"); load(); } catch (e) { notifyError(e); }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Media Library" subtitle={`${total} file(s)`}
        actions={
          <>
            <Input className="!w-56" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
            <Btn variant="gold" loading={uploading} onClick={() => fileRef.current.click()}>Upload files</Btn>
          </>
        } />
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
        className={`mb-5 rounded-m border-2 border-dashed p-5 text-center text-sm ${drag ? "border-gold bg-gold/10" : "border-border bg-white"} text-ink-soft`}>
        Drag & drop images here to upload (max 10 MB each)
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div>
          {loading ? <Spinner /> : items.length === 0 ? <Empty>No media found.</Empty> : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3">
              {items.map((m) => (
                <button key={m._id} onClick={() => setActive(m)}
                  className={`aspect-square overflow-hidden rounded-s border bg-white ${active?._id === m._id ? "border-gold ring-2 ring-gold" : "border-border"}`}>
                  <img src={m.url} alt={m.alt || m.title} loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <Pagination page={page} pages={pages} onChange={setPage} />
        </div>
        <div>
          {active ? (
            <Card title="Details">
              <img src={active.url} alt="" className="mb-3 max-h-48 w-full rounded-s bg-cream object-contain" />
              <p className="mb-3 break-all text-xs text-ink-soft">
                {active.filename}<br />{active.width}×{active.height} · {size(active.bytes)}<br />{fmtDate(active.createdAt)}
              </p>
              <Field label="Title"><Input value={active.title || ""} onChange={(e) => setActive({ ...active, title: e.target.value })} /></Field>
              <Field label="Alt text"><Input value={active.alt || ""} onChange={(e) => setActive({ ...active, alt: e.target.value })} /></Field>
              <Field label="File URL"><Input readOnly value={active.url} onFocus={(e) => e.target.select()} className="text-xs" /></Field>
              <div className="flex flex-wrap gap-2">
                <Btn variant="gold" small onClick={saveActive}>Save</Btn>
                <Btn variant="ghost" small onClick={() => { navigator.clipboard?.writeText(active.url); notify("URL copied"); }}>Copy URL</Btn>
                <Btn variant="danger" small onClick={remove}>Delete</Btn>
              </div>
            </Card>
          ) : <p className="text-sm text-ink-soft">Select a file to see its details.</p>}
        </div>
      </div>
    </div>
  );
}
