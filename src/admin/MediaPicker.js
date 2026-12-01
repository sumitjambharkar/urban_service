"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/libs/api";
import { Btn, Input, Spinner, Empty, notify, notifyError, Pagination } from "./ui";

// Uploads files to the media library. Returns the saved Media docs.
export async function uploadFiles(files, alt = "") {
  const fd = new FormData();
  [...files].forEach((f) => fd.append("file", f));
  if (alt) fd.append("alt", alt);
  const res = await api.post("/api/media", fd, { headers: { "Content-Type": "multipart/form-data" } });
  (res.data.errors || []).forEach((e) => notifyError(e));
  return res.data.data;
}

/** Modal that lets the user pick an existing image or upload a new one. */
export function MediaPickerModal({ open, onClose, onSelect }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/api/media", { params: { q, page, limit: 24 } });
      setItems(r.data.items);
      setPages(r.data.pages);
    } catch (e) {
      notifyError(e);
    } finally {
      setLoading(false);
    }
  }, [q, page]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const onFiles = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const saved = await uploadFiles(files);
      notify(`${saved.length} file(s) uploaded`);
      if (saved.length === 1) { onSelect(saved[0]); onClose(); return; }
      setPage(1);
      load();
    } catch (e) {
      notifyError(e);
    } finally {
      setUploading(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-m bg-white shadow-l" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-border p-4">
          <h3 className="text-lg font-bold text-navy">Media library</h3>
          <button className="text-2xl leading-none text-ink-soft" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <Input className="max-w-xs" placeholder="Search media…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
          <Btn variant="gold" loading={uploading} onClick={() => fileRef.current.click()}>Upload new</Btn>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? <Spinner /> : items.length === 0 ? <Empty>No media yet. Upload your first image.</Empty> : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-3">
              {items.map((m) => (
                <button key={m._id} type="button" onClick={() => { onSelect(m); onClose(); }}
                  className="group aspect-square overflow-hidden rounded-s border border-border bg-cream hover:ring-2 hover:ring-gold">
                  <img src={m.url} alt={m.alt || m.title} className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
          <Pagination page={page} pages={pages} onChange={setPage} />
        </div>
      </div>
    </div>
  );
}

/** Form field: preview + choose/remove button for an image URL. */
export function ImageField({ value, onChange, onPick, label = "Image", height = "h-36" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      {label && <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>}
      {value ? (
        <div className={`relative mb-2 overflow-hidden rounded-s border border-border bg-cream ${height}`}>
          <img src={value} alt="" className="h-full w-full object-contain" />
        </div>
      ) : (
        <div className={`mb-2 flex items-center justify-center rounded-s border border-dashed border-border bg-cream text-xs text-ink-soft ${height}`}>
          No image selected
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Btn variant="ghost" small onClick={() => setOpen(true)}>{value ? "Change" : "Choose image"}</Btn>
        {value && <Btn variant="ghost" small onClick={() => onChange("")}>Remove</Btn>}
      </div>
      <Input className="mt-2 text-xs" placeholder="…or paste an image URL" value={value || ""} onChange={(e) => onChange(e.target.value)} />
      <MediaPickerModal open={open} onClose={() => setOpen(false)} onSelect={(m) => { onChange(m.url); onPick?.(m); }} />
    </div>
  );
}
