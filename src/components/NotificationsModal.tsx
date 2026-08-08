import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Bell, 
  X, 
  Heart, 
  MessageSquare, 
  UserPlus, 
  CheckCheck, 
  Loader2, 
  ChevronRight,
  Filter
} from "lucide-react";
import { NotificationItem } from "../types";
import { getNotifications, markNotificationsAsRead } from "../lib/firebase";
import { useLanguage } from "./LanguageContext";
import { useOverlayLock } from "../hooks/useOverlayLock";

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  onUnreadCountChange?: (count: number) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUnreadCountChange,
}) => {
  useOverlayLock(isOpen);
  const { t, themeMode, language } = useLanguage();
  const isLight = themeMode === "light";
  const isAr = language === "ar";

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "followers" | "interactions">("all");

  useEffect(() => {
    if (isOpen && currentUser) {
      loadNotifications();
    }
  }, [isOpen, currentUser]);

  const loadNotifications = async () => {
    if (!currentUser) return;
    setLoading(true);
    const data = await getNotifications(currentUser.uid);
    setNotifications(data);
    setLoading(false);

    const unread = data.filter((n) => !n.read).length;
    if (onUnreadCountChange) onUnreadCountChange(unread);
  };

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    await markNotificationsAsRead(currentUser.uid);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (onUnreadCountChange) onUnreadCountChange(0);
  };

  if (!isOpen) return null;

  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === "followers") return n.type === "follow";
    if (activeFilter === "interactions") return n.type === "like" || n.type === "comment";
    return true;
  });

  const getNotificationText = (notif: NotificationItem) => {
    if (notif.type === "follow") {
      return isAr ? "قام بمتابعتك الآن" : "started following you";
    }
    if (notif.type === "like") {
      return isAr ? "أعجب بمنشورك" : "liked your post";
    }
    if (notif.type === "comment") {
      return isAr
        ? `علق على منشورك: "${notif.postSnippet || ""}"`
        : `commented on your post: "${notif.postSnippet || ""}"`;
    }
    return "";
  };

  const getNotificationIcon = (type: NotificationItem["type"]) => {
    if (type === "follow") {
      return <UserPlus className="w-3.5 h-3.5 text-slate-300" />;
    }
    if (type === "like") {
      return <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />;
    }
    if (type === "comment") {
      return <MessageSquare className="w-3.5 h-3.5 text-slate-300" />;
    }
    return <Bell className="w-3.5 h-3.5 text-slate-300" />;
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 flex flex-col items-center justify-center min-h-[100dvh] animate-fade-in">
      <div className={`rounded-3xl max-w-xl w-full max-h-[92dvh] h-[90dvh] sm:h-[85dvh] flex flex-col shadow-2xl border my-auto overflow-hidden ${
        isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold ${
              isLight ? "bg-slate-100 text-slate-900" : "bg-slate-800 text-white"
            }`}>
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black">
                {isAr ? "النشاط والأشعارات" : "Notifications & Activity"}
              </h3>
              <p className="text-[10px] text-slate-400">
                {isAr ? "آخر التفاعلات والمتابعات لحسابك" : "Latest updates and interactions"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAllRead}
              className={`p-2 rounded-xl transition text-xs font-bold flex items-center gap-1 border ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
              }`}
              title={isAr ? "تحديد الكل كمقروء" : "Mark all as read"}
            >
              <CheckCheck className="w-4 h-4" />
              <span className="hidden sm:inline">{isAr ? "قراءة الكل" : "Mark read"}</span>
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition ${isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-slate-800 text-slate-300"}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Tabs (Monochrome) */}
        <div className={`flex items-center gap-1.5 p-2 border-b text-xs shrink-0 ${
          isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/60 border-slate-800/80"
        }`}>
          <button
            onClick={() => setActiveFilter("all")}
            className={`flex-1 py-2 rounded-xl font-bold transition text-center border ${
              activeFilter === "all"
                ? isLight
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-900 border-white"
                : isLight
                ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
            }`}
          >
            {isAr ? "الكل" : "All"}
          </button>
          <button
            onClick={() => setActiveFilter("followers")}
            className={`flex-1 py-2 rounded-xl font-bold transition text-center border ${
              activeFilter === "followers"
                ? isLight
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-900 border-white"
                : isLight
                ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
            }`}
          >
            {isAr ? "المتابعات" : "Followers"}
          </button>
          <button
            onClick={() => setActiveFilter("interactions")}
            className={`flex-1 py-2 rounded-xl font-bold transition text-center border ${
              activeFilter === "interactions"
                ? isLight
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-900 border-white"
                : isLight
                ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800"
            }`}
          >
            {isAr ? "التفاعلات" : "Activity"}
          </button>
        </div>

        {/* Notification Feed */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 scrollbar-thin">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              <span className="text-xs font-bold">{isAr ? "جاري تحميل الأشعارات..." : "Loading notifications..."}</span>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 text-slate-400">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isLight ? "bg-slate-100 text-slate-500" : "bg-slate-800/60 text-slate-400"
              }`}>
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300">
                  {isAr ? "لا توجد إشعارات جديدة" : "No new notifications"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {isAr
                    ? "ستظهر الإشعارات هنا عند قيام الآخرين بمتابعتك أو التفاعل مع منشوراتك"
                    : "Updates will appear here when others follow or interact with you"}
                </p>
              </div>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  !notif.read
                    ? isLight
                      ? "bg-slate-100 border-slate-300"
                      : "bg-slate-800/80 border-slate-700"
                    : isLight
                    ? "bg-white border-slate-200 hover:bg-slate-50"
                    : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={notif.senderAvatar}
                      alt={notif.senderName}
                      className="w-10 h-10 rounded-xl object-cover bg-slate-800 border border-slate-700/50"
                    />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shadow">
                      {getNotificationIcon(notif.type)}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <Link
                      to={`/user/${notif.senderUsername}`}
                      onClick={onClose}
                      className="flex items-center gap-1 hover:underline"
                    >
                      <span className={`text-xs font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                        {notif.senderName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        @{notif.senderUsername}
                      </span>
                    </Link>

                    <p className={`text-xs mt-0.5 leading-snug line-clamp-2 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      {getNotificationText(notif)}
                    </p>

                    <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                      {new Date(notif.createdAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!notif.read && (
                    <span className={`w-2 h-2 rounded-full ${isLight ? "bg-slate-900" : "bg-white"} animate-pulse`} />
                  )}
                  {notif.postId ? (
                    <Link
                      to={`/community#post-${notif.postId}`}
                      onClick={onClose}
                      className={`p-2 rounded-xl transition border ${
                        isLight ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                      }`}
                      title={isAr ? "عرض المنشور" : "View post"}
                    >
                      <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                    </Link>
                  ) : (
                    <Link
                      to={`/user/${notif.senderUsername}`}
                      onClick={onClose}
                      className={`p-2 rounded-xl transition border ${
                        isLight ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                      }`}
                      title={isAr ? "عرض الملف الشخصي" : "View profile"}
                    >
                      <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
