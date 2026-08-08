import React, { useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { isUsernameAvailable } from "../lib/firebase";
import { compressImage } from "../lib/imageCompressor";
import { Check, AlertCircle, Loader2, AtSign, Upload, Image as ImageIcon } from "lucide-react";
import { useOverlayLock } from "../hooks/useOverlayLock";

export const ProfileSetupModal: React.FC = () => {
  const { user, profile, updateProfileData, needsProfileSetup } = useAuth();
  useOverlayLock(Boolean(needsProfileSetup && user));

  const [username, setUsername] = useState(profile?.username || "");
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || "");
  const [age, setAge] = useState<string>(profile?.age ? String(profile.age) : "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || user?.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.uid}`);
  const [coverURL, setCoverURL] = useState(profile?.coverURL || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80");

  const [saving, setSaving] = useState(false);
  const [compressingImage, setCompressingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (needsProfileSetup && user) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [needsProfileSetup, user]);

  const avatarPresets = [
    `https://api.dicebear.com/7.x/adventurer/svg?seed=${user?.uid || "1"}`,
    `https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${user?.uid || "2"}`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || "3"}`,
  ];

  const handleDeviceImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingImage(true);
      setError(null);
      const compressed = await compressImage(file, 800, 0.75);
      setPhotoURL(compressed);
    } catch (err: any) {
      setError(err?.message || "فشل رفع الصورة الشخصية");
    } finally {
      setCompressingImage(false);
    }
  };

  if (!needsProfileSetup || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim().toLowerCase().replace("@", "");
    if (!cleanUsername || cleanUsername.length < 3) {
      setError("اسم المستخدم يجب أن يتكون من 3 أحرف على الأقل.");
      return;
    }

    if (!displayName.trim()) {
      setError("يرجى إدخال اسم العرض.");
      return;
    }

    try {
      setSaving(true);
      const available = await isUsernameAvailable(cleanUsername, user.uid);
      if (!available) {
        setError("اسم المستخدم مأخوذ بالفعل، اختر اسم آخر.");
        setSaving(false);
        return;
      }

      await updateProfileData({
        username: cleanUsername,
        displayName: displayName.trim(),
        age: age ? parseInt(age) || age : "",
        bio: bio.trim(),
        photoURL,
        coverURL,
      });
    } catch (err: any) {
      console.error(err);
      setError("حدث خطأ أثناء حفظ الملف الشخصي");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
        
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white">إعداد الحساب</h2>
            <p className="text-xs text-slate-400 mt-0.5">أكمل معلومات ملفك الشخصي</p>
          </div>

          {error && (
            <div className="p-2.5 bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Profile Photo Section */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">الصورة الشخصية</label>
            <div className="flex items-center gap-3">
              <img
                src={photoURL}
                alt="Avatar preview"
                className="w-14 h-14 rounded-2xl object-cover border border-slate-700 bg-slate-800 shrink-0"
              />
              <div className="flex flex-col gap-1.5 flex-1">
                <label
                  htmlFor="setup-photo-upload"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  {compressingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>رفع صورة من الجهاز</span>
                </label>
                <input
                  id="setup-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleDeviceImageUpload}
                  className="hidden"
                />

                {user.photoURL && photoURL !== user.photoURL && (
                  <button
                    type="button"
                    onClick={() => setPhotoURL(user.photoURL || "")}
                    className="text-[10px] text-blue-400 hover:underline text-right"
                  >
                    استخدام صورة حساب Google
                  </button>
                )}
              </div>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[10px] text-slate-400">أو اختر رمزا:</span>
              {avatarPresets.map((preset, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setPhotoURL(preset)}
                  className={`w-8 h-8 rounded-lg p-0.5 border transition shrink-0 ${
                    photoURL === preset ? "border-blue-500 bg-blue-500/20" : "border-slate-700 bg-slate-800"
                  }`}
                >
                  <img src={preset} alt="preset" className="w-full h-full rounded object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">اسم المستخدم (@username)</label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Display Name & Age */}
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">الاسم الظاهر</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">العمر</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">النبذة</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={saving || compressingImage}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>حفظ والبدء</span>}
          </button>
        </form>
      </div>
    </div>
  );
};
