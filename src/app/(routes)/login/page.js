"use client"
import config from '@/config';
import axios from 'axios';
import React, { useState } from 'react'
import Swal from 'sweetalert2';
import WbIncandescentIcon from '@mui/icons-material/WbIncandescent';
import { setAccessToken } from '@/libs/authClient';
import { loginWrapClass, loginFormWrapClass, loginFormClass, loginInputClass, forgotBtnClass, btnClass } from '@/app/uiClasses';

const messageOf = (error) => error?.response?.data?.message || error?.response?.data?.error || "Something went wrong. Please try again."

const page = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [challenge, setChallenge] = useState(null) // set once the password step asks for a 2FA code
  const [code, setCode] = useState("")
  const [useRecovery, setUseRecovery] = useState(false)
  const [busy, setBusy] = useState(false)

  const finishLogin = (data) => {
    setAccessToken(data.accessToken)
    if (data.usedRecoveryCode) {
      sessionStorage.setItem("recoveryCodeUsed", String(data.recoveryCodesRemaining ?? 0))
    }
    const redirect = new URLSearchParams(window.location.search).get('redirect')
    window.location.href = redirect || '/admin'
  }

  const sendData = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      Swal.fire({ title: "Email and password are required", icon: "error" });
      return
    }
    setBusy(true)
    try {
      const result = await axios.post(`${config}/api/login`, { email, password })
      if (result.data.twoFactorRequired) {
        setChallenge(result.data.challengeToken)
        setPassword("")
      } else if (result.status === 200) {
        finishLogin(result.data)
      }
    } catch (error) {
      Swal.fire({ title: messageOf(error), icon: "error" });
    } finally {
      setBusy(false)
    }
  }

  const sendCode = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    try {
      const result = await axios.post(`${config}/api/login/2fa`, { challengeToken: challenge, code: code.trim() })
      finishLogin(result.data)
    } catch (error) {
      if (error?.response?.data?.expired) {
        setChallenge(null)
        setCode("")
      }
      Swal.fire({ title: messageOf(error), icon: "error" });
      setCode("")
    } finally {
      setBusy(false)
    }
  }

  const backToPassword = () => {
    setChallenge(null)
    setCode("")
    setUseRecovery(false)
  }

  return (
    <div className={loginWrapClass}>
      <div className={loginFormWrapClass}>
        {!challenge ? (
          <form onSubmit={sendData} className={loginFormClass}>
            <h2 className="mb-2 text-center text-[26px]"><WbIncandescentIcon className="mr-1.5 align-middle text-gold" />Login to your account</h2>
            <input required value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder='Email' autoComplete="username" className={loginInputClass} />
            <input required value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder='password' autoComplete="current-password" className={loginInputClass} />
            <button className={btnClass} type='submit' disabled={busy}>{busy ? "Please wait..." : "Login"}</button>
          </form>
        ) : (
          <form onSubmit={sendCode} className={loginFormClass}>
            <h2 className="mb-1 text-center text-[24px]">Two-step verification</h2>
            <p className="mb-2 text-center text-sm text-ink-soft">
              {useRecovery
                ? "Enter one of your recovery codes. Each code works only once."
                : "Open your authenticator app and enter the 6-digit code for this account."}
            </p>
            <input
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode={useRecovery ? "text" : "numeric"}
              autoComplete="one-time-code"
              maxLength={useRecovery ? 14 : 7}
              placeholder={useRecovery ? "XXXXX-XXXXX" : "123 456"}
              className={`${loginInputClass} text-center text-xl tracking-[0.3em]`}
            />
            <button className={btnClass} type='submit' disabled={busy}>{busy ? "Verifying..." : "Verify & sign in"}</button>
            <button type="button" onClick={() => { setUseRecovery(!useRecovery); setCode("") }} className="text-sm font-semibold text-gold-dark underline">
              {useRecovery ? "Use authenticator app instead" : "Use a recovery code instead"}
            </button>
            <button type="button" onClick={backToPassword} className="text-xs text-ink-soft hover:text-navy">Back to login</button>
          </form>
        )}
        <div className='flex flex-col items-center justify-center'>
          <button className={forgotBtnClass}>forgot Password</button>
        </div>
      </div>
    </div>
  )
}

export default page
