import React, { useState } from "react";
import { Gamepad2, FileText, Image as ImageIcon, Link as LinkIcon, Tag, Loader2, CheckCircle, Mail, LogIn, Box, Upload as UploadIcon } from "lucide-react";
import { motion } from "motion/react";
import { triggerHaptic } from "../lib/haptics";
import { useAuth } from "../components/AuthContext";
import { LoginModal } from "../components/LoginModal";
import { useLanguage } from "../components/LanguageContext";

export function Upload() {
  const { user, profile, logout } = useAuth();
  const { t, themeMode, language } = useLanguage();
  const isLight = themeMode === "light";
  const isAr = language === "ar";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [modelUrl, setModelUrl] = useState("");
  const [mediafireUrl, setMediafireUrl] = useState("");
  const [category, setCategory] = useState("Vehicles");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !mediafireUrl || !user || !profile) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/mods/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          title, 
          description, 
          imageUrl, 
          modelUrl: modelUrl.trim() || undefined,
          mediafireUrl, 
          category,
          uploaderEmail: user.email,
          authorId: profile.uid,
          authorName: profile.displayName,
          authorUsername: profile.username,
          authorAvatar: profile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${profile.uid}`
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-sm w-full px-4 pt-16 pb-20 flex flex-col items-center justify-center min-h-[50vh] text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border ${
            isLight ? "bg-slate-100 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
          }`}
        >
          <CheckCircle className="h-8 w-8" />
        </motion.div>
        <h2 className={`text-lg font-bold mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
          {isAr ? "تم تقديم المود بنجاح!" : "Mod Submitted Successfully!"}
        </h2>
        <p className={`text-xs mb-6 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
          {isAr ? "سيتم مراجعته ونشره قريباً." : "It will be reviewed and published soon."}
        </p>
        <button
          onClick={() => { 
            triggerHaptic(); 
            setSubmitted(false); 
            setTitle(""); 
            setDescription(""); 
            setImageUrl(""); 
            setModelUrl("");
            setMediafireUrl(""); 
            setCategory("Vehicles"); 
          }}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs transition ${
            isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
          }`}
        >
          {isAr ? "تقديم مود آخر" : "Submit Another Mod"}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md w-full px-4 pt-4 pb-20">
      <div className={`mb-4 pb-3 border-b ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <h1 className={`text-lg font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{t("uploadNewMod")}</h1>
      </div>

      {!user || !profile ? (
        <div className={`flex flex-col items-center justify-center py-8 px-5 rounded-2xl border text-center space-y-3 ${
          isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
        }`}>
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-white">
            <Mail className="h-6 w-6" />
          </div>
          <h2 className={`text-sm font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
            {isAr ? "تسجيل الدخول مطلوب" : "Login Required"}
          </h2>
          <p className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {isAr ? "سجل دخولك بنشر المودات باسمك في المنصة." : "Log in to publish mods under your name on the platform."}
          </p>
          <button
            onClick={() => setLoginModalOpen(true)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition ${
              isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>{t("login")}</span>
          </button>
          
          <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`space-y-3.5 border p-5 rounded-2xl shadow-md ${
          isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
        }`}>
          
          {/* Creator Profile Summary */}
          <div className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/80 border-slate-700"
          }`}>
            <div className="flex items-center gap-2.5">
              <img 
                src={profile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
                alt="avatar" 
                className="w-8 h-8 rounded-lg object-cover bg-slate-200" 
              />
              <div>
                <span className={`text-xs font-bold block ${isLight ? "text-slate-900" : "text-white"}`}>{profile.displayName}</span>
                <span className="text-[10px] text-slate-400 font-mono block">@{profile.username}</span>
              </div>
            </div>
            <button 
              type="button" 
              onClick={logout} 
              className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition"
            >
              {t("logout")}
            </button>
          </div>

          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>{t("modTitle")}</label>
            <input 
              required 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
              }`}
              placeholder={isAr ? "عنوان المود..." : "Mod title..."} 
            />
          </div>

          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>{t("categoryLabel")}</label>
            <select 
              value={category} 
              onChange={e => setCategory(e.target.value)} 
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900"
                  : "bg-slate-800 border-slate-700 text-white"
              }`}
            >
              <option value="Vehicles">{t("vehicles")}</option>
              <option value="Peds">{t("peds")}</option>
              <option value="Weapons">{t("weapons")}</option>
              <option value="Scripts">{t("scripts")}</option>
              <option value="Graphics">{t("graphics")}</option>
              <option value="Maps">{t("maps")}</option>
            </select>
          </div>
          
          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
              {t("description")}
            </label>
            <textarea 
              required 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              rows={3} 
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none transition resize-none ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
              }`}
              placeholder={isAr ? "وصف وتثبيت المود..." : "Mod description & installation..."} 
            />
          </div>

          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>{t("previewImage")}</label>
            <input 
              value={imageUrl} 
              onChange={e => setImageUrl(e.target.value)} 
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
              }`}
              placeholder={isAr ? "رابط الصورة (URL)..." : "Image URL..."} 
            />
          </div>

          {/* Section 1: Main Download Link */}
          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
              {t("mainDownloadLink")}
            </label>
            <input 
              required 
              value={mediafireUrl} 
              onChange={e => setMediafireUrl(e.target.value)} 
              type="url" 
              className={`w-full rounded-xl border px-3 py-2 text-xs font-mono focus:outline-none transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
              }`}
              placeholder="https://www.mediafire.com/file/..." 
            />
          </div>

          {/* Section 2: Optional 3D Model Link */}
          <div className="space-y-1">
            <label className={`text-xs font-bold ${isLight ? "text-slate-700" : "text-slate-300"}`}>
              {t("optional3DLink")}
            </label>
            <input 
              value={modelUrl} 
              onChange={e => setModelUrl(e.target.value)} 
              className={`w-full rounded-xl border px-3 py-2 text-xs font-mono focus:outline-none transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
              }`}
              placeholder="https://example.com/model.glb" 
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            onClick={triggerHaptic}
            className={`mt-4 w-full py-2.5 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 ${
              isLight ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-white text-slate-900 hover:bg-slate-100"
            }`}
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("publishMod")}
          </button>
        </form>
      )}
    </div>
  );
}
