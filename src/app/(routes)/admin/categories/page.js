"use client";
import { useCallback, useEffect, useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Btn, Input, Textarea, Field, Select, Tabs, Spinner, Empty, notify, notifyError, confirmBox } from "@/admin/ui";

const BLANK = { name: "", slug: "", description: "", seoTitle: "", seoDescription: "" };

export default function CategoriesPage() {
  const [type, setType] = useState("posts");
  const [list, setList] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.get("/api/categories", { params: { type } }).then((r) => setList(r.data)).catch(notifyError);
  }, [type]);
  useEffect(() => { setList(null); load(); }, [load]);

  const reset = () => { setForm(BLANK); setEditId(null); };

  const submit = async () => {
    setSaving(true);
    try {
      if (editId) await api.put(`/api/categories/${editId}`, form);
      else await api.post("/api/categories", { ...form, type });
      notify(editId ? "Category updated" : "Category added");
      reset(); load();
    } catch (e) { notifyError(e); } finally { setSaving(false); }
  };

  const remove = async (c) => {
    if (!(await confirmBox(`Delete "${c.name}"?`, "It will be removed from all posts that use it."))) return;
    try { await api.delete(`/api/categories/${c._id}`); notify("Deleted"); load(); } catch (e) { notifyError(e); }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Categories" subtitle="Organise posts and service posts. Each category gets its own public page." />
      <Tabs value={type} onChange={(t) => { setType(t); reset(); }} tabs={[{ key: "posts", label: "Post categories" }, { key: "services", label: "Service categories" }]} />
      <div className="grid gap-5 md:grid-cols-[320px_1fr]">
        <Card title={editId ? "Edit category" : "Add category"}>
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Slug" hint="Auto-generated if empty."><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
          <Field label="Description"><Textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="SEO title"><Input value={form.seoTitle || ""} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} /></Field>
          <Field label="Meta description"><Textarea value={form.seoDescription || ""} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Btn variant="gold" loading={saving} onClick={submit}>{editId ? "Update" : "Add category"}</Btn>
            {editId && <Btn variant="ghost" onClick={reset}>Cancel</Btn>}
          </div>
        </Card>
        <Card>
          {!list ? <Spinner /> : list.length === 0 ? <Empty>No categories yet.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-ink-soft"><tr><th className="pb-2">Name</th><th className="pb-2">Slug</th><th className="pb-2">Count</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {list.map((c) => (
                  <tr key={c._id}>
                    <td className="py-2.5 font-semibold text-navy">{c.name}</td>
                    <td className="py-2.5 text-ink-soft">{c.slug}</td>
                    <td className="py-2.5">{c.count}</td>
                    <td className="py-2.5 text-right">
                      <Btn variant="link" small onClick={() => { setEditId(c._id); setForm({ name: c.name, slug: c.slug, description: c.description || "", seoTitle: c.seoTitle || "", seoDescription: c.seoDescription || "" }); }}>Edit</Btn>
                      <Btn variant="link" small className="!text-danger" onClick={() => remove(c)}>Delete</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
