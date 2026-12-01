"use client";
import { useState } from "react";
import api from "@/libs/api";
import { PageHeader, Card, Field, Input, Btn, notify, notifyError } from "@/admin/ui";
import { useAdmin } from "@/admin/AdminShell";
import TwoFactorCard from "@/admin/TwoFactorCard";

export default function ProfilePage() {
  const { user } = useAdmin();
  const [name, setName] = useState(user?.name || "");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });

  const saveName = async () => {
    try { await api.put("/api/user", { name }); notify("Profile updated"); } catch (e) { notifyError(e); }
  };
  const savePw = async () => {
    if (pw.newPassword !== pw.confirm) return notifyError("New passwords don't match.");
    try {
      await api.put("/api/user", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      notify("Password changed");
    } catch (e) { notifyError(e); }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="My Profile" subtitle={`${user?.email} · ${user?.role}`} />
      <Card title="Profile">
        <Field label="Display name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Btn variant="gold" onClick={saveName}>Save</Btn>
      </Card>
      <Card title="Change password">
        <Field label="Current password"><Input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
        <Field label="New password" hint="At least 8 characters."><Input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
        <Field label="Confirm new password"><Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
        <Btn variant="gold" onClick={savePw}>Change password</Btn>
      </Card>
      <TwoFactorCard />
    </div>
  );
}
