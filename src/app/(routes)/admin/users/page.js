"use client";
import { useCallback, useEffect, useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Field, Input, Select, Btn, Badge, Spinner, fmtDate, notify, notifyError, confirmBox } from "@/admin/ui";
import { useAdmin } from "@/admin/AdminShell";

const BLANK = { name: "", email: "", password: "", role: "editor" };

export default function UsersPage() {
  const { user: me } = useAdmin();
  const [list, setList] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [edit, setEdit] = useState(null);

  const load = useCallback(() => {
    api.get("/api/users").then((r) => setList(r.data)).catch(notifyError);
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    try { await api.post("/api/users", form); setForm(BLANK); notify("User created"); load(); } catch (e) { notifyError(e); }
  };
  const update = async (id, body) => {
    try { await api.put(`/api/users/${id}`, body); notify("User updated"); setEdit(null); load(); } catch (e) { notifyError(e); }
  };
  const resetTwoFactor = async (u) => {
    if (!(await confirmBox(`Reset two-factor for ${u.email}?`, "Their authenticator and recovery codes are removed and they are signed out. They can set up 2FA again after logging in.", "Reset 2FA"))) return;
    try { await api.put(`/api/users/${u._id}`, { resetTwoFactor: true }); notify("Two-factor reset"); load(); } catch (e) { notifyError(e); }
  };
  const remove = async (u) => {
    if (!(await confirmBox(`Delete ${u.email}?`, "They will lose access immediately."))) return;
    try { await api.delete(`/api/users/${u._id}`); notify("Deleted"); load(); } catch (e) { notifyError(e); }
  };

  if (me && !me.isAdmin) return <p className="text-sm text-ink-soft">Only administrators can manage users.</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Users" subtitle="Administrators can change everything. Editors can manage content, media and messages but not settings or users." />
      <div className="grid gap-5 md:grid-cols-[320px_1fr]">
        <Card title="Add user">
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Password" hint="At least 8 characters."><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role"><Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="editor">Editor</option><option value="admin">Administrator</option></Select></Field>
          <Btn variant="gold" onClick={create}>Create user</Btn>
        </Card>
        <Card>
          {!list ? <Spinner /> : (
            <ul className="divide-y divide-border">
              {list.map((u) => (
                <li key={u._id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy">{u.name || "—"} {String(u._id) === String(me?._id) && <span className="text-xs font-normal text-ink-soft">(you)</span>}</p>
                      <p className="text-xs text-ink-soft">{u.email} · joined {fmtDate(u.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={u.role === "admin" ? "blue" : "gray"}>{u.role}</Badge>
                      {u.twoFactor?.enabled && <Badge tone="green">2FA</Badge>}
                      {u.active === false && <Badge tone="red">disabled</Badge>}
                      <Btn variant="link" small onClick={() => setEdit(edit?._id === u._id ? null : { ...u, password: "" })}>Edit</Btn>
                      {u.twoFactor?.enabled && String(u._id) !== String(me?._id) && <Btn variant="link" small onClick={() => resetTwoFactor(u)}>Reset 2FA</Btn>}
                      {String(u._id) !== String(me?._id) && <Btn variant="link" small className="!text-danger" onClick={() => remove(u)}>Delete</Btn>}
                    </div>
                  </div>
                  {edit?._id === u._id && (
                    <div className="mt-3 grid gap-x-3 rounded-s bg-cream p-3 md:grid-cols-2">
                      <Field label="Name"><Input value={edit.name || ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
                      <Field label="Email"><Input value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
                      <Field label="Role"><Select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}><option value="editor">Editor</option><option value="admin">Administrator</option></Select></Field>
                      <Field label="New password" hint="Leave blank to keep the current one."><Input type="password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>
                      <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.active !== false} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Account active</label>
                      <div className="md:col-span-2"><Btn variant="gold" small onClick={() => update(u._id, { name: edit.name, email: edit.email, role: edit.role, active: edit.active !== false, ...(edit.password ? { password: edit.password } : {}) })}>Save user</Btn></div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
