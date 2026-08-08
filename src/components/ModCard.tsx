import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { DownloadCloud, Share, Check, Heart, Box, User, X } from "lucide-react";
import type { Mod } from "../types";
import { triggerHaptic } from "../lib/haptics";
import { ThreeDViewer } from "./ThreeDViewer";
import { Link } from "react-router-dom";
import { useLanguage } from "./LanguageContext";
import { useAuth } from "./AuthContext";
import { VerifiedBadge } from "./VerifiedBadge";

interface ModCardProps {
  mod: Mod;
  key?: string | number;
  settings?: { primaryColor: string; secondaryColor: string };
}

export function ModCard({ mod }: ModCardProps) {
  const { t, themeMode } = useLanguage();
  const { profile } = useAuth();
  const isLight = themeMode === "light";

  const authorAvatar = (profile && (profile.uid === mod.authorId || profile.username === mod.authorUsername) && profile.photoURL)
    ? profile.photoURL
    : (mod.authorAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${mod.authorId || mod.id}`);

  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [isFavorite, setIsFavorite] = useState(() => {
    try {
      const favs = JSON.parse(localStorage.getItem('avmods_favorites') || '[]');
      return favs.includes(mod.id);
    } catch {
      return false;
    }
  });
  const [localDownloads, setLocalDownloads] = useState(mod.downloads || 0);

  const [showKeyInput, setShowKeyInput] = useState(false);
  const [downloadKey, setDownloadKey] = useState("");
  const [verifyingKey, setVerifyingKey] = useState(false);
  const [keyError, setKeyError] = useState("");

  useEffect(() => {
    if (showOptionsMenu) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showOptionsMenu]);

  const toggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic('light');
    const newState = !isFavorite;
    setIsFavorite(newState);
    
    try {
      const favs: string[] = JSON.parse(localStorage.getItem('avmods_favorites') || '[]');
      if (newState) {
        if (!favs.includes(mod.id)) favs.push(mod.id);
      } else {
        const index = favs.indexOf(mod.id);
        if (index > -1) favs.splice(index, 1);
      }
      localStorage.setItem('avmods_favorites', JSON.stringify(favs));
      window.dispatchEvent(new Event('favoritesChanged'));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setLocalDownloads(mod.downloads || 0);
  }, [mod.downloads]);

  const handleDownloadWithKey = async () => {
    if (!downloadKey.trim()) {
      setKeyError("يرجى إدخال مفتاح التحميل");
      return;
    }
    
    setVerifyingKey(true);
    setKeyError("");
    
    try {
      const res = await fetch(`/api/mods/${mod.id}/download-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: downloadKey })
      });
      
      const data = await res.json();
      if (!res.ok || !data.success) {
        setKeyError(data.error || "مفتاح غير صالح أو مستخدم بالفعل");
        setVerifyingKey(false);
        triggerHaptic('heavy');
      } else {
        triggerHaptic('heavy');
        setLocalDownloads(data.downloads);
        setShowOptionsMenu(false);
        setDownloadKey("");
        setShowKeyInput(false);
        window.open(data.downloadUrl, "_blank");
      }
    } catch {
      setKeyError("خطأ في الاتصال الشبكي.");
      setVerifyingKey(false);
    }
  };

  const shareMod = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic();
    
    if (navigator.share) {
      navigator.share({
        title: mod.title,
        text: `تفقّد مود ${mod.title}!`,
        url: window.location.origin
      }).catch(() => {});
      setShowOptionsMenu(false);
    } else {
      navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setShowOptionsMenu(false);
      }, 1500);
    }
  };

  const activeModelUrl = mod.modelUrl?.trim() || undefined;

  return (
    <>
      <motion.div
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          triggerHaptic('medium');
          setShowOptionsMenu(true);
        }}
        className={`group relative flex flex-col overflow-hidden rounded-2xl border shadow-md w-full transition-all cursor-pointer ${
          isLight
            ? "bg-white border-slate-200 hover:border-slate-300"
            : "bg-slate-900 border-slate-800 hover:border-slate-700"
        }`}
      >
        <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-950">
          <img
            src={mod.imageUrl || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=800"}
            alt={mod.title}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none" />
          
          {/* Top Badges */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
            {mod.category ? (
              <span className={`backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isLight ? "bg-slate-900/90 text-white" : "bg-white/90 text-slate-900"
              }`}>
                {mod.category}
              </span>
            ) : <span />}

            {activeModelUrl && (
              <span className="bg-slate-900/90 text-white backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 border border-white/20">
                <Box className="w-3 h-3" />
                <span>3D</span>
              </span>
            )}
          </div>

          <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none rtl:text-right ltr:text-left">
            <h3 className="font-bold text-xs sm:text-sm text-white line-clamp-1 mb-0.5">
              {mod.title}
            </h3>
            <p className="text-[10px] text-slate-300 line-clamp-1">
              {t("by")} {mod.authorName || mod.authorUsername || "Modder"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Mod Details & 3D Viewer Modal */}
      {createPortal(
        <AnimatePresence>
          {showOptionsMenu && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
              onClick={() => setShowOptionsMenu(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col ${
                  isLight 
                    ? "bg-white border-slate-200 text-slate-900" 
                    : "bg-slate-900 border-slate-800 text-white"
                }`}
              >
                {/* Modal Header */}
                <div className={`p-3.5 border-b flex items-center justify-between shrink-0 ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900 border-slate-800"
                }`}>
                  <h3 className="text-xs font-bold truncate max-w-xs">{mod.title}</h3>
                  <button
                    onClick={() => setShowOptionsMenu(false)}
                    className={`p-1 rounded-full transition ${
                      isLight ? "hover:bg-slate-200 text-slate-600" : "hover:bg-slate-800 text-slate-400"
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-3.5 overflow-y-auto">
                  
                  {/* 3D Model or Image Banner */}
                  {show3D && activeModelUrl ? (
                    <ThreeDViewer
                      modelUrl={activeModelUrl}
                      title={mod.title}
                      onClose={() => setShow3D(false)}
                    />
                  ) : (
                    <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-950 border border-slate-800">
                      <img
                        src={mod.imageUrl || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=800"}
                        alt={mod.title}
                        className="w-full h-full object-cover"
                      />
                      
                      {activeModelUrl && (
                        <button
                          onClick={() => setShow3D(true)}
                          className={`absolute bottom-2.5 right-2.5 px-3 py-1 rounded-lg text-xs font-bold backdrop-blur-md shadow flex items-center gap-1 ${
                            isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                          }`}
                        >
                          <Box className="w-3.5 h-3.5" />
                          <span>{t("view3D")}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Author Info */}
                  <div className={`flex items-center justify-between p-2.5 rounded-xl border ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/60 border-slate-800"
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <img
                        src={authorAvatar}
                        alt="Author Avatar"
                        className="w-8 h-8 rounded-lg object-cover bg-slate-300"
                      />
                      <div>
                        <h4 className="text-xs font-bold">{mod.authorName || "Creator"}</h4>
                        {mod.authorUsername && (
                          <p className="text-[10px] text-slate-400 font-mono">@{mod.authorUsername}</p>
                        )}
                      </div>
                    </div>

                    {mod.authorUsername && (
                      <Link
                        to={`/user/${mod.authorUsername}`}
                        onClick={() => setShowOptionsMenu(false)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                          isLight ? "bg-slate-200 text-slate-800" : "bg-slate-700 text-white"
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{t("profile")}</span>
                      </Link>
                    )}
                  </div>

                  {/* Description */}
                  <p className={`text-xs leading-relaxed p-2.5 rounded-xl border ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-700" : "bg-slate-950/50 border-slate-800 text-slate-300"
                  }`}>
                    {mod.description || t("noDescription")}
                  </p>

                  {/* Download Button or Form */}
                  {!showKeyInput ? (
                    <button
                      onClick={() => setShowKeyInput(true)}
                      className={`w-full py-2.5 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 ${
                        isLight ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-white text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      <DownloadCloud className="w-4 h-4" />
                      <span>{t("directDownload")}</span>
                    </button>
                  ) : (
                    <div className={`space-y-2 p-3 rounded-xl border ${
                      isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/80 border-slate-700"
                    }`}>
                      <input 
                        type="text" 
                        placeholder={t("enterKey")}
                        value={downloadKey}
                        onChange={(e) => {
                          setDownloadKey(e.target.value.toUpperCase());
                          setKeyError("");
                        }}
                        className={`w-full text-center text-sm font-mono tracking-widest rounded-lg border py-2 focus:outline-none ${
                          isLight 
                            ? "bg-white border-slate-300 text-slate-900" 
                            : "bg-slate-900 border-slate-700 text-white"
                        }`}
                      />
                      {keyError && <p className="text-xs text-red-500 text-center font-bold">{keyError}</p>}
                      <button
                        disabled={verifyingKey}
                        onClick={handleDownloadWithKey}
                        className={`w-full py-2 font-bold rounded-lg text-xs transition ${
                          isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                        }`}
                      >
                        {verifyingKey ? t("downloading") : t("download")}
                      </button>
                    </div>
                  )}

                  {/* Secondary Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button 
                      onClick={toggleFavorite} 
                      className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition ${
                        isLight ? "bg-slate-100 text-slate-800" : "bg-slate-800 text-white"
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-rose-500 text-rose-500" : ""}`} />
                      <span>{isFavorite ? t("inFavorites") : t("addToFavorites")}</span>
                    </button>

                    <button 
                      onClick={shareMod} 
                      className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition ${
                        isLight ? "bg-slate-100 text-slate-800" : "bg-slate-800 text-white"
                      }`}
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share className="w-3.5 h-3.5" />}
                      <span>{copied ? t("copied") : t("share")}</span>
                    </button>
                  </div>

                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
