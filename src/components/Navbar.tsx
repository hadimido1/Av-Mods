import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  Home, 
  Users, 
  Heart, 
  User as UserIcon, 
  LogIn, 
  Upload, 
  LogOut,
  Sliders,
  Box,
  Bell,
  MessageCircle
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { LoginModal } from "./LoginModal";
import { UserSettingsModal } from "./UserSettingsModal";
import { NotificationsModal } from "./NotificationsModal";
import { ChatModal } from "./ChatModal";
import { getNotifications, getUserChats } from "../lib/firebase";
import { triggerHaptic } from "../lib/haptics";
import { useLanguage } from "./LanguageContext";
import { useSettings } from "./SettingsContext";
import { useOverlayLock } from "../hooks/useOverlayLock";

export function Navbar() {
  const location = useLocation();
  const { user, profile, logout } = useAuth();
  const { t, themeMode, language } = useLanguage();
  const { settings } = useSettings();

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [hasUnreadChats, setHasUnreadChats] = useState(false);

  // Lock overlay state when any Navbar modal is open
  const isAnyModalOpen = loginModalOpen || settingsModalOpen || notificationsOpen || chatOpen;
  useOverlayLock(isAnyModalOpen);

  const isLight = themeMode === "light";

  // Fetch unread notifications count and messages periodically
  useEffect(() => {
    if (user) {
      loadUnreadCount();
      const interval = setInterval(loadUnreadCount, 20000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const loadUnreadCount = async () => {
    if (!user) return;
    try {
      const notifs = await getNotifications(user.uid);
      const lastReadNotifs = Number(localStorage.getItem(`notifs_read_${user.uid}`) || "0");
      const unread = notifs.filter((n) => !n.read && n.createdAt > lastReadNotifs).length;
      setUnreadNotifsCount(unread);

      const userChats = await getUserChats(user.uid);
      const lastReadChats = Number(localStorage.getItem(`chats_read_${user.uid}`) || "0");
      const unreadChats = userChats.filter((c) => c.lastSenderId && c.lastSenderId !== user.uid && c.updatedAt > lastReadChats);
      setHasUnreadChats(unreadChats.length > 0);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      {/* Top Main Navbar */}
      <header id="top-navbar" className={`fixed top-0 left-0 right-0 z-40 backdrop-blur-md border-b px-4 sm:px-6 py-2.5 transition-colors ${
        isLight
          ? "bg-white/95 border-slate-200 text-slate-900"
          : "bg-slate-950/90 border-slate-800 text-white"
      }`}>
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Brand Logo & Name */}
          <Link to="/" className="flex items-center gap-2 group">
            {settings?.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="Logo"
                className="w-9 h-9 rounded-xl object-contain bg-slate-900/10 dark:bg-white/10 shrink-0"
              />
            ) : (
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition ${
                isLight ? "bg-slate-900" : "bg-white text-slate-900"
              }`}>
                <Box className="w-5 h-5" />
              </div>
            )}
            <div>
              <span className={`font-black text-sm sm:text-base tracking-tight block ${isLight ? "text-slate-900" : "text-white"}`}>GTA V MOD HUB</span>
            </div>
          </Link>

          {/* Navigation Links Desktop */}
          <nav className={`hidden md:flex items-center gap-1 p-1 rounded-2xl border ${
            isLight ? "bg-slate-100 border-slate-200" : "bg-slate-900 border-slate-800"
          }`}>
            <Link
              to="/"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap min-w-[75px] justify-center ${
                location.pathname === "/" 
                  ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              <Home className="w-4 h-4" />
              <span>{t("home")}</span>
            </Link>

            <Link
              to="/community"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap min-w-[75px] justify-center ${
                location.pathname === "/community" 
                  ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{t("community")}</span>
            </Link>

            <Link
              to="/favorites"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap min-w-[75px] justify-center ${
                location.pathname === "/favorites" 
                  ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>{t("favorites")}</span>
            </Link>

            <Link
              to="/upload"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap min-w-[75px] justify-center ${
                location.pathname === "/upload" 
                  ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                  : isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>{t("uploadMod")}</span>
            </Link>
          </nav>

          {/* Right User Actions & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2">

            {user && (
              <>
                {/* Messages / Direct Chat Button */}
                <button
                  onClick={() => {
                    triggerHaptic("light");
                    setChatOpen(true);
                    setHasUnreadChats(false);
                    if (user) {
                      localStorage.setItem(`chats_read_${user.uid}`, Date.now().toString());
                    }
                  }}
                  className={`p-2 rounded-xl border transition relative ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                      : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                  title={language === "ar" ? "الرسائل المباشرة" : "Messages"}
                >
                  <MessageCircle className="w-4 h-4" />
                  {hasUnreadChats && (
                    <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border animate-pulse shadow ${
                      isLight ? "bg-slate-900 border-white" : "bg-white border-slate-950"
                    }`} />
                  )}
                </button>

                {/* Notifications Bell Button */}
                <button
                  onClick={() => {
                    triggerHaptic("light");
                    setNotificationsOpen(true);
                    setUnreadNotifsCount(0);
                    if (user) {
                      localStorage.setItem(`notifs_read_${user.uid}`, Date.now().toString());
                    }
                  }}
                  className={`p-2 rounded-xl border transition relative ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                      : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                  title={language === "ar" ? "الأشعارات والنشاط" : "Notifications"}
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifsCount > 0 && (
                    <span className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center border animate-bounce shadow ${
                      isLight ? "bg-slate-900 text-white border-white" : "bg-white text-slate-900 border-slate-950"
                    }`}>
                      {unreadNotifsCount > 9 ? "9+" : unreadNotifsCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {user && profile ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className={`flex items-center gap-2 p-1.5 px-2.5 rounded-xl border transition ${
                    isLight 
                      ? "bg-slate-100 border-slate-200" 
                      : "bg-slate-900 border-slate-800"
                  }`}
                >
                  <span className={`text-xs font-bold hidden sm:block ${isLight ? "text-slate-900" : "text-white"}`}>{profile.displayName}</span>
                  <img
                    src={profile.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`}
                    alt="User"
                    className="w-7 h-7 rounded-lg object-cover bg-slate-200"
                  />
                </button>

                {/* Dropdown Menu */}
                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setUserMenuOpen(false)} />
                    <div className={`absolute top-full mt-2 w-48 border rounded-2xl shadow-2xl p-1.5 z-50 text-xs overflow-hidden space-y-1 ltr:right-0 ltr:left-auto rtl:left-0 rtl:right-auto ${
                      isLight 
                        ? "bg-white border-slate-200 text-slate-800" 
                        : "bg-slate-900 border-slate-800 text-slate-200"
                    }`}>
                      <Link
                        to={`/user/${profile.username}`}
                        onClick={() => setUserMenuOpen(false)}
                        className={`flex items-center gap-2 p-2 rounded-xl transition ${
                          isLight ? "hover:bg-slate-100" : "hover:bg-slate-800"
                        }`}
                      >
                        <UserIcon className="w-4 h-4" />
                        <span>{t("profile")}</span>
                      </Link>

                      <Link
                        to="/upload"
                        onClick={() => setUserMenuOpen(false)}
                        className={`flex items-center gap-2 p-2 rounded-xl transition ${
                          isLight ? "hover:bg-slate-100" : "hover:bg-slate-800"
                        }`}
                      >
                        <Upload className="w-4 h-4" />
                        <span>{t("uploadMod")}</span>
                      </Link>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSettingsModalOpen(true);
                        }}
                        className={`w-full flex items-center gap-2 p-2 rounded-xl transition ltr:text-left rtl:text-right ${
                          isLight ? "hover:bg-slate-100" : "hover:bg-slate-800"
                        }`}
                      >
                        <Sliders className="w-4 h-4" />
                        <span>{t("settings")}</span>
                      </button>

                      <div className={`border-t my-1 ${isLight ? "border-slate-200" : "border-slate-800"}`}></div>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 p-2 hover:bg-red-500/10 text-red-500 rounded-xl transition ltr:text-left rtl:text-right font-bold"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t("logout")}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    triggerHaptic("light");
                    setSettingsModalOpen(true);
                  }}
                  className={`p-2 rounded-xl border transition ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                      : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                  title={t("settings")}
                >
                  <Sliders className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setLoginModalOpen(true)}
                  className={`px-3.5 py-1.5 font-bold rounded-xl text-xs transition flex items-center gap-1.5 ${
                    isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t("login")}</span>
                </button>
              </div>
            )}

          </div>

        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div id="bottom-navbar" className={`md:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl border-t px-2 py-2 flex items-center justify-around transition-colors ${
        isLight
          ? "bg-white/95 border-slate-200"
          : "bg-slate-950/90 border-slate-800"
      }`}>
        <Link
          to="/"
          className={`flex flex-col items-center gap-1 text-[10px] font-bold transition flex-1 text-center ${
            location.pathname === "/" ? (isLight ? "text-slate-900" : "text-white") : "text-slate-400"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>{t("home")}</span>
        </Link>

        <Link
          to="/community"
          className={`flex flex-col items-center gap-1 text-[10px] font-bold transition flex-1 text-center ${
            location.pathname === "/community" ? (isLight ? "text-slate-900" : "text-white") : "text-slate-400"
          }`}
        >
          <Users className="w-5 h-5" />
          <span>{t("community")}</span>
        </Link>

        <Link
          to="/upload"
          className={`flex flex-col items-center justify-center -mt-4 w-11 h-11 rounded-xl shadow-md transition ${
            isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
          }`}
        >
          <Upload className="w-5 h-5" />
        </Link>

        <Link
          to="/favorites"
          className={`flex flex-col items-center gap-1 text-[10px] font-bold transition flex-1 text-center ${
            location.pathname === "/favorites" ? (isLight ? "text-slate-900" : "text-white") : "text-slate-400"
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>{t("favorites")}</span>
        </Link>

        {user && profile ? (
          <Link
            to={`/user/${profile.username}`}
            className={`flex flex-col items-center gap-1 text-[10px] font-bold transition flex-1 text-center ${
              location.pathname.startsWith("/user/") ? (isLight ? "text-slate-900" : "text-white") : "text-slate-400"
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span>{t("profile")}</span>
          </Link>
        ) : (
          <button
            onClick={() => setLoginModalOpen(true)}
            className="flex flex-col items-center gap-1 text-[10px] font-bold text-slate-400 flex-1 text-center"
          >
            <LogIn className="w-5 h-5" />
            <span>{t("login")}</span>
          </button>
        )}
      </div>

      {/* Modals */}
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
      <UserSettingsModal isOpen={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
      <NotificationsModal 
        isOpen={notificationsOpen} 
        onClose={() => setNotificationsOpen(false)} 
        currentUser={user}
        onUnreadCountChange={(cnt) => setUnreadNotifsCount(cnt)}
      />
      <ChatModal 
        isOpen={chatOpen} 
        onClose={() => setChatOpen(false)} 
        currentUser={user}
        currentProfile={profile}
      />
    </>
  );
}
