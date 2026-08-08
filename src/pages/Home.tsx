import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Grid } from "lucide-react";
import { triggerHaptic } from "../lib/haptics";
import { ModCard } from "../components/ModCard";
import type { Mod } from "../types";
import { useSettings } from "../components/SettingsContext";
import { useLanguage } from "../components/LanguageContext";

export function Home() {
  const navigate = useNavigate();
  const [mods, setMods] = useState<Mod[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");
  const { settings } = useSettings();
  const { t, themeMode } = useLanguage();

  const isLight = themeMode === "light";

  const CATEGORIES = [
    { id: "ALL", name: t("all") },
    { id: "Vehicles", name: t("vehicles") },
    { id: "Peds", name: t("peds") },
    { id: "Weapons", name: t("weapons") },
    { id: "Scripts", name: t("scripts") },
    { id: "Graphics", name: t("graphics") },
    { id: "Maps", name: t("maps") },
  ];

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

  const filteredMods = mods.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.description.toLowerCase().includes(search.toLowerCase()) ||
      (m.authorName && m.authorName.toLowerCase().includes(search.toLowerCase())) ||
      (m.authorUsername && m.authorUsername.toLowerCase().includes(search.toLowerCase()));

    const catLower = m.category?.toLowerCase() || "";
    let matchesCategory = activeCategory === "ALL";

    if (!matchesCategory) {
      if (activeCategory === "Peds") {
        matchesCategory = catLower.includes("ped") || catLower.includes("character") || catLower.includes("شخصي") || catLower.includes("مجسم") || catLower.includes("skin");
      } else if (activeCategory === "Vehicles") {
        matchesCategory = catLower.includes("vehicle") || catLower.includes("car") || catLower.includes("سيار") || catLower.includes("مركب");
      } else if (activeCategory === "Weapons") {
        matchesCategory = catLower.includes("weapon") || catLower.includes("gun") || catLower.includes("سلاح") || catLower.includes("أسلح");
      } else if (activeCategory === "Scripts") {
        matchesCategory = catLower.includes("script") || catLower.includes("سكربت") || catLower.includes("برمج");
      } else if (activeCategory === "Graphics") {
        matchesCategory = catLower.includes("graphic") || catLower.includes("جرافيك") || catLower.includes("تأثير");
      } else if (activeCategory === "Maps") {
        matchesCategory = catLower.includes("map") || catLower.includes("خريط") || catLower.includes("مدن");
      } else {
        matchesCategory = catLower === activeCategory.toLowerCase();
      }
    }

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-5">
      
      {/* Search Header */}
      <div className={`border rounded-2xl p-4 shadow-sm ${
        isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
      }`}>
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            const passwords = Array.isArray(settings?.triggerPasswords) && settings.triggerPasswords.length > 0
              ? settings.triggerPasswords
              : ["admin123"];
            if (passwords.includes(search)) {
              navigate("/admin");
            }
          }}
        >
          <div className="relative">
            <Search className="absolute rtl:right-3.5 ltr:left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              value={search}
              onFocus={() => triggerHaptic('light')}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full border rounded-xl py-2 text-xs transition focus:outline-none ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 rtl:pr-10 rtl:pl-3 ltr:pl-10 ltr:pr-3"
                  : "bg-slate-800 border-slate-700 text-white placeholder-slate-500 rtl:pr-10 rtl:pl-3 ltr:pl-10 ltr:pr-3"
              }`}
            />
          </div>
        </form>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              triggerHaptic('light');
              setActiveCategory(cat.id);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${
              activeCategory === cat.id
                ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                : isLight
                  ? "bg-white border border-slate-200 text-slate-700"
                  : "bg-slate-900 border border-slate-800 text-slate-400"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Mods Grid */}
      <div className="space-y-3">
        <div className={`flex items-center justify-between border-b pb-2 ${
          isLight ? "border-slate-200" : "border-slate-800"
        }`}>
          <h2 className={`text-xs font-bold flex items-center gap-1.5 ${
            isLight ? "text-slate-900" : "text-white"
          }`}>
            <Grid className="w-4 h-4" />
            <span>{t("availableMods")} ({filteredMods.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <div className={`w-6 h-6 border-2 border-t-transparent rounded-full animate-spin ${
              isLight ? "border-slate-900" : "border-white"
            }`} />
          </div>
        ) : filteredMods.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMods.map((mod) => (
              <ModCard key={mod.id} mod={mod} settings={settings} />
            ))}
          </div>
        ) : (
          <div className={`text-center py-16 border rounded-2xl space-y-2 ${
            isLight ? "bg-white border-slate-200 text-slate-500" : "bg-slate-900 border-slate-800 text-slate-400"
          }`}>
            <Search className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-xs font-bold">{t("noModsFound")}</p>
          </div>
        )}
      </div>

    </div>
  );
}
