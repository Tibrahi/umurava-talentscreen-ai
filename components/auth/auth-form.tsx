"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from "@/components/ui/icons";

export function AuthForm({ mode }: { mode: "sign-in" | "register" }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const payload = await response.json() as { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Unable to continue.");
      router.replace("/dashboard"); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to continue."); }
    finally { setBusy(false); }
  }

  return <main className="auth-layout">
    <section className="auth-story">
      <Link href="/sign-in" className="auth-brand"><Image className="auth-brand-logo" src="/talentscreeningai.png" alt="" width={38} height={38} priority/><span>Umurava <b>TalentScreen</b></span></Link>
      <div className="auth-story-copy">
        <span className="auth-eyebrow">RECRUITMENT, WITH CLARITY</span>
        <h1>Make every shortlist easier to explain.</h1>
        <p>Bring your candidate pipeline together, compare evidence consistently, and keep every hiring decision in your team’s hands.</p>
        <div className="auth-proof"><span className="auth-proof-icon">✓</span><span><b>Evidence-led screening</b><small>Profiles and job criteria stay visible in every review.</small></span></div>
        <div className="auth-proof"><span className="auth-proof-icon">↗</span><span><b>Your AI, your choice</b><small>Use the OpenRouter model configured by your administrator.</small></span></div>
      </div>
      <div className="auth-story-footer">A calmer, more transparent hiring workspace.</div>
    </section>
    <section className="auth-form-side">
      <div className="auth-form-wrap">
        <span className="auth-eyebrow">{isRegister ? "GET STARTED" : "WELCOME BACK"}</span>
        <h2>{isRegister ? "Create your account" : "Sign in to your workspace"}</h2>
        <p className="auth-form-intro">{isRegister ? "Set up your recruiter access in a few steps." : "Enter your details to continue to TalentScreen."}</p>
        {message && <div role="alert" className="auth-alert">{message}</div>}
        <form onSubmit={submit} className="auth-fields">
          {isRegister && <label className="auth-label">Full name<span className="auth-input-wrap"><UserRound size={17}/><input autoComplete="name" name="name" placeholder="Your name" required minLength={2}/></span></label>}
          <label className="auth-label">Work email<span className="auth-input-wrap"><Mail size={17}/><input type="email" autoComplete="email" name="email" placeholder="you@company.com" required/></span></label>
          <label className="auth-label">Password<span className="auth-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} name="password" placeholder={isRegister ? "At least 10 characters" : "Enter your password"} required minLength={isRegister ? 10 : 1}/><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle className="auth-spin" size={18}/> : <>{isRegister ? "Create account" : "Sign in"}<ArrowRight size={17}/></>}</button>
        </form>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to TalentScreen?"} <Link href={isRegister ? "/sign-in" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
        <p className="auth-security">Your workspace access is protected with encrypted sessions.</p>
      </div>
      <span className="auth-copyright">© {new Date().getFullYear()} Umurava TalentScreen AI</span>
    </section>
  </main>;
}
