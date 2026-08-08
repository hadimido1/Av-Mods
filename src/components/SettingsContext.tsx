import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface Settings {
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string;
  adminPasswords: string[];
  triggerPasswords: string[];
  pcBypassPasswords: string[];
  categoryOrder?: string[];
}

const defaultSettings: Settings = {
  primaryColor: "#ec4899",
  secondaryColor: "#8b5cf6",
  logoUrl: "",
  adminPasswords: ["admin123"],
  triggerPasswords: ["admin123"],
  pcBypassPasswords: ["pc1admin"],
  categoryOrder: []
};

const SettingsContext = createContext<{settings: Settings; refreshSettings: () => Promise<void>}>({
  settings: defaultSettings,
  refreshSettings: async () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      
      const root = document.documentElement;
      root.style.setProperty('--primary', data.primaryColor || '#ec4899');
      root.style.setProperty('--secondary', data.secondaryColor || '#8b5cf6');
      
      // Update Selection color and tap highlight based on primary
      root.style.setProperty('--primary-glow', `${data.primaryColor || '#ec4899'}66`);
      root.style.setProperty('--primary-faded', `${data.primaryColor || '#ec4899'}22`);
    } catch (e) {
      console.error("Failed to load settings", e);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
