import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { triggerHaptic } from "../lib/haptics";
import { ModCard } from "../components/ModCard";
import type { Mod } from "../types";
import { useSettings } from "../components/SettingsContext";
import { useLanguage } from "../components/LanguageContext";

export function Favorites() {
  const [mods, setMods] = useState<Mod[]>([]);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();
  const { t, themeMode } = useLanguage();
  const isLight = themeMode === "light";

  const [favIds, setFavIds] = useState<string[]>([]);

  const fetchFavs = () => {
    try {
      const favs = JSON.parse(localStorage.getItem('avmods_favorites') || '[]');
      setFavIds(favs);
    } catch {
      setFavIds([]);
    }
  };

  useEffect(() => {
    fetchFavs();
    window.addEventListener('favoritesChanged', fetchFavs);
    return () => window.removeEventListener('favoritesChanged', fetchFavs);
  }, []);

  useEffect(() => {
    fetch("/api/mods")
      .then((res) => res.json())
      .then((data) => {
        setMods(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch mods", err);
        setLoading(false);
      });
  }, []);

  const favoriteMods = mods.filter(m => favIds.includes(m.id));

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
      
      {/* Header */}
      <div className={`border rounded-2xl p-4 flex items-center justify-between ${
        isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
      }`}>
        <h1 className={`text-base font-bold flex items-center gap-2 ${
          isLight ? "text-slate-900" : "text-white"
        }`}>
          <Heart className="w-5 h-5 fill-current" />
          <span>{t("favoritesTitle")}</span>
        </h1>

        <span className={`px-2.5 py-0.5 font-bold text-xs rounded-lg ${
          isLight ? "bg-slate-100 text-slate-800" : "bg-slate-800 text-slate-200"
        }`}>
          {favoriteMods.length}
        </span>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2">
          <div className={`w-6 h-6 border-2 border-t-transparent rounded-full animate-spin ${
            isLight ? "border-slate-900" : "border-white"
          }`} />
        </div>
      ) : favoriteMods.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {favoriteMods.map((mod) => (
            <ModCard key={mod.id} mod={mod} settings={settings} />
          ))}
        </div>
      ) : (
        <div className={`text-center py-16 border rounded-2xl space-y-3 ${
          isLight ? "bg-white border-slate-200 text-slate-500" : "bg-slate-900 border-slate-800 text-slate-400"
        }`}>
          <Heart className="w-10 h-10 mx-auto opacity-40" />
          <h3 className="text-xs font-bold">{t("noFavorites")}</h3>
          <Link 
            to="/"
            onClick={() => triggerHaptic('light')}
            className={`inline-block px-4 py-2 font-bold text-xs rounded-xl transition ${
              isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
            }`}
          >
            <span>{t("browseMods")}</span>
          </Link>
        </div>
      )}

    </div>
  );
}
