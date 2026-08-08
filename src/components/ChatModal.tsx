import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { 
  MessageCircle, 
  X, 
  Send, 
  Loader2, 
  User as UserIcon, 
  ArrowRight, 
  ArrowLeft,
  Check,
  Search
} from "lucide-react";
import { ChatConversation, ChatMessage, UserProfile } from "../types";
import { 
  getOrCreateChat, 
  sendChatMessage, 
  listenToChatMessages, 
  getUserChats 
} from "../lib/firebase";
import { VerifiedBadge } from "./VerifiedBadge";
import { useLanguage } from "./LanguageContext";
import { useOverlayLock } from "../hooks/useOverlayLock";

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  currentProfile: UserProfile | null;
  targetUser?: UserProfile | null;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  currentProfile,
  targetUser,
}) => {
  useOverlayLock(isOpen);
  const { t, themeMode, language } = useLanguage();
  const isLight = themeMode === "light";
  const isAr = language === "ar";
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [chats, setChats] = useState<ChatConversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activePartner, setActivePartner] = useState<Partial<UserProfile> | null>(targetUser || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingChats, setLoadingChats] = useState(false);

  useEffect(() => {
    if (isOpen && currentUser) {
      if (targetUser && currentProfile) {
        initTargetChat(targetUser);
      } else {
        loadUserChatsList();
      }
    }
  }, [isOpen, currentUser, targetUser]);

  useEffect(() => {
    if (!activeChatId) return;
    const unsubscribe = listenToChatMessages(activeChatId, (msgs) => {
      setMessages(msgs);
    });
    return () => unsubscribe();
  }, [activeChatId]);

  useEffect(() => {
    if (activeChatId && messages.length > 0) {
      const timer = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [messages, activeChatId]);

  const initTargetChat = async (target: UserProfile) => {
    if (!currentUser || !currentProfile) return;
    setLoadingChats(true);
    setActivePartner(target);
    const chatId = await getOrCreateChat(
      {
        uid: currentProfile.uid,
        displayName: currentProfile.displayName,
        username: currentProfile.username,
        photoURL: currentProfile.photoURL,
      },
      {
        uid: target.uid,
        displayName: target.displayName,
        username: target.username,
        photoURL: target.photoURL,
      }
    );
    setActiveChatId(chatId);
    setLoadingChats(false);
  };

  const loadUserChatsList = async () => {
    if (!currentUser) return;
    setLoadingChats(true);
    const list = await getUserChats(currentUser.uid);
    setChats(list);
    setLoadingChats(false);
  };

  const handleSelectChat = (chat: ChatConversation) => {
    const partnerUid = chat.participants.find((p) => p !== currentUser.uid);
    const partner = partnerUid ? chat.participantProfiles?.[partnerUid] : null;
    setActivePartner(partner || null);
    setActiveChatId(chat.id);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChatId || !currentUser) return;

    try {
      setSending(true);
      const text = inputText;
      setInputText("");
      await sendChatMessage(activeChatId, currentUser.uid, text);
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 flex flex-col items-center justify-center min-h-[100dvh] animate-fade-in">
      <div className={`rounded-3xl max-w-xl w-full max-h-[92dvh] h-[90dvh] sm:h-[85dvh] flex flex-col shadow-2xl border my-auto overflow-hidden ${
        isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
      }`}>
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeChatId && !targetUser && (
              <button
                onClick={() => {
                  setActiveChatId(null);
                  setActivePartner(null);
                  loadUserChatsList();
                }}
                className={`p-2 rounded-xl transition border ${
                  isLight ? "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200" : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                }`}
              >
                {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              </button>
            )}

            {activePartner ? (
              <Link
                to={`/user/${activePartner.username}`}
                onClick={onClose}
                className="flex items-center gap-2.5 min-w-0 group"
              >
                <img
                  src={activePartner.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${activePartner.uid}`}
                  alt={activePartner.displayName}
                  className="w-9 h-9 rounded-xl object-cover bg-slate-800 shrink-0 border border-slate-700/50"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h4 className={`text-xs font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                      {activePartner.displayName}
                    </h4>
                    {activePartner.isVerified && <VerifiedBadge className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono block truncate">
                    @{activePartner.username}
                  </span>
                </div>
              </Link>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                  isLight ? "bg-slate-100 text-slate-900" : "bg-slate-800 text-white"
                }`}>
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-black">
                    {isAr ? "الرسائل المباشرة" : "Direct Messages"}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? "المحادثات الخاصة" : "Private conversations"}
                  </p>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition ${isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-slate-800 text-slate-300"}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Mode 1: Active Chat Window */}
        {activeChatId ? (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-950/40">
            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
              {loadingChats ? (
                <div className="flex items-center justify-center h-full text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                  <span>{isAr ? "جاري فتح المحادثة..." : "Loading chat..."}</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-2 text-slate-400">
                  <img
                    src={activePartner?.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${activePartner?.uid}`}
                    alt="partner"
                    className="w-16 h-16 rounded-2xl object-cover bg-slate-800 border border-slate-700 shadow-lg"
                  />
                  <p className="text-xs font-bold text-slate-200">
                    {isAr ? `بدء المحادثة مع ${activePartner?.displayName}` : `Start chat with ${activePartner?.displayName}`}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isAr ? "أرسل رسالة لبدء الدردشة الآن!" : "Send a message to start chatting!"}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderUid === currentUser?.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`w-full flex ${isMe ? "justify-end" : "justify-start"} my-1.5`}
                    >
                      <div className={`flex items-end gap-2 max-w-[82%] ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                        {!isMe && activePartner && (
                          <img
                            src={activePartner.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${activePartner.uid}`}
                            alt="avatar"
                            className="w-6.5 h-6.5 rounded-full object-cover bg-slate-800 border border-slate-700 shrink-0 mb-0.5"
                          />
                        )}
                        <div
                          dir="auto"
                          className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed space-y-1 shadow-sm border ${
                            isMe
                              ? isLight
                                ? "bg-blue-600 text-white border-blue-600 rounded-br-none"
                                : "bg-blue-600 text-white border-blue-500/80 rounded-br-none"
                              : isLight
                              ? "bg-slate-100 text-slate-900 border-slate-200 rounded-bl-none"
                              : "bg-slate-800 text-slate-100 border-slate-700/60 rounded-bl-none"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          <span className={`text-[9px] font-mono block text-right opacity-75 ${
                            isMe ? "text-blue-100" : (isLight ? "text-slate-500" : "text-slate-400")
                          }`}>
                            {new Date(msg.createdAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Footer */}
            <form onSubmit={handleSendMessage} className={`p-3.5 border-t flex items-center gap-2 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <input
                type="text"
                placeholder={isAr ? "اكتب رسالة..." : "Type a message..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className={`flex-1 rounded-2xl px-4 py-2.5 text-xs border focus:outline-none ${
                  isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-950 border-slate-700 text-white"
                }`}
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 border ${
                  isLight
                    ? "bg-slate-900 text-white border-slate-900 hover:bg-black disabled:opacity-40"
                    : "bg-white text-slate-900 border-white hover:bg-slate-200 disabled:opacity-40"
                }`}
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span className="hidden sm:inline">{isAr ? "إرسال" : "Send"}</span>
              </button>
            </form>
          </div>
        ) : (
          /* View Mode 2: List of Direct Conversations */
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5 scrollbar-thin">
            {loadingChats ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                <span className="text-xs font-bold">{isAr ? "جاري تحميل المحادثات..." : "Loading chats..."}</span>
              </div>
            ) : chats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 text-slate-400">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  isLight ? "bg-slate-100 text-slate-500" : "bg-slate-800/60 text-slate-400"
                }`}>
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-300">
                    {isAr ? "لا توجد محادثات سابقة" : "No active chats"}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {isAr
                      ? "زر الملف الشخصي لأي عضو واضغط على 'مراسلة' لبدء محادثة!"
                      : "Visit any user profile and click 'Message' to start chatting!"}
                  </p>
                </div>
              </div>
            ) : (
              chats.map((chat) => {
                const partnerUid = chat.participants.find((p) => p !== currentUser.uid);
                const partner = partnerUid ? chat.participantProfiles?.[partnerUid] : null;
                if (!partner) return null;

                return (
                  <button
                    key={chat.id}
                    onClick={() => handleSelectChat(chat)}
                    className={`w-full p-3.5 rounded-2xl border transition flex items-center justify-between text-right gap-3 ${
                      isLight
                        ? "bg-white border-slate-200 hover:bg-slate-50"
                        : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={partner.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${partner.uid}`}
                        alt={partner.displayName}
                        className="w-11 h-11 rounded-2xl object-cover bg-slate-800 border border-slate-700/50 shrink-0"
                      />
                      <div className="min-w-0 text-left ltr:text-left rtl:text-right">
                        <div className="flex items-center gap-1">
                          <h4 className={`text-xs font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                            {partner.displayName}
                          </h4>
                          {partner.isVerified && <VerifiedBadge className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5 font-medium">
                          {chat.lastMessage || (isAr ? "بدء محادثة..." : "Start chatting...")}
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {new Date(chat.updatedAt).toLocaleTimeString(isAr ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
