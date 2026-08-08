import React, { useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { AlertCircle, Loader2, X } from "lucide-react";
import { useOverlayLock } from "../hooks/useOverlayLock";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  useOverlayLock(isOpen);
  const { loginWithGoogle, loginWithGoogleRedirect } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      await loginWithGoogle();
      onClose();
    } catch (err: any) {
      console.error("Google login error:", err);
      const code = err?.code || "";
      if (code === "auth/unauthorized-domain") {
        setError(
          "النطاق غير مصرح به في Firebase. يرجى إضافة av-mods.vercel.app إلى قائمة (Authorized Domains) في Firebase Console -> Authentication -> Settings."
        );
      } else if (code === "auth/operation-not-allowed") {
        setError(
          "تسجيل الدخول عبر Google غير مفعّل في مشروع Firebase (av-mods). يرجى تفعيله من Firebase Console -> Authentication -> Sign-in method."
        );
      } else if (code === "auth/popup-blocked" || code === "auth/popup-closed-by-user") {
        setError("تم إغلاق النافذة المنبثقة أو حظرها. يمكنك المحاولة مجدداً أو استخدام الدخول عبر التوجيه المباشر.");
      } else {
        setError(`تعذر تسجيل الدخول (${code || "خطأ غير معروف"}). يرجى التأكد من إعدادات Google في Firebase Console.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLoginRedirect = async () => {
    try {
      setLoading(true);
      setError(null);
      await loginWithGoogleRedirect();
    } catch (err: any) {
      console.error("Google redirect login error:", err);
      setError("تعذر التوجيه لتسجيل الدخول. تحقق من إعدادات مشروع Firebase.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden relative animate-in fade-in zoom-in duration-150">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 left-3 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 flex flex-col items-center text-center">
          
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            تسجيل الدخول
          </h2>

          {error && (
            <div className="w-full mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-2xl flex items-start gap-2 text-right leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="w-full space-y-3 my-2">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3 px-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-2xl text-xs transition-all shadow-md flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-current" />
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>الدخول بحساب Google</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleGoogleLoginRedirect}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-2xl text-xs transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
            >
              <span>تسجيل الدخول عبر التوجيه المباشر (Redirect)</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
