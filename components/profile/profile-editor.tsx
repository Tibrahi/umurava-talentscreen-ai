"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Camera, LoaderCircle, MapPin, Save, UserRound } from "@/components/ui/icons";

type Profile = {
  name: string;
  email: string;
  role: string;
  profileData: { headline?: string; bio?: string; location?: string; phone?: string; website?: string; linkedin?: string; avatarKey?: string; coverKey?: string };
};

const empty: Profile = { name: "", email: "", role: "recruiter", profileData: {} };

export function ProfileEditor() {
  const [profile, setProfile] = useState<Profile>(empty);
  const [busy, setBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState<"avatar" | "cover" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("/api/profile/image?kind=avatar");
  const [coverUrl, setCoverUrl] = useState("/api/profile/image?kind=cover");
  const [avatarPreview, setAvatarPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/profile").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Unable to load your profile.");
      if (!active) return;
      setProfile({ ...empty, ...data, profileData: { ...data.profileData } });
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load your profile."); });
    return () => { active = false; };
  }, []);

  function updateField(field: keyof Profile["profileData"], value: string) {
    setProfile((current) => ({ ...current, profileData: { ...current.profileData, [field]: value } }));
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Unable to save your profile.");
      setProfile((current) => ({ ...current, ...data, profileData: { ...data.profileData } }));
      setMessage("Your profile has been saved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save your profile."); }
    finally { setBusy(false); }
  }

  async function uploadImage(kind: "avatar" | "cover", file?: File) {
    if (!file) return;
    setImageBusy(kind); setMessage(""); setError("");
    try {
      const form = new FormData(); form.set("kind", kind); form.set("image", file);
      const response = await fetch("/api/profile/image", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Unable to upload image.");
      if (kind === "avatar") { setAvatarUrl(data.imageUrl); setAvatarPreview(""); setProfile((current) => ({ ...current, profileData: { ...current.profileData, avatarKey: "uploaded" } })); }
      else { setCoverUrl(data.imageUrl); setCoverPreview(""); setProfile((current) => ({ ...current, profileData: { ...current.profileData, coverKey: "uploaded" } })); }
      setMessage(`${kind === "avatar" ? "Profile photo" : "Cover image"} uploaded to your S3 storage.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to upload image."); }
    finally { setImageBusy(null); }
  }

  const initials = profile.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "U";

  return <div className="profile-page">
    <header className="page-heading"><div><span className="page-kicker">YOUR ACCOUNT</span><h1>Profile</h1><p>Manage the details people see about you in the workspace.</p></div><span className="admin-chip">{profile.role === "admin" ? "Administrator" : "Recruiter"}</span></header>
    <section className="profile-card">
      <div className="profile-cover" style={coverPreview ? { backgroundImage: `url(${coverPreview})` } : undefined}>
        {!coverPreview && <Image src={coverUrl} alt="Profile cover" fill unoptimized sizes="100vw" className="profile-cover-image" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
        <label className="profile-image-action profile-cover-action"><Camera size={15}/>{imageBusy === "cover" ? "Uploading…" : "Change cover"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setCoverPreview(URL.createObjectURL(file)); void uploadImage("cover", file); } event.currentTarget.value = ""; }} /></label>
      </div>
      <div className="profile-identity">
        <div className="profile-avatar-wrap">{avatarPreview ? <Image className="profile-avatar" src={avatarPreview} alt="Selected profile photo preview" fill unoptimized/> : <Image className="profile-avatar" src={avatarUrl} alt="Profile photo" fill unoptimized onError={(event) => { event.currentTarget.style.display = "none"; }} />}{!profile.profileData.avatarKey && !avatarPreview && <span className="profile-avatar-fallback">{initials}</span>}<label className="profile-avatar-action" aria-label="Change profile photo"><Camera size={14}/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setAvatarPreview(URL.createObjectURL(file)); void uploadImage("avatar", file); } event.currentTarget.value = ""; }} /></label></div>
        <div className="profile-identity-copy"><h2>{profile.name || "Your name"}</h2><p>{profile.profileData.headline || "Add a professional headline"}</p><span><MapPin size={14}/>{profile.profileData.location || "Add your location"}</span></div>
        <div className="profile-account-email">{profile.email}</div>
      </div>

      <form className="profile-form" onSubmit={saveProfile}>
        <div className="profile-form-heading"><div><span className="settings-icon"><UserRound size={18}/></span><div><h3>Profile details</h3><p>Keep your contact and professional information current.</p></div></div><span className="profile-privacy">Private to your account</span></div>
        <div className="profile-fields">
          <label className="profile-field"><span>Full name</span><input required minLength={2} maxLength={100} value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}/></label>
          <label className="profile-field"><span>Email address</span><input value={profile.email} readOnly aria-readonly="true"/></label>
          <label className="profile-field"><span>Professional headline</span><input maxLength={300} value={profile.profileData.headline ?? ""} onChange={(event) => updateField("headline", event.target.value)} placeholder="e.g. Talent Acquisition Partner"/></label>
          <label className="profile-field"><span>Location</span><input maxLength={300} value={profile.profileData.location ?? ""} onChange={(event) => updateField("location", event.target.value)} placeholder="City, country"/></label>
          <label className="profile-field"><span>Phone</span><input maxLength={300} value={profile.profileData.phone ?? ""} onChange={(event) => updateField("phone", event.target.value)} placeholder="Your contact number"/></label>
          <label className="profile-field"><span>Website</span><input type="url" maxLength={300} value={profile.profileData.website ?? ""} onChange={(event) => updateField("website", event.target.value)} placeholder="https://"/></label>
          <label className="profile-field"><span>LinkedIn</span><input type="url" maxLength={300} value={profile.profileData.linkedin ?? ""} onChange={(event) => updateField("linkedin", event.target.value)} placeholder="https://linkedin.com/in/"/></label>
          <label className="profile-field profile-field-wide"><span>About</span><textarea rows={5} maxLength={3000} value={profile.profileData.bio ?? ""} onChange={(event) => updateField("bio", event.target.value)} placeholder="Share a little about your work and professional interests."/><small>{(profile.profileData.bio ?? "").length}/3000</small></label>
        </div>
        <div className="profile-form-footer"><div aria-live="polite">{error && <span className="profile-error">{error}</span>}{message && <span className="profile-message">{message}</span>}</div><button className="settings-save profile-save" type="submit" disabled={busy}>{busy ? <LoaderCircle className="auth-spin" size={16}/> : <Save size={16}/>}Save profile</button></div>
      </form>
    </section>
  </div>;
}
