import React, { useEffect } from "react";
import { X, Globe, Check, Sun, Moon } from "lucide-react";
import { triggerHaptic } from "../lib/haptics";
import { useLanguage } from "./LanguageContext";
import { useOverlayLock } from "../hooks/useOverlayLock";

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UserSettingsModal({ isOpen, onClose }: UserSettingsModalProps) {
  useOverlayLock(isOpen);
  const { language, setLanguage, themeMode, setThemeMode, t } = useLanguage();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isLight = themeMode === "light";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className={`rounded-3xl max-w-sm w-full p-5 shadow-2xl space-y-5 relative overflow-hidden border ${
        isLight 
          ? "bg-white border-slate-200 text-slate-900" 
          : "bg-slate-900 border-slate-800 text-white"
      }`}>
        
        {/* Header */}
        <div className={`flex items-center justify-between border-b pb-3 ${isLight ? "border-slate-200" : "border-slate-800"}`}>
          <h2 className="text-sm font-bold">{t("appSettingsTitle")}</h2>
          <button
            onClick={() => {
              triggerHaptic("light");
              onClose();
            }}
            className={`p-1.5 rounded-xl transition ${
              isLight ? "hover:bg-slate-100 text-slate-500" : "hover:bg-slate-800 text-slate-400"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Mode Selector (Light vs Dark) */}
        <div className="space-y-2">
          <label className="text-xs font-bold">{t("themeModeLabel")}</label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                setThemeMode("light");
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                themeMode === "light"
                  ? isLight ? "border-slate-900 bg-slate-900 text-white" : "border-white bg-white text-slate-900"
                  : isLight 
                    ? "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                    : "border-slate-800 bg-slate-950/60 text-slate-400"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sun className="w-4 h-4" />
                <span>{t("lightTheme")}</span>
              </span>
              {themeMode === "light" && <Check className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("medium");
                setThemeMode("dark");
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                themeMode === "dark"
                  ? isLight ? "border-slate-900 bg-slate-900 text-white" : "border-white bg-white text-slate-900"
                  : isLight
                    ? "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                    : "border-slate-800 bg-slate-950/60 text-slate-400"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Moon className="w-4 h-4" />
                <span>{t("darkTheme")}</span>
              </span>
              {themeMode === "dark" && <Check className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Language Selector (AR / EN) */}
        <div className="space-y-2">
          <label className="text-xs font-bold flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            <span>{t("languageLabel")}</span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setLanguage("ar");
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                language === "ar"
                  ? isLight ? "border-slate-900 bg-slate-900 text-white" : "border-white bg-white text-slate-900"
                  : isLight
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-slate-800 bg-slate-950/60 text-slate-400"
              }`}
            >
              <span>العربية</span>
              {language === "ar" && <Check className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setLanguage("en");
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition ${
                language === "en"
                  ? isLight ? "border-slate-900 bg-slate-900 text-white" : "border-white bg-white text-slate-900"
                  : isLight
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-slate-800 bg-slate-950/60 text-slate-400"
              }`}
            >
              <span>English</span>
              {language === "en" && <Check className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Save & Close Button */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic("heavy");
            onClose();
          }}
          className={`w-full py-2.5 font-bold rounded-xl text-xs transition ${
            isLight ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-white text-slate-900 hover:bg-slate-100"
          }`}
        >
          {t("saveChanges")}
        </button>

      </div>
    </div>
  );
}
