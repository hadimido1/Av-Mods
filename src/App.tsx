import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Home } from "./pages/Home";
import { Admin } from "./pages/Admin";
import { Upload } from "./pages/Upload";
import { Favorites } from "./pages/Favorites";
import { CommunityPage } from "./pages/Community";
import { UserProfilePage } from "./pages/UserProfilePage";
import { KeyComboListener } from "./components/KeyComboListener";
import { SettingsProvider } from "./components/SettingsContext";
import { AuthProvider } from "./components/AuthContext";
import { ProfileSetupModal } from "./components/ProfileSetupModal";
import { DeviceGuard } from "./components/DeviceGuard";
import { ExitGuard } from "./components/ExitGuard";
import { LanguageProvider, useLanguage } from "./components/LanguageContext";
import { ScrollBounce } from "./components/ScrollBounce";

function AppContent() {
  const { themeMode } = useLanguage();

  return (
    <div className={`min-h-screen pt-16 pb-20 md:pb-10 w-full font-sans antialiased transition-colors duration-200 ${
      themeMode === "light" 
        ? "bg-slate-100 text-slate-900" 
        : "bg-slate-950 text-slate-100"
    }`}>
      <Navbar />
      <main id="main-content" className="min-h-screen relative z-10 w-full overflow-x-hidden">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/user/:username" element={<UserProfilePage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <SettingsProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollBounce />
            <KeyComboListener />
            <ExitGuard />
            <ProfileSetupModal />
            <DeviceGuard>
              <AppContent />
            </DeviceGuard>
          </BrowserRouter>
        </AuthProvider>
      </SettingsProvider>
    </LanguageProvider>
  );
}


