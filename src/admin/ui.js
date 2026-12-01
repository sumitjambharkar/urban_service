"use client";
import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import api from "@/libs/api";

/* ---------- helpers ---------- */
export const errMsg = (e) => e?.response?.data?.error || e?.response?.data?.message || e?.message || "Something went wrong";

const toast = Swal.mixin({ toast: true, position: "top-end", showConfirmButton: false, timer: 2600, timerProgressBar: true });
export const notify = (title, icon = "success") => toast.fire({ title, icon });
export const notifyError = (e) => toast.fire({ title: typeof e === "string" ? e : errMsg(e), icon: "error", timer: 4500 });

export const confirmBox = async (title, text, confirmText = "Yes, delete") => {
  const r = await Swal.fire({ title, text, icon: "warning", showCancelButton: true, confirmButtonText: confirmText, confirmButtonColor: "#d64545" });
  return r.isConfirmed;
};

export const setIn = (obj, path, value) => {
  const keys = path.split(".");
  const clone = Array.isArray(obj) ? [...obj] : { ...obj };
  let cur = clone;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      cur[k] = Array.isArray(cur[k]) ? [...cur[k]] : { ...(cur[k] || {}) };
      cur = cur[k];
    }
  });
  return clone;
};
export const getIn = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

/* ---------- layout primitives ---------- */
export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 className="text-[26px] font-bold text-navy">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2">{actions}</div>
  </div>
);

export const Card = ({ title, hint, actions, children, className = "" }) => (
  <section className={`mb-5 rounded-m border border-border bg-white shadow-s ${className}`}>
    {(title || actions) && (
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div>
          <h2 className="text-[15px] font-bold text-navy">{title}</h2>
          {hint && <p className="text-xs text-ink-soft">{hint}</p>}
        </div>
        {actions}
      </header>
    )}
    <div className="p-5">{children}</div>
  </section>
);

const base = "w-full rounded-s border border-border bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:bg-cream";

export const Field = ({ label, hint, children, right }) => (
  <label className="mb-4 block">
    <span className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-ink">
      <span>{label}</span>
      {right && <span className="text-xs font-normal text-ink-soft">{right}</span>}
    </span>
    {children}
    {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
  </label>
);

export const Input = ({ className = "", ...p }) => <input className={`${base} ${className}`} {...p} />;
export const Textarea = ({ className = "", rows = 3, ...p }) => <textarea rows={rows} className={`${base} ${className}`} {...p} />;
export const Select = ({ className = "", children, ...p }) => (
  <select className={`${base} ${className}`} {...p}>{children}</select>
);

export const Toggle = ({ checked, onChange, label, hint }) => (
  <label className="mb-4 flex cursor-pointer items-start gap-3">
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-gold" : "bg-border"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
    <span>
      <span className="block text-[13px] font-semibold text-ink">{label}</span>
      {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
    </span>
  </label>
);

const variants = {
  primary: "bg-navy text-white hover:bg-navy-2",
  gold: "bg-gold text-navy hover:bg-gold-dark hover:text-white",
  ghost: "border border-border bg-white text-navy hover:bg-cream",
  danger: "bg-danger text-white hover:opacity-90",
  link: "text-gold-dark hover:text-navy underline-offset-2 hover:underline px-1",
};
export const Btn = ({ variant = "primary", className = "", small, loading, children, ...p }) => (
  <button
    type="button"
    disabled={loading || p.disabled}
    className={`inline-flex items-center justify-center gap-1.5 rounded-s font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"} ${variants[variant]} ${className}`}
    {...p}
  >
    {loading ? "Please wait…" : children}
  </button>
);

export const Badge = ({ tone = "gray", children }) => {
  const tones = {
    green: "bg-success/15 text-success",
    yellow: "bg-gold/20 text-gold-dark",
    gray: "bg-ink-soft/15 text-ink-soft",
    red: "bg-danger/15 text-danger",
    blue: "bg-navy/10 text-navy",
  };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
};

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
    {tabs.map((t) => (
      <button
        key={t.key}
        type="button"
        onClick={() => onChange(t.key)}
        className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${value === t.key ? "border-gold text-navy" : "border-transparent text-ink-soft hover:text-navy"}`}
      >
        {t.label}
      </button>
    ))}
  </div>
);

export const Empty = ({ children }) => <p className="py-10 text-center text-sm text-ink-soft">{children}</p>;
export const Spinner = () => <p className="py-10 text-center text-sm text-ink-soft">Loading…</p>;

export const Pagination = ({ page, pages, onChange }) =>
  pages > 1 ? (
    <div className="mt-4 flex items-center justify-center gap-3 text-sm">
      <Btn variant="ghost" small disabled={page <= 1} onClick={() => onChange(page - 1)}>← Prev</Btn>
      <span className="text-ink-soft">Page {page} of {pages}</span>
      <Btn variant="ghost" small disabled={page >= pages} onClick={() => onChange(page + 1)}>Next →</Btn>
    </div>
  ) : null;

/* ---------- editable string list (features, badges…) ---------- */
export const StringList = ({ value = [], onChange, placeholder, addLabel = "Add item", multiline }) => (
  <div>
    {value.map((item, i) => (
      <div key={i} className="mb-2 flex gap-2">
        {multiline ? (
          <Textarea rows={3} value={item} placeholder={placeholder} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} />
        ) : (
          <Input value={item} placeholder={placeholder} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} />
        )}
        <Btn variant="ghost" small onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">✕</Btn>
      </div>
    ))}
    <Btn variant="ghost" small onClick={() => onChange([...value, ""])}>+ {addLabel}</Btn>
  </div>
);

/* ---------- settings loader ---------- */
// const { data, set, save, loading, saving } = useSettings("general")
export function useSettings(key) {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get(`/api/settings/${key}`).then((r) => alive && setData(r.data.data)).catch(notifyError);
    return () => { alive = false; };
  }, [key]);

  const set = useCallback((path, value) => {
    setData((d) => setIn(d, path, value));
    setDirty(true);
  }, []);

  const replace = useCallback((next) => { setData(next); setDirty(true); }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/api/settings/${key}`, { value: data });
      setDirty(false);
      notify("Settings saved");
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };
  return { data, set, replace, save, loading: !data, saving, dirty };
}

export const SaveBar = ({ onSave, saving, dirty }) => (
  <div className="sticky bottom-0 z-10 -mx-1 mt-2 flex items-center justify-end gap-3 border-t border-border bg-[#f4f5f7]/95 px-1 py-3 backdrop-blur">
    {dirty && <span className="text-xs text-ink-soft">You have unsaved changes</span>}
    <Btn variant="gold" onClick={onSave} loading={saving}>Save changes</Btn>
  </div>
);
