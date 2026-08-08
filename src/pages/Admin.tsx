import React, { useState, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  Reorder,
  useDragControls,
} from "motion/react";
import {
  Lock,
  Plus,
  Link as LinkIcon,
  Image as ImageIcon,
  Trash2,
  ShieldCheck,
  Gamepad2,
  FileText,
  Loader2,
  Tag,
  Edit2,
  X,
  DownloadCloud,
  CheckCircle,
  Clock,
  Settings,
  Palette,
  List,
  GripVertical,
  Upload,
  Check,
} from "lucide-react";
import type { Mod } from "../types";
import { useSettings } from "../components/SettingsContext";
import { useLanguage } from "../components/LanguageContext";
import { compressImage } from "../lib/imageCompressor";
import { triggerHaptic } from "../lib/haptics";
import { 
  getPendingVerificationRequests, 
  processVerificationRequest, 
  setDirectUserVerification 
} from "../lib/firebase";

function DraggableCategoryItem({
  item,
  onChange,
  onRemove,
  isLight,
}: {
  key?: string;
  item: { id: string; value: string };
  onChange: (val: string) => void;
  onRemove: () => void;
  isLight?: boolean;
}) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className={`flex gap-2 items-center relative rounded-xl p-1 z-10 mx-[-4px] px-[4px] ${
        isLight ? "bg-slate-100" : "bg-white/[0.02]"
      }`}
      style={{ touchAction: "none" }}
    >
      <div
        className={`flex-shrink-0 cursor-grab active:cursor-grabbing p-2 -ml-1 touch-none flex items-center justify-center transition-colors ${
          isLight ? "text-slate-400 hover:text-slate-700" : "text-white/30 hover:text-white/70"
        }`}
        onPointerDown={(e) => controls.start(e)}
      >
        <GripVertical className="w-5 h-5" />
      </div>
      <div className="relative flex-1">
        <List className={`absolute left-3.5 top-3.5 h-4 w-4 ${isLight ? "text-slate-400" : "text-white/30"}`} />
        <input
          type="text"
          value={item.value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="اسم القسم (مثال: Vehicles)"
          className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none transition-all ${
            isLight
              ? "bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
              : "bg-white/5 border-white/5 text-white placeholder-slate-500"
          }`}
        />
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 transition-all"
      >
        <X className="w-4 h-4" />
      </button>
    </Reorder.Item>
  );
}

export function Admin() {
  const { themeMode, t } = useLanguage();
  const isLight = themeMode === "light";

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState(
    sessionStorage.getItem("adminPass") || "",
  );
  const [loginError, setLoginError] = useState(false);

  const [mods, setMods] = useState<Mod[]>([]);
  const [pendingMods, setPendingMods] = useState<Mod[]>([]);
  const [downloadKeysList, setDownloadKeysList] = useState<any[]>([]);

  const { settings, refreshSettings } = useSettings();
  const [localSettings, setLocalSettings] = useState(settings);

  // Logo file upload state
  const [compressingLogo, setCompressingLogo] = useState(false);
  const [logoError, setLogoError] = useState("");

  // Mod preview image upload state
  const [compressingModImage, setCompressingModImage] = useState(false);

  const [localCategoryOrder, setLocalCategoryOrder] = useState<
    { id: string; value: string }[]
  >(() =>
    (settings.categoryOrder || []).map((cat) => ({
      id: Math.random().toString(36).slice(2),
      value: cat,
    })),
  );

  useEffect(() => {
    setLocalSettings(settings);
    setLocalCategoryOrder(
      (settings.categoryOrder || []).map((cat) => ({
        id: Math.random().toString(36).slice(2),
        value: cat,
      })),
    );
  }, [settings]);

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "published" | "pending" | "keys" | "verification" | "settings"
  >("pending");

  // Verification state
  const [verificationRequests, setVerificationRequests] = useState<any[]>([]);
  const [directVerifyInput, setDirectVerifyInput] = useState("");
  const [directVerifyStatus, setDirectVerifyStatus] = useState("");
  const [processingVerification, setProcessingVerification] = useState(false);

  const fetchVerificationRequests = async () => {
    try {
      const requests = await getPendingVerificationRequests();
      setVerificationRequests(requests);
    } catch (e) {
      console.error("Error fetching verification requests:", e);
    }
  };

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPendingEdit, setIsPendingEdit] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [mediafireUrl, setMediafireUrl] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (password && sessionStorage.getItem("adminPass") === password) {
      handleLogin(new Event("submit") as any, true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const qs = `?password=${encodeURIComponent(password)}`;
      const [modsRes, pendingRes, keysRes] = await Promise.all([
        fetch("/api/mods"),
        fetch(`/api/mods/pending${qs}`),
        fetch(`/api/keys${qs}`)
      ]);
      setMods(await modsRes.json());
      setPendingMods(await pendingRes.json());
      const keysData = await keysRes.json();
      setDownloadKeysList(Array.isArray(keysData) ? keysData : []);
      fetchVerificationRequests();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleProcessVerification = async (uid: string, approve: boolean) => {
    try {
      setProcessingVerification(true);
      await processVerificationRequest(uid, approve);
      fetchVerificationRequests();
      triggerHaptic("heavy");
    } catch (e) {
      console.error(e);
      alert("حدث خطأ أثناء معالجة الطلب");
    } finally {
      setProcessingVerification(false);
    }
  };

  const handleToggleDirectVerification = async (isVerified: boolean) => {
    if (!directVerifyInput.trim()) return;
    try {
      setProcessingVerification(true);
      setDirectVerifyStatus("");
      const res = await setDirectUserVerification(directVerifyInput, isVerified);
      if (res) {
        setDirectVerifyStatus(`تم ${isVerified ? "توثيق" : "إلغاء توثيق"} حساب ${res.displayName} (@${res.username}) بنجاح!`);
        setDirectVerifyInput("");
        triggerHaptic("heavy");
      } else {
        setDirectVerifyStatus("لم يتم العثور على أي حساب بهذا اسم المستخدم أو الـ UID.");
      }
    } catch (e) {
      console.error(e);
      setDirectVerifyStatus("حدث خطأ أثناء التعديل.");
    } finally {
      setProcessingVerification(false);
    }
  };

  const handleGenerateKey = async () => {
    try {
      const res = await fetch(`/api/keys/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteKey = async (id: string) => {
    try {
      const res = await fetch(`/api/keys/${id}?password=${encodeURIComponent(password)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e: React.FormEvent, skipSetSession = false) => {
    e?.preventDefault();
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setIsAuthenticated(true);
        setLoginError(false);
        if (!skipSetSession) sessionStorage.setItem("adminPass", password);
      } else {
        setLoginError(true);
        sessionStorage.removeItem("adminPass");
      }
    } catch (err) {
      setLoginError(true);
    }
  };

  const handleDeleteMod = async (id: string, isPending: boolean = false) => {
    try {
      const url = isPending ? `/api/mods/pending/${id}` : `/api/mods/${id}`;
      const res = await fetch(
        `${url}?password=${encodeURIComponent(password)}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditInit = (mod: Mod, isPending: boolean = false) => {
    setEditingId(mod.id);
    setIsPendingEdit(isPending);
    setTitle(mod.title);
    setDescription(mod.description);
    setImageUrl(mod.imageUrl);
    setMediafireUrl(mod.mediafireUrl);
    setCategory(mod.category || "");
    triggerHaptic();
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setIsPendingEdit(false);
    setTitle("");
    setDescription("");
    setImageUrl("");
    setMediafireUrl("");
    setCategory("");
    triggerHaptic();
  };

  const handleSubmitMod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !mediafireUrl) return;

    setIsSubmitting(true);
    try {
      let url = "/api/mods";
      let method = "POST";

      if (editingId) {
        url = isPendingEdit
          ? `/api/mods/pending/${editingId}/approve`
          : `/api/mods/${editingId}`;
        method = isPendingEdit ? "POST" : "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          imageUrl,
          mediafireUrl,
          category,
          password,
        }),
      });

      if (res.ok) {
        handleCancelEdit();
        fetchData();
        if (isPendingEdit) setActiveTab("published");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedSuccess, setSettingsSavedSuccess] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      setSettingsSavedSuccess(false);
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...localSettings, password }),
      });
      if (res.ok) {
        await refreshSettings();
        setSettingsSavedSuccess(true);
        setTimeout(() => setSettingsSavedSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert("فشل حفظ الإعدادات: " + (errData.error || "خطأ غير معروف"));
      }
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء الاتصال بالنظام");
    } finally {
      setSavingSettings(false);
    }
  };

  // Logo file upload handler
  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingLogo(true);
      setLogoError("");
      const compressed = await compressImage(file, 800, 0.85);
      setLocalSettings((prev) => ({ ...prev, logoUrl: compressed }));
    } catch (err: any) {
      setLogoError(err?.message || "فشل تحميل صورة اللوجو");
    } finally {
      setCompressingLogo(false);
    }
  };

  // Mod image file upload handler
  const handleModImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingModImage(true);
      const compressed = await compressImage(file, 1000, 0.75);
      setImageUrl(compressed);
    } catch (err: any) {
      console.error(err);
    } finally {
      setCompressingModImage(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className={`w-full max-w-sm rounded-[2rem] border p-8 shadow-2xl backdrop-blur-2xl relative overflow-hidden ${
            isLight
              ? "bg-white/90 border-slate-200 text-slate-900 shadow-slate-200/50"
              : "bg-white/[0.03] border-white/10 text-white"
          }`}
        >
          <div className={`absolute inset-0 z-0 rounded-[2rem] ${
            isLight ? "bg-white/80 backdrop-blur-3xl" : "bg-[#1c1c1e]/60 backdrop-blur-3xl"
          }`} />
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30">
              <Lock className="h-8 w-8 text-blue-500" />
            </div>
            <h2 className={`mb-2 font-bold text-xl ${isLight ? "text-slate-900" : "text-white"}`}>
              {t("adminPanel")}
            </h2>
            <p className={`mb-8 text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              {t("adminPasswordDesc")}
            </p>

            <form onSubmit={handleLogin} className="w-full space-y-4">
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("passwordPlaceholder")}
                  className={`w-full rounded-2xl border py-3.5 px-4 text-xs outline-none transition text-center font-bold focus:border-blue-500 ${
                    isLight
                      ? "bg-slate-100 border-slate-300 text-slate-900 placeholder-slate-400"
                      : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                  }`}
                />
              </div>
              {loginError && (
                <p className="text-xs text-red-500 font-bold text-center">
                  {t("incorrectPassword")}
                </p>
              )}
              <button
                type="submit"
                onClick={triggerHaptic}
                className="w-full rounded-2xl bg-blue-600 hover:bg-blue-500 py-3.5 text-xs font-bold text-white transition shadow-lg shadow-blue-600/30"
              >
                {t("login")}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl w-full px-4 pt-6 pb-20">
      <div className={`mb-6 pb-4 border-b flex flex-col gap-3 ${
        isLight ? "border-slate-200" : "border-slate-800"
      }`}>
        <h1 className={`text-2xl font-black ${isLight ? "text-slate-900" : "text-white"}`}>
          {t("adminDashboard")}
        </h1>
        <div className={`flex gap-1.5 p-1.5 border rounded-2xl ${
          isLight ? "bg-slate-100 border-slate-200" : "bg-slate-900 border-slate-800"
        }`}>
          <button
            onClick={() => {
              setActiveTab("pending");
              triggerHaptic();
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "pending"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" : "text-slate-400 hover:text-white"
            }`}
          >
            {t("pendingMods")} ({pendingMods.length})
          </button>
          <button
            onClick={() => {
              setActiveTab("published");
              triggerHaptic();
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "published"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" : "text-slate-400 hover:text-white"
            }`}
          >
            {t("publishedMods")}
          </button>
          <button
            onClick={() => {
              setActiveTab("keys");
              triggerHaptic();
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "keys"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" : "text-slate-400 hover:text-white"
            }`}
          >
            {t("downloadKeys")}
          </button>
          <button
            onClick={() => {
              setActiveTab("verification");
              fetchVerificationRequests();
              triggerHaptic();
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
              activeTab === "verification"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" : "text-slate-400 hover:text-white"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>التوثيق ({verificationRequests.length})</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("settings");
              triggerHaptic();
            }}
            className={`rounded-xl px-3 py-2 transition ${
              activeTab === "settings"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60" : "text-slate-400 hover:text-white"
            }`}
          >
            <Settings className="w-4 h-4 mx-auto" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {(editingId || activeTab === "published") && (
          <div className={`rounded-3xl border p-5 backdrop-blur-xl ${
            isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.02] border-white/5"
          }`}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className={`flex items-center gap-2 font-heading text-lg font-bold ${
                isLight ? "text-slate-900" : "text-white"
              }`}>
                {editingId ? (
                  <Edit2
                    className="h-5 w-5 text-blue-500"
                  />
                ) : (
                  <Plus
                    className="h-5 w-5 text-blue-500"
                  />
                )}
                {editingId
                  ? isPendingEdit
                    ? t("approve") + " " + t("mod")
                    : t("edit") + " " + t("mod")
                  : t("uploadNewMod")}
              </h2>
              {editingId && (
                <button
                  onClick={handleCancelEdit}
                  className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                    isLight ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <X className="h-3.5 w-3.5" /> {t("cancel")}
                </button>
              )}
            </div>
            <form onSubmit={handleSubmitMod} className="space-y-4">
              <div className="space-y-1.5">
                <label className={`text-[10px] font-bold uppercase tracking-wider pl-1 ${
                  isLight ? "text-slate-600" : "text-white/40"
                }`}>
                  {t("modTitle")}
                </label>
                <div className="relative">
                  <Gamepad2 className={`absolute left-3.5 top-3.5 h-5 w-5 ${
                    isLight ? "text-slate-400" : "text-white/30"
                  }`} />
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t("modTitlePlaceholder")}
                    className={`w-full rounded-2xl border py-3 pl-11 pr-4 text-sm focus:outline-none transition-all ${
                      isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                        : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`text-[10px] font-bold uppercase tracking-wider pl-1 ${
                  isLight ? "text-slate-600" : "text-white/40"
                }`}>
                  {t("category")}
                </label>
                <div className="relative">
                  <Tag className={`absolute left-3.5 top-3.5 h-5 w-5 ${
                    isLight ? "text-slate-400" : "text-white/30"
                  }`} />
                  <input
                    list="categories"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder={t("selectCategoryPlaceholder")}
                    className={`w-full rounded-2xl border py-3 pl-11 pr-4 text-sm focus:outline-none transition-all ${
                      isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                        : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`text-[10px] font-bold uppercase tracking-wider pl-1 ${
                  isLight ? "text-slate-600" : "text-white/40"
                }`}>
                  {t("description")}
                </label>
                <div className="relative">
                  <FileText className={`absolute left-3.5 top-3.5 h-5 w-5 ${
                    isLight ? "text-slate-400" : "text-white/30"
                  }`} />
                  <textarea
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder={t("descriptionPlaceholder")}
                    className={`w-full rounded-2xl border py-3 pl-11 pr-4 text-sm focus:outline-none transition-all resize-none ${
                      isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                        : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                    }`}
                  />
                </div>
              </div>

              {/* Mod Preview Image with File Upload Support */}
              <div className="space-y-1.5">
                <label className={`text-[10px] font-bold uppercase tracking-wider pl-1 ${
                  isLight ? "text-slate-600" : "text-white/40"
                }`}>
                  {t("modImage")}
                </label>
                <div className="space-y-2">
                  {imageUrl && (
                    <div className="relative rounded-xl overflow-hidden max-h-32 border border-slate-200 dark:border-slate-800 bg-black/10 w-fit">
                      <img src={imageUrl} alt="Mod preview" className="h-28 object-cover rounded-xl" />
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="absolute top-1.5 right-1.5 p-1 bg-black/70 text-white rounded-full hover:bg-red-600 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="admin-mod-image-upload"
                      className={`cursor-pointer px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                        isLight
                          ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                          : "bg-white/10 hover:bg-white/20 border-white/10 text-white"
                      }`}
                    >
                      {compressingModImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{t("uploadImageFromDevice")}</span>
                    </label>
                    <input
                      id="admin-mod-image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleModImageFileSelect}
                      className="hidden"
                    />

                    <span className={`text-[11px] ${isLight ? "text-slate-400" : "text-white/40"}`}>{t("orUrl")}:</span>

                    <div className="relative flex-1 min-w-[180px]">
                      <ImageIcon className={`absolute left-3.5 top-3.5 h-4 w-4 ${
                        isLight ? "text-slate-400" : "text-white/30"
                      }`} />
                      <input
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://..."
                        className={`w-full rounded-2xl border py-2.5 pl-10 pr-4 text-xs focus:outline-none transition-all ${
                          isLight
                            ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                            : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`text-[10px] font-bold uppercase tracking-wider pl-1 ${
                  isLight ? "text-slate-600" : "text-white/40"
                }`}>
                  {t("mediafireUrl")}
                </label>
                <div className="relative">
                  <LinkIcon className={`absolute left-3.5 top-3.5 h-5 w-5 ${
                    isLight ? "text-slate-400" : "text-white/30"
                  }`} />
                  <input
                    required
                    value={mediafireUrl}
                    onChange={(e) => setMediafireUrl(e.target.value)}
                    type="url"
                    placeholder="https://www.mediafire.com/file/..."
                    className={`w-full rounded-2xl border py-3 pl-11 pr-4 text-sm focus:outline-none transition-all ${
                      isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                        : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                    }`}
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                {editingId && mediafireUrl && (
                  <a
                    href={mediafireUrl}
                    onClick={triggerHaptic}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-3.5 text-[15px] font-semibold transition-all active:scale-[0.98] ${
                      isLight ? "bg-slate-200 text-slate-800 hover:bg-slate-300" : "bg-[#2c2c2e] text-white"
                    }`}
                  >
                    <DownloadCloud className="h-4 w-4" /> {t("tryMod")}
                  </a>
                )}
                <button
                  type="submit"
                  onClick={triggerHaptic}
                  disabled={isSubmitting || compressingModImage}
                  className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-blue-600 hover:bg-blue-500 px-4 py-3.5 text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : editingId ? (
                    isPendingEdit ? (
                      t("approveAndPublish")
                    ) : (
                      t("saveChanges")
                    )
                  ) : (
                    t("publishMod")
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Site Settings Tab */}
        {activeTab === "settings" && !editingId && (
          <div className={`rounded-3xl border p-5 ${
            isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.02] border-white/5"
          }`}>
            <h2 className={`mb-4 font-heading text-lg font-bold flex items-center gap-2 ${
              isLight ? "text-slate-900" : "text-white"
            }`}>
              <Palette className="w-5 h-5 text-blue-500" />
              {t("siteSettings")}
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              
              {/* App Logo Section (Supports Device File Upload & URL) */}
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${
                  isLight ? "text-slate-700" : "text-white/70"
                }`}>
                  {t("appLogo")}
                </label>
                <div className="space-y-2.5">
                  {/* Current Logo Preview */}
                  {localSettings.logoUrl && (
                    <div className={`flex items-center gap-3 p-2.5 rounded-2xl border w-fit ${
                      isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900/60 border-slate-800"
                    }`}>
                      <img
                        src={localSettings.logoUrl}
                        alt="Site Logo"
                        className="h-12 w-auto max-w-[180px] object-contain rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => setLocalSettings({ ...localSettings, logoUrl: "" })}
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-xl transition"
                        title={t("removeLogo")}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Device Upload Button */}
                    <label
                      htmlFor="admin-logo-upload"
                      className={`cursor-pointer px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                        isLight
                          ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                          : "bg-white/10 hover:bg-white/20 border-white/10 text-white"
                      }`}
                    >
                      {compressingLogo ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>{t("uploadLogoFromDevice")}</span>
                    </label>
                    <input
                      id="admin-logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileSelect}
                      className="hidden"
                    />

                    <span className={`text-xs ${isLight ? "text-slate-400" : "text-white/40"}`}>{t("orUrl")}:</span>

                    {/* URL Input */}
                    <div className="relative flex-1 min-w-[200px]">
                      <ImageIcon className={`absolute left-3.5 top-3.5 h-4 w-4 ${
                        isLight ? "text-slate-400" : "text-white/30"
                      }`} />
                      <input
                        type="text"
                        value={localSettings.logoUrl || ""}
                        onChange={(e) =>
                          setLocalSettings({
                            ...localSettings,
                            logoUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-xs focus:outline-none transition-all ${
                          isLight
                            ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                            : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                        }`}
                      />
                    </div>
                  </div>
                  {logoError && (
                    <p className="text-xs text-red-500 font-bold">{logoError}</p>
                  )}
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${
                  isLight ? "text-slate-700" : "text-white/70"
                }`}>
                  اللون الرئيسي
                </label>
                <input
                  type="color"
                  value={localSettings.primaryColor || "#ec4899"}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      primaryColor: e.target.value,
                    })
                  }
                  className="w-full h-12 rounded-xl cursor-pointer"
                />
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${
                  isLight ? "text-slate-700" : "text-white/70"
                }`}>
                  اللون الثانوي
                </label>
                <input
                  type="color"
                  value={localSettings.secondaryColor || "#8b5cf6"}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      secondaryColor: e.target.value,
                    })
                  }
                  className="w-full h-12 rounded-xl cursor-pointer"
                />
              </div>

              <div className={`h-px w-full my-4 ${isLight ? "bg-slate-200" : "bg-white/5"}`} />

              {[
                {
                  title: "ترتيب الأقسام",
                  desc: "ترتيب ظهور الأقسام في الصفحة الرئيسية من الأعلى للأسفل.",
                  key: "categoryOrder" as const,
                },
                {
                  title: "كلمات سر دخول الأدمن",
                  desc: "تُستخدم للوصول إلى لوحة التحكم.",
                  key: "adminPasswords" as const,
                },
                {
                  title: "كلمات تفعيل زر الأدمن المخفي",
                  desc: "كلمات كتابتها في أي مكان تظهر خيار الأدمن.",
                  key: "triggerPasswords" as const,
                },
                {
                  title: "أوامر تخطي شاشة منع الكمبيوتر",
                  desc: "كلمات تتخطى شاشة منع أجهزة الكمبيوتر.",
                  key: "pcBypassPasswords" as const,
                },
              ].map((group) => (
                <div
                  key={group.key}
                  className={`space-y-3 p-4 rounded-2xl border ${
                    isLight ? "bg-slate-50/80 border-slate-200" : "bg-white/[0.02] border-white/5"
                  }`}
                >
                  <div>
                    <label className={`block text-xs font-bold mb-0.5 ${
                      isLight ? "text-slate-900" : "text-white/70"
                    }`}>
                      {group.title}
                    </label>
                    <p className={`text-[10px] leading-snug ${
                      isLight ? "text-slate-500" : "text-white/40"
                    }`}>
                      {group.desc}
                    </p>
                  </div>

                  {group.key === "categoryOrder" ? (
                    <Reorder.Group
                      axis="y"
                      values={localCategoryOrder}
                      onReorder={(newOrder) => {
                        setLocalCategoryOrder(newOrder);
                        setLocalSettings({
                          ...localSettings,
                          categoryOrder: newOrder.map((c) => c.value),
                        });
                      }}
                      className="space-y-2"
                    >
                      {localCategoryOrder.map((cat, idx) => (
                        <DraggableCategoryItem
                          key={cat.id}
                          item={cat}
                          isLight={isLight}
                          onChange={(newVal) => {
                            const newLocal = [...localCategoryOrder];
                            newLocal[idx].value = newVal;
                            setLocalCategoryOrder(newLocal);
                            setLocalSettings({
                              ...localSettings,
                              categoryOrder: newLocal.map((c) => c.value),
                            });
                          }}
                          onRemove={() => {
                            const newLocal = [...localCategoryOrder];
                            newLocal.splice(idx, 1);
                            setLocalCategoryOrder(newLocal);
                            setLocalSettings({
                              ...localSettings,
                              categoryOrder: newLocal.map((c) => c.value),
                            });
                          }}
                        />
                      ))}
                    </Reorder.Group>
                  ) : (
                    <div className="space-y-2">
                      {(localSettings[group.key] || []).map((pwd, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <div className="relative flex-1">
                            <Lock className={`absolute left-3.5 top-3.5 h-4 w-4 ${
                              isLight ? "text-slate-400" : "text-white/30"
                            }`} />
                            <input
                              type="text"
                              value={pwd}
                              onChange={(e) => {
                                const arr = [
                                  ...(localSettings[group.key] || []),
                                ];
                                arr[idx] = e.target.value;
                                setLocalSettings({
                                  ...localSettings,
                                  [group.key]: arr,
                                });
                              }}
                              placeholder="اكتب كلمة سر آمنة..."
                              className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none transition-all ${
                                isLight
                                  ? "bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
                                  : "bg-white/5 border-white/5 text-white placeholder-slate-500"
                              }`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const arr = [...(localSettings[group.key] || [])];
                              arr.splice(idx, 1);
                              setLocalSettings({
                                ...localSettings,
                                [group.key]: arr,
                              });
                            }}
                            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 transition-all"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (group.key === "categoryOrder") {
                        const newLocal = [
                          ...localCategoryOrder,
                          { id: Math.random().toString(36).slice(2), value: "" },
                        ];
                        setLocalCategoryOrder(newLocal);
                        setLocalSettings({
                          ...localSettings,
                          categoryOrder: newLocal.map((c) => c.value),
                        });
                      } else {
                        setLocalSettings({
                          ...localSettings,
                          [group.key]: [...(localSettings[group.key] || []), ""],
                        });
                      }
                    }}
                    className={`flex items-center gap-1.5 text-xs font-bold transition-colors py-1 ${
                      isLight ? "text-slate-600 hover:text-slate-900" : "text-white/50 hover:text-white"
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" /> إضافة عنصر جديد
                  </button>
                </div>
              ))}

              <div className={`h-px w-full my-4 ${isLight ? "bg-slate-200" : "bg-white/5"}`} />

              <button
                type="submit"
                disabled={savingSettings || compressingLogo}
                onClick={triggerHaptic}
                className={`w-full rounded-[14px] py-3 text-[16px] font-semibold text-white active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 ${
                  settingsSavedSuccess ? "bg-green-600 hover:bg-green-500" : "bg-blue-600 hover:bg-blue-500"
                }`}
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>جاري حفظ الإعدادات...</span>
                  </>
                ) : settingsSavedSuccess ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>تم حفظ الإعدادات بنجاح!</span>
                  </>
                ) : (
                  <span>{t("saveChanges")}</span>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Verification Tab */}
        {activeTab === "verification" && (
          <div className="space-y-6 pb-safe">
            {/* Direct Verification Search Box */}
            <div className={`rounded-3xl border p-5 backdrop-blur-xl ${
              isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.02] border-white/5"
            }`}>
              <h3 className={`flex items-center gap-2 text-sm font-bold mb-3 ${
                isLight ? "text-slate-900" : "text-white"
              }`}>
                <ShieldCheck className="w-4 h-4 text-blue-500" />
                <span>توثيق حساب مباشر (بالاسم أو UID)</span>
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                يمكنك توثيق أو إلغاء توثيق أي حساب مباشرة عن طريق كتابة يوزر الحساب (مثل john) أو معرّف UID.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={directVerifyInput}
                  onChange={(e) => setDirectVerifyInput(e.target.value)}
                  placeholder="أدخل اسم المستخدم أو UID..."
                  className={`flex-1 rounded-2xl border px-4 py-2.5 text-xs focus:outline-none ${
                    isLight 
                      ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500" 
                      : "bg-white/5 border-white/10 text-white placeholder-slate-500"
                  }`}
                />
                <button
                  type="button"
                  disabled={processingVerification || !directVerifyInput.trim()}
                  onClick={() => handleToggleDirectVerification(true)}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-1.5 shrink-0"
                >
                  {processingVerification ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  <span>توثيق الحساب فوراً</span>
                </button>
                <button
                  type="button"
                  disabled={processingVerification || !directVerifyInput.trim()}
                  onClick={() => handleToggleDirectVerification(false)}
                  className="px-4 py-2.5 bg-red-600/10 text-red-500 hover:bg-red-600/20 font-bold text-xs rounded-2xl transition flex items-center justify-center gap-1.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إلغاء التوثيق</span>
                </button>
              </div>

              {directVerifyStatus && (
                <p className="mt-3 text-xs font-bold text-blue-400 bg-blue-500/10 p-2.5 rounded-xl border border-blue-500/20">
                  {directVerifyStatus}
                </p>
              )}
            </div>

            {/* Pending Requests List */}
            <div className={`rounded-3xl border p-5 backdrop-blur-xl ${
              isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.02] border-white/5"
            }`}>
              <h3 className={`flex items-center gap-2 text-sm font-bold mb-4 ${
                isLight ? "text-slate-900" : "text-white"
              }`}>
                <Clock className="w-4 h-4 text-amber-500" />
                <span>طلبات التوثيق المقدمة ({verificationRequests.length})</span>
              </h3>

              {verificationRequests.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-8 text-center text-xs font-medium ${
                  isLight ? "bg-slate-50 border-slate-200 text-slate-500" : "bg-white/[0.02] border-white/5 text-white/30"
                }`}>
                  لا توجد طلبات توثيق معلقة حالياً.
                </div>
              ) : (
                <div className="space-y-3">
                  {verificationRequests.map((req) => (
                    <div
                      key={req.id}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border ${
                        isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={req.photoURL}
                          alt={req.displayName}
                          className="w-12 h-12 rounded-full object-cover shrink-0 border border-slate-700 bg-slate-800"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold truncate">{req.displayName}</h4>
                          <p className="text-[10px] text-slate-400 font-mono">@{req.username}</p>
                          <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400">
                            <span>👥 المتابعون: <strong className="text-white font-bold">{req.followersCount}</strong></span>
                            <span>📦 المودات: <strong className="text-white font-bold">{req.modsCount}</strong></span>
                            <span>📝 المنشورات: <strong className="text-white font-bold">{req.postsCount}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                        <button
                          disabled={processingVerification}
                          onClick={() => handleProcessVerification(req.uid, true)}
                          className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1 shadow-md shadow-blue-600/20"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>قبول التوثيق</span>
                        </button>
                        <button
                          disabled={processingVerification}
                          onClick={() => handleProcessVerification(req.uid, false)}
                          className="flex-1 sm:flex-none px-3 py-2 bg-red-600/10 text-red-500 hover:bg-red-600/20 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pending Mods Tab */}
        {activeTab === "pending" && !editingId && (
          <div className="space-y-3 pb-safe">
            {loading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
              </div>
            ) : pendingMods.length === 0 ? (
              <div className={`rounded-3xl border border-dashed p-8 text-center text-sm font-medium ${
                isLight ? "bg-white border-slate-200 text-slate-500" : "bg-white/[0.02] border-white/5 text-white/30"
              }`}>
                لا توجد مودات بانتظار المراجعة حالياً.
              </div>
            ) : (
              pendingMods.map((mod) => (
                <motion.div
                  key={mod.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${
                    isLight ? "bg-amber-50 border-amber-200" : "bg-amber-500/5 border-amber-500/20"
                  }`}
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-white/5 relative">
                    {mod.imageUrl ? (
                      <img
                        src={mod.imageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-slate-400 dark:text-white/20 m-auto mt-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <h4 className={`truncate font-bold text-[13px] leading-tight ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {mod.title}
                    </h4>
                    <span className="flex flex-col text-[10px] font-medium leading-tight text-slate-500 dark:text-white/50">
                      <span>
                        {new Date(mod.createdAt).toLocaleDateString()}
                      </span>
                      {mod.uploaderEmail && (
                        <span className="truncate text-amber-600 dark:text-amber-500/80 font-bold">
                          بواسطة: {mod.uploaderEmail}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      onClick={() => {
                        triggerHaptic();
                        handleEditInit(mod, true);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-blue-600/20 text-blue-600 active:scale-90 transition-transform"
                      title="اعتماد"
                    >
                      <CheckCircle className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => {
                        triggerHaptic();
                        handleDeleteMod(mod.id, true);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-red-500/20 text-red-500 active:scale-90 transition-transform"
                      title="رفض وحذف"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Published Mods Tab */}
        {activeTab === "published" && !editingId && (
          <div className="space-y-3 pb-safe">
            {loading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
              </div>
            ) : mods.length === 0 ? (
              <div className={`rounded-3xl border border-dashed p-8 text-center text-sm font-medium ${
                isLight ? "bg-white border-slate-200 text-slate-500" : "bg-white/[0.02] border-white/5 text-white/30"
              }`}>
                لا توجد مودات منشورة حتى الآن.
              </div>
            ) : (
              mods.map((mod) => (
                <motion.div
                  key={mod.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${
                    isLight ? "bg-white border-slate-200 shadow-xs" : "bg-white/[0.03] border-white/5"
                  }`}
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-white/5 relative">
                    {mod.imageUrl ? (
                      <img
                        src={mod.imageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-slate-400 dark:text-white/20 m-auto mt-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <h4 className={`truncate font-bold text-[13px] leading-tight ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {mod.title}
                    </h4>
                    <span className={`flex flex-col text-[10px] font-medium leading-tight ${
                      isLight ? "text-slate-500" : "text-white/30"
                    }`}>
                      <span>
                        {new Date(mod.createdAt).toLocaleDateString()}
                      </span>
                      {mod.uploaderEmail && (
                        <span className={`truncate ${isLight ? "text-slate-600" : "text-white/40"}`}>
                          بواسطة: {mod.uploaderEmail}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      onClick={() => {
                        triggerHaptic();
                        handleEditInit(mod);
                      }}
                      className={`flex h-8 w-8 items-center justify-center rounded-[10px] transition-transform active:scale-90 ${
                        isLight ? "bg-slate-100 text-slate-800 hover:bg-slate-200" : "bg-[#2c2c2e] text-white"
                      }`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        triggerHaptic();
                        handleDeleteMod(mod.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-red-500/20 text-red-500 active:scale-90 transition-transform"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Download Keys Tab */}
        {activeTab === "keys" && !editingId && (
          <div className="space-y-4 pb-safe">
            <div className="flex items-center justify-between">
              <h2 className={`font-heading text-lg font-bold ${
                isLight ? "text-slate-900" : "text-white"
              }`}>
                مفاتيح التنزيل
              </h2>
              <button
                onClick={handleGenerateKey}
                className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-[13px] font-bold text-white active:scale-95 transition-transform shadow-md"
              >
                <Plus className="h-4 w-4" /> توليد مفتاح
              </button>
            </div>
            {loading ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
              </div>
            ) : downloadKeysList.length === 0 ? (
              <div className={`rounded-3xl border border-dashed p-8 text-center text-sm font-medium ${
                isLight ? "bg-white border-slate-200 text-slate-500" : "bg-white/[0.02] border-white/5 text-white/30"
              }`}>
                لا توجد مفاتيح مُنشأة حتى الآن. انقر على "توليد مفتاح".
              </div>
            ) : (
              <div className="space-y-2">
                {downloadKeysList.map((k) => (
                  <div key={k.id} className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                    isLight ? "bg-white border-slate-200 shadow-xs" : "bg-white/[0.03] border-white/5"
                  }`}>
                    <div className="flex flex-col">
                      <span className="font-mono text-[16px] font-bold tracking-widest text-blue-600">{k.id}</span>
                      <span className={`text-[10px] font-medium ${
                        isLight ? "text-slate-500" : "text-white/40"
                      }`}>أنشئ في: {new Date(k.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {k.isUsed ? (
                        <span className="text-[11px] font-bold text-red-500 uppercase px-2 py-1 bg-red-500/10 rounded-md">مُستخدم</span>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-500 uppercase px-2 py-1 bg-emerald-500/10 rounded-md">صالح</span>
                      )}
                      <button
                        onClick={() => handleDeleteKey(k.id)}
                        className={`flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors active:scale-90 ${
                          isLight ? "bg-slate-100 text-slate-500 hover:bg-red-500/20 hover:text-red-500" : "bg-white/5 text-white/50 hover:bg-red-500/20 hover:text-red-500"
                        }`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
