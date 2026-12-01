"use client"
import config from "@/config";
import axios from "axios";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import WbIncandescentIcon from "@mui/icons-material/WbIncandescent";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { setAccessToken } from "@/libs/authClient";

const messageOf = (error) =>
  error?.response?.data?.message || error?.response?.data?.error || "Something went wrong. Please try again."

// Only allow redirects to paths inside this site (blocks //evil.com and absolute URLs)
const safeRedirect = (value) => (value && /^\/(?!\/)/.test(value) && !value.includes("\\") ? value : "/admin")

const inputClass =
  "w-full rounded-s border border-border bg-white py-3 pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-gold focus:ring-4 focus:ring-gold/15 disabled:bg-cream"

const Spinner = () => (
  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-navy-deep/30 border-t-navy-deep" aria-hidden />
)

const Alert = ({ children }) => (
  <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-s border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
    <ErrorOutlineIcon className="!text-[20px]" />
    <span>{children}</span>
  </div>
)

const page = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [challenge, setChallenge] = useState(null) // set once the password step asks for a 2FA code
  const [code, setCode] = useState("")
  const [useRecovery, setUseRecovery] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const codeRef = useRef(null)

  useEffect(() => {
    if (challenge) codeRef.current?.focus()
  }, [challenge, useRecovery])

  const finishLogin = (data) => {
    setAccessToken(data.accessToken)
    if (data.usedRecoveryCode) {
      sessionStorage.setItem("recoveryCodeUsed", String(data.recoveryCodesRemaining ?? 0))
    }
    setDone(true)
    const redirect = new URLSearchParams(window.location.search).get("redirect")
    window.location.href = safeRedirect(redirect)
  }

  const sendData = async (e) => {
    e.preventDefault()
    setError("")
    if (!email.trim() || !password) {
      setError("Please enter your email and password.")
      return
    }
    setBusy(true)
    try {
      const result = await axios.post(`${config}/api/login`, { email: email.trim(), password })
      if (result.data.twoFactorRequired) {
        setChallenge(result.data.challengeToken)
        setPassword("")
      } else if (result.status === 200) {
        finishLogin(result.data)
      }
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  const sendCode = async (e) => {
    e.preventDefault()
    setError("")
    if (!code.trim()) return
    setBusy(true)
    try {
      const result = await axios.post(`${config}/api/login/2fa`, { challengeToken: challenge, code: code.trim() })
      finishLogin(result.data)
    } catch (err) {
      if (err?.response?.data?.expired) {
        setChallenge(null)
        setUseRecovery(false)
      }
      setError(messageOf(err))
      setCode("")
    } finally {
      setBusy(false)
    }
  }

  const backToPassword = () => {
    setChallenge(null)
    setCode("")
    setError("")
    setUseRecovery(false)
  }

  return (
    <main className="grid min-h-screen bg-cream lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-navy-deep text-white lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div aria-hidden className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-gold/15 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-20 h-[380px] w-[380px] rounded-full bg-navy-2 blur-3xl" />
        <div className="relative inline-flex items-center gap-2.5 font-heading text-[28px] font-bold">
          <WbIncandescentIcon className="!text-[30px] text-gold" />
          Chandelite
        </div>
        <div className="relative max-w-md">
          <p className="mb-3 text-[13px] font-bold uppercase tracking-[2.5px] text-gold">Admin Panel</p>
          <h1 className="mb-5 font-heading text-[40px] font-bold leading-[1.15]">Manage your whole website in one place.</h1>
          <ul className="space-y-3 text-[15px] text-white/80">
            {["Edit pages, posts and the homepage", "Control SEO, menus and media", "Read customer enquiries instantly"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <CheckCircleOutlineIcon className="!text-[20px] text-gold" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">&copy; {new Date().getFullYear()} Chandelite. Authorised staff only.</p>
      </aside>

      {/* Form panel */}
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8 inline-flex items-center gap-2 font-heading text-2xl font-bold text-navy lg:hidden">
            <WbIncandescentIcon className="text-gold" />
            Chandelite
          </div>

          <div className="rounded-l border border-border bg-white p-7 shadow-m sm:p-9">
            {!challenge ? (
              <form onSubmit={sendData} noValidate>
                <h2 className="mb-1 text-[26px] font-bold text-navy">Welcome back</h2>
                <p className="mb-6 text-sm text-ink-soft">Sign in to access the admin panel.</p>
                {error && <Alert>{error}</Alert>}

                <label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold text-ink">Email address</label>
                <div className="relative mb-4">
                  <MailOutlineIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 !text-[19px] text-ink-soft" />
                  <input id="email" type="email" autoFocus autoComplete="username" placeholder="you@example.com"
                    value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} className={inputClass} />
                </div>

                <label htmlFor="password" className="mb-1.5 block text-[13px] font-semibold text-ink">Password</label>
                <div className="relative mb-6">
                  <LockOutlinedIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 !text-[19px] text-ink-soft" />
                  <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password"
                    value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} className={`${inputClass} !pr-12`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-navy">
                    {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                  </button>
                </div>

                <button type="submit" disabled={busy || done}
                  className="flex w-full items-center justify-center gap-2 rounded-s bg-gold py-3 text-[15px] font-bold text-navy-deep transition hover:bg-gold-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-70">
                  {busy || done ? <><Spinner /> {done ? "Redirecting…" : "Signing in…"}</> : "Sign in"}
                </button>

                <p className="mt-5 text-center text-xs text-ink-soft">
                  Forgot your password? Ask a site administrator to reset it for you.
                </p>
              </form>
            ) : (
              <form onSubmit={sendCode} noValidate>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold/15 text-gold-dark">
                  <ShieldOutlinedIcon />
                </div>
                <h2 className="mb-1 text-[24px] font-bold text-navy">Two-step verification</h2>
                <p className="mb-6 text-sm text-ink-soft">
                  {useRecovery
                    ? "Enter one of your recovery codes. Each code works only once."
                    : "Open your authenticator app and enter the 6-digit code for this account."}
                </p>
                {error && <Alert>{error}</Alert>}
                <input ref={codeRef} value={code} onChange={(e) => setCode(e.target.value)}
                  inputMode={useRecovery ? "text" : "numeric"} autoComplete="one-time-code"
                  maxLength={useRecovery ? 14 : 7} placeholder={useRecovery ? "XXXXX-XXXXX" : "123 456"} disabled={busy}
                  aria-label="Verification code"
                  className="mb-5 w-full rounded-s border border-border bg-white px-4 py-3.5 text-center text-xl tracking-[0.3em] text-ink outline-none transition focus:border-gold focus:ring-4 focus:ring-gold/15" />
                <button type="submit" disabled={busy || done || !code.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-s bg-gold py-3 text-[15px] font-bold text-navy-deep transition hover:bg-gold-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-70">
                  {busy || done ? <><Spinner /> {done ? "Redirecting…" : "Verifying…"}</> : "Verify & sign in"}
                </button>
                <div className="mt-5 flex flex-col items-center gap-2">
                  <button type="button" onClick={() => { setUseRecovery(!useRecovery); setCode(""); setError("") }}
                    className="text-sm font-semibold text-gold-dark underline underline-offset-2">
                    {useRecovery ? "Use authenticator app instead" : "Use a recovery code instead"}
                  </button>
                  <button type="button" onClick={backToPassword} className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-navy">
                    <ArrowBackIcon className="!text-[14px]" /> Back to sign in
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-sm">
            <Link href="/" className="text-ink-soft no-underline hover:text-navy">← Back to website</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default page
