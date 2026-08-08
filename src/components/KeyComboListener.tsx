import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSettings } from "./SettingsContext";

export function KeyComboListener() {
  const navigate = useNavigate();
  const { settings } = useSettings();

  useEffect(() => {
    let keys = "";
    
    // Fallback if settings.triggerPasswords is undefined/empty
    const passwords = Array.isArray(settings.triggerPasswords) && settings.triggerPasswords.length > 0 
      ? settings.triggerPasswords 
      : ["admin123"];
    
    // Find the max length of passwords to bound the string size
    const maxLength = Math.max(...passwords.map(p => p.length));

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      keys += e.key;
      if (keys.length > maxLength) {
        keys = keys.slice(keys.length - maxLength);
      }
      
      const lowerKeys = keys.toLowerCase();
      // Check if typed string ends with any of the passwords
      for (const secret of passwords) {
        if (lowerKeys.endsWith(secret.toLowerCase())) {
          keys = "";
          navigate("/admin");
          return;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, settings.triggerPasswords]);

  return null;
}
