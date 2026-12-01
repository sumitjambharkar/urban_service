"use client";
import { useCallback, useEffect, useState } from "react";
import api from "@/libs/api";
import { Card, Field, Input, Btn, Badge, Spinner, fmtDate, notify, notifyError } from "./ui";

// "Security" card for the profile page: enable/disable TOTP 2FA, recovery codes.
export default function TwoFactorCard() {
  const [info, setInfo] = useState(null); // { enabled, enabledAt, recoveryCodesRemaining }
  const [step, setStep] = useState("idle"); // idle | password | scan | codes | regen | disable
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState(null); // { qrDataUrl, manualKey }
  const [codes, setCodes] = useState([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get("/api/user").then((r) => setInfo(r.data.data.twoFactor)).catch(notifyError), []);
  useEffect(() => { load(); }, [load]);

  const reset = () => { setStep("idle"); setPassword(""); setCode(""); setSetup(null); setSaved(false); };
  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { notifyError(e); } finally { setBusy(false); }
  };

  const startSetup = () => run(async () => {
    const r = await api.post("/api/2fa/setup", { password });
    setSetup(r.data); setPassword(""); setStep("scan");
  });
  const confirmSetup = () => run(async () => {
    const r = await api.post("/api/2fa/enable", { code });
    setCodes(r.data.backupCodes); setSetup(null); setCode(""); setStep("codes"); load();
  });
  const regenerate = () => run(async () => {
    const r = await api.post("/api/2fa/recovery-codes", { password, code });
    setCodes(r.data.backupCodes); setPassword(""); setCode(""); setStep("codes"); load();
  });
  const disable = () => run(async () => {
    await api.post("/api/2fa/disable", { password, code });
    notify("Two-factor authentication turned off"); reset(); load();
  });

  const copy = async () => { try { await navigator.clipboard.writeText(codes.join("\n")); notify("Codes copied"); } catch { notifyError("Could not copy — select the codes manually."); } };
  const download = () => {
    const blob = new Blob([`Recovery codes (each works once)\n\n${codes.join("\n")}\n`], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "recovery-codes.txt"; a.click(); URL.revokeObjectURL(a.href);
  };

  if (!info) return <Card title="Two-factor authentication"><Spinner /></Card>;

  const reauth = (action, label, tone) => (
    <div className="mt-4 rounded-s border border-border bg-cream p-4">
      <Field label="Current password"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      <Field label="Authenticator code or recovery code"><Input value={code} autoComplete="one-time-code" onChange={(e) => setCode(e.target.value)} placeholder="123 456" /></Field>
      <div className="flex gap-2">
        <Btn variant={tone} loading={busy} disabled={!password || !code} onClick={action}>{label}</Btn>
        <Btn variant="ghost" onClick={reset}>Cancel</Btn>
      </div>
    </div>
  );

  return (
    <Card
      title="Two-factor authentication"
      hint="Add a one-time code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy…) to your login."
      actions={<Badge tone={info.enabled ? "green" : "gray"}>{info.enabled ? "On" : "Off"}</Badge>}
    >
      {/* ---- recovery codes just generated ---- */}
      {step === "codes" && (
        <div>
          <p className="mb-2 text-sm font-semibold text-navy">Save your recovery codes</p>
          <p className="mb-3 text-sm text-ink-soft">
            If you lose your phone, each of these codes lets you sign in once. They are shown <b>only now</b> — store them somewhere safe (a password manager is ideal).
          </p>
          <ul className="mb-3 grid grid-cols-2 gap-2 rounded-s border border-border bg-cream p-4 font-mono text-sm tracking-wider text-navy">
            {codes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <div className="mb-4 flex flex-wrap gap-2">
            <Btn variant="ghost" small onClick={copy}>Copy</Btn>
            <Btn variant="ghost" small onClick={download}>Download .txt</Btn>
          </div>
          <label className="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I have saved these codes</label>
          <Btn variant="gold" disabled={!saved} onClick={() => { setCodes([]); reset(); }}>Done</Btn>
        </div>
      )}

      {/* ---- not enabled ---- */}
      {!info.enabled && step === "idle" && (
        <div>
          <p className="mb-4 text-sm text-ink-soft">Protect your account even if your password is stolen.</p>
          <Btn variant="gold" onClick={() => setStep("password")}>Enable two-factor authentication</Btn>
        </div>
      )}
      {!info.enabled && step === "password" && (
        <div>
          <Field label="Confirm your password to continue"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <div className="flex gap-2">
            <Btn variant="gold" loading={busy} disabled={!password} onClick={startSetup}>Continue</Btn>
            <Btn variant="ghost" onClick={reset}>Cancel</Btn>
          </div>
        </div>
      )}
      {!info.enabled && step === "scan" && setup && (
        <div>
          <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
            <li>Open your authenticator app and choose <b>Add account</b> / <b>Scan QR code</b>.</li>
            <li>Scan the code below (or enter the key manually).</li>
            <li>Type the 6-digit code the app shows to finish.</li>
          </ol>
          <div className="mb-4 flex flex-wrap items-center gap-5">
            <img src={setup.qrDataUrl} alt="Scan with your authenticator app" width={180} height={180} className="rounded-s border border-border bg-white p-1" />
            <div className="min-w-0 text-sm">
              <p className="text-xs text-ink-soft">Can’t scan? Enter this key (time-based):</p>
              <p className="mt-1 break-all rounded-s bg-cream px-3 py-2 font-mono text-sm tracking-wider text-navy">{setup.manualKey}</p>
              <p className="mt-2 text-xs text-ink-soft">Keep this key private. It is shown only during setup.</p>
            </div>
          </div>
          <Field label="6-digit verification code">
            <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123 456" value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Btn variant="gold" loading={busy} disabled={code.replace(/\s/g, "").length !== 6} onClick={confirmSetup}>Verify & enable</Btn>
            <Btn variant="ghost" onClick={reset}>Cancel</Btn>
          </div>
        </div>
      )}

      {/* ---- enabled ---- */}
      {info.enabled && step !== "codes" && (
        <div>
          <p className="text-sm text-ink-soft">
            Enabled {info.enabledAt ? fmtDate(info.enabledAt) : ""}. Recovery codes left:{" "}
            <b className={info.recoveryCodesRemaining <= 2 ? "text-danger" : "text-navy"}>{info.recoveryCodesRemaining}</b>
            {info.recoveryCodesRemaining <= 2 && " — generate new ones soon."}
          </p>
          {step === "idle" && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={() => setStep("regen")}>Regenerate recovery codes</Btn>
              <Btn variant="danger" onClick={() => setStep("disable")}>Turn off</Btn>
            </div>
          )}
          {step === "regen" && reauth(regenerate, "Generate new codes", "gold")}
          {step === "disable" && reauth(disable, "Turn off 2FA", "danger")}
        </div>
      )}
    </Card>
  );
}
