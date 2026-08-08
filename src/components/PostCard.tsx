import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  Edit3, 
  Trash2, 
  X, 
  Upload, 
  Check, 
  Loader2, 
  Send, 
  Copy, 
  Maximize2,
  ExternalLink,
  MoreHorizontal
} from "lucide-react";
import { VerifiedBadge } from "./VerifiedBadge";
import { SocialPost, UserProfile, PostComment } from "../types";
import { 
  addPostComment, 
  getPostComments, 
  deletePostComment, 
  incrementPostShare,
  updateSocialPost 
} from "../lib/firebase";
import { compressImage } from "../lib/imageCompressor";
import { useLanguage } from "./LanguageContext";
import { useOverlayLock } from "../hooks/useOverlayLock";

interface PostCardProps {
  post: SocialPost;
  authorProfile?: UserProfile | null;
  currentUser: any;
  currentProfile: UserProfile | null;
  onLike: (postId: string) => void;
  onDelete: (postId: string) => void;
  onPostUpdated?: (updatedPost: Partial<SocialPost> & { id: string }) => void;
}

// Brand SVG Icons
const WhatsAppIcon = () => (
  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
  </svg>
);

const TelegramIcon = () => (
  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>
);

const XTwitterIcon = () => (
  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

export const PostCard: React.FC<PostCardProps> = ({
  post,
  authorProfile,
  currentUser,
  currentProfile,
  onLike,
  onDelete,
  onPostUpdated,
}) => {
  const { t, themeMode, language } = useLanguage();
  const isLight = themeMode === "light";
  const isAr = language === "ar";

  const authorAvatar = authorProfile?.photoURL || post.authorAvatar;
  const authorName = authorProfile?.displayName || post.authorName;
  const authorUsername = authorProfile?.username || post.authorUsername;
  const isVerified = authorProfile?.isVerified;

  const isMyPost = currentUser?.uid === post.authorId;
  const hasLiked = currentUser && post.likedBy?.includes(currentUser.uid);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [editImageUrl, setEditImageUrl] = useState(post.imageUrl || "");
  const [editImagePreview, setEditImagePreview] = useState(post.imageUrl || "");
  const [savingEdit, setSavingEdit] = useState(false);

  // Image Lightbox State
  const [showImageLightbox, setShowImageLightbox] = useState(false);

  // Full Screen Comments Overlay
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);

  // Full Screen Share Page Overlay
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharesCount, setSharesCount] = useState(post.sharesCount || 0);
  const [copiedLink, setCopiedLink] = useState(false);

  // Lock top and bottom bars when overlays are active
  useOverlayLock(showComments || showShareModal || showImageLightbox);

  // Sync count from props
  useEffect(() => {
    if (post.commentsCount !== undefined) setCommentsCount(post.commentsCount);
    if (post.sharesCount !== undefined) setSharesCount(post.sharesCount);
  }, [post.commentsCount, post.sharesCount]);

  useEffect(() => {
    if (showComments && comments.length === 0) {
      loadComments();
    }
  }, [showComments]);

  const loadComments = async () => {
    setLoadingComments(true);
    const data = await getPostComments(post.id);
    setComments(data);
    setLoadingComments(false);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentProfile || !newComment.trim()) return;

    try {
      setSubmittingComment(true);
      const commentObj = await addPostComment(post.id, {
        authorId: currentProfile.uid,
        authorName: currentProfile.displayName,
        authorUsername: currentProfile.username,
        authorAvatar: currentProfile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentProfile.uid}`,
        content: newComment.trim(),
      });

      setComments((prev) => [...prev, commentObj]);
      const newCnt = commentsCount + 1;
      setCommentsCount(newCnt);
      setNewComment("");
      if (onPostUpdated) {
        onPostUpdated({ id: post.id, commentsCount: newCnt });
      }
    } catch (err) {
      console.error("Error adding comment:", err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deletePostComment(post.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      const newCnt = Math.max(0, commentsCount - 1);
      setCommentsCount(newCnt);
      if (onPostUpdated) {
        onPostUpdated({ id: post.id, commentsCount: newCnt });
      }
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedDataUrl = await compressImage(file, 1000, 0.75);
      setEditImagePreview(compressedDataUrl);
      setEditImageUrl(compressedDataUrl);
    } catch (err) {
      console.error("Error compressing image:", err);
    }
  };

  const handleSaveEdit = async () => {
    if (!currentUser || !editContent.trim()) return;

    try {
      setSavingEdit(true);
      const finalImg = editImagePreview || editImageUrl.trim() || undefined;
      await updateSocialPost(post.id, currentUser.uid, {
        content: editContent.trim(),
        imageUrl: finalImg,
      });

      if (onPostUpdated) {
        onPostUpdated({
          id: post.id,
          content: editContent.trim(),
          imageUrl: finalImg,
        });
      }
      setIsEditing(false);
    } catch (err) {
      console.error("Error saving edit:", err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCopyLink = async () => {
    const link = `${window.location.origin}/community#post-${post.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      recordShare();
    } catch (e) {
      console.error("Copy failed", e);
    }
  };

  const recordShare = async () => {
    const updated = await incrementPostShare(post.id);
    setSharesCount(updated);
    if (onPostUpdated) {
      onPostUpdated({ id: post.id, sharesCount: updated });
    }
  };

  const handleSocialShare = (platform: "whatsapp" | "twitter" | "telegram" | "facebook") => {
    const postUrl = `${window.location.origin}/community#post-${post.id}`;
    const shareText = encodeURIComponent(`${authorName}: "${post.content.slice(0, 80)}..."`);
    const encodedUrl = encodeURIComponent(postUrl);

    let url = "";
    if (platform === "whatsapp") {
      url = `https://api.whatsapp.com/send?text=${shareText}%20${encodedUrl}`;
    } else if (platform === "twitter") {
      url = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`;
    } else if (platform === "telegram") {
      url = `https://t.me/share/url?url=${encodedUrl}&text=${shareText}`;
    } else if (platform === "facebook") {
      url = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    }

    window.open(url, "_blank", "width=600,height=400");
    recordShare();
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Post by ${authorName}`,
          text: post.content,
          url: `${window.location.origin}/community#post-${post.id}`,
        });
        recordShare();
      } catch (err) {
        console.log("Share cancelled");
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div
      id={`post-${post.id}`}
      className={`p-4 border rounded-2xl space-y-3 shadow-sm transition ${
        isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-slate-100"
      }`}
    >
      {/* Post Header */}
      <div className="flex items-center justify-between">
        <Link to={`/user/${authorUsername}`} className="flex items-center gap-2.5 min-w-0 group">
          <img
            src={authorAvatar}
            alt={authorName}
            className="w-9 h-9 rounded-xl object-cover bg-slate-800 shrink-0 border border-slate-700/50"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <h4 className={`text-xs font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                {authorName}
              </h4>
              {isVerified && <VerifiedBadge className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
            </div>
            <span className="text-[10px] text-slate-400 font-mono block truncate">@{authorUsername}</span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-400 font-mono">
            {new Date(post.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", day: "numeric" })}
          </span>

          {isMyPost && !isEditing && (
            <div className="flex items-center gap-1 ltr:ml-2 rtl:mr-2 border-r ltr:border-r-0 ltr:border-l border-slate-700/60 px-1">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setEditContent(post.content);
                  setEditImageUrl(post.imageUrl || "");
                  setEditImagePreview(post.imageUrl || "");
                }}
                className={`p-1 transition ${isLight ? "text-slate-500 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}
                title={isAr ? "تعديل" : "Edit"}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(post.id)}
                className="p-1 text-slate-400 hover:text-rose-500 transition"
                title={isAr ? "حذف" : "Delete"}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inline Post Editor */}
      {isEditing ? (
        <div className="space-y-3 pt-2">
          <textarea
            rows={3}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className={`w-full rounded-xl p-2.5 text-xs border focus:outline-none ${
              isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
            }`}
          />

          {editImagePreview && (
            <div className="relative rounded-xl overflow-hidden max-h-48 border border-slate-700 bg-black/40 w-fit">
              <img src={editImagePreview} alt="Edit preview" className="h-36 object-cover rounded-xl" />
              <button
                type="button"
                onClick={() => {
                  setEditImagePreview("");
                  setEditImageUrl("");
                }}
                className="absolute top-1.5 right-1.5 p-1 bg-black/70 text-white rounded-full hover:bg-rose-600 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`edit-file-${post.id}`}
              className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                isLight ? "bg-slate-100 border-slate-200 text-slate-800" : "bg-slate-800 border-slate-700 text-slate-200"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? "تغيير الصورة" : "Change Image"}</span>
            </label>
            <input
              id={`edit-file-${post.id}`}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit || !editContent.trim()}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 border ${
                  isLight
                    ? "bg-slate-900 text-white border-slate-900 hover:bg-black"
                    : "bg-white text-slate-900 border-white hover:bg-slate-200"
                }`}
              >
                {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{isAr ? "حفظ" : "Save"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Post Text */}
          <p className={`text-xs leading-relaxed whitespace-pre-wrap ${isLight ? "text-slate-800" : "text-slate-200"}`}>
            {post.content}
          </p>

          {/* Image Attachment */}
          {post.imageUrl && (
            <div
              onClick={() => setShowImageLightbox(true)}
              className="relative rounded-2xl overflow-hidden border border-slate-800/60 bg-black/40 cursor-pointer group shadow-sm"
              title={isAr ? "اضغط لعرض الصورة كاملة" : "Click to view full image"}
            >
              <img
                src={post.imageUrl}
                alt="Post attachment"
                className="w-full max-h-96 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-bold pointer-events-none">
                <Maximize2 className="w-5 h-5 drop-shadow-md" />
                <span className="drop-shadow-md">{isAr ? "تكبير الصورة" : "Expand Image"}</span>
              </div>
            </div>
          )}
        </>
      )}

      {/* Action Bar (Monochrome Aesthetic) */}
      <div className={`flex items-center justify-between pt-2.5 border-t text-xs ${
        isLight ? "border-slate-100 text-slate-600" : "border-slate-800/80 text-slate-400"
      }`}>
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Like Button: Red Heart, Black/White Text */}
          <button
            type="button"
            onClick={() => onLike(post.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              hasLiked
                ? isLight
                  ? "bg-slate-100 border-slate-300 text-slate-900 font-bold"
                  : "bg-slate-800 border-slate-700 text-white font-bold"
                : isLight
                ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800"
                : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60 text-slate-200"
            }`}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? "fill-rose-500 text-rose-500" : ""}`} />
            <span className={`text-xs font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
              {post.likesCount || 0}
            </span>
          </button>

          {/* Comment Button: Pure Monochrome Black/White */}
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              isLight
                ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60 text-white"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className={`text-xs font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
              {commentsCount}
            </span>
          </button>

          {/* Share Button: Pure Monochrome Black/White */}
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition ${
              isLight
                ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/60 text-white"
            }`}
            title={isAr ? "مشاركة المنشور" : "Share Post"}
          >
            <Share2 className="w-4 h-4" />
            <span className={`text-xs font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
              {sharesCount}
            </span>
          </button>
        </div>

        <Link
          to={`/user/${authorUsername}`}
          className={`text-xs font-semibold transition ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}
        >
          {isAr ? "عرض البروفايل" : "View Profile"}
        </Link>
      </div>

      {/* FULL-SCREEN COMMENTS OVERLAY */}
      {showComments && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 flex flex-col items-center justify-center min-h-[100dvh]">
          <div className={`rounded-3xl max-w-xl w-full max-h-[92dvh] h-[90dvh] sm:h-[85dvh] flex flex-col shadow-2xl border my-auto overflow-hidden ${
            isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
          }`}>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800/50 shrink-0">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  isLight ? "bg-slate-100 text-slate-900" : "bg-slate-800 text-white"
                }`}>
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isAr ? `التعليقات (${commentsCount})` : `Comments (${commentsCount})`}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? `الردود والتفاعلات على منشور @${authorUsername}` : `Responses on post by @${authorUsername}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowComments(false)}
                className={`p-2 rounded-xl transition ${isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-slate-800 text-slate-300"}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Original Post Snippet */}
            <div className={`p-3.5 border-b text-xs shrink-0 ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-slate-950/50 border-slate-800 text-slate-300"}`}>
              <div className="flex items-center gap-2 mb-1">
                <img src={authorAvatar} alt={authorName} className="w-5 h-5 rounded-md object-cover" />
                <span className="font-bold">{authorName}</span>
                <span className="text-[10px] text-slate-400 font-mono">@{authorUsername}</span>
              </div>
              <p className="line-clamp-2 text-[11px] leading-relaxed opacity-90">{post.content}</p>
            </div>

            {/* Comment List (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
              {loadingComments ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                  <span className="text-xs font-bold">{isAr ? "جاري تحميل التعليقات..." : "Loading comments..."}</span>
                </div>
              ) : comments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center space-y-2 text-slate-400">
                  <MessageSquare className="w-8 h-8 opacity-40" />
                  <p className="text-xs font-bold text-slate-300">{isAr ? "لا توجد تعليقات بعد" : "No comments yet"}</p>
                  <p className="text-[11px] text-slate-500">{isAr ? "كُن أول من يشارك برأيه!" : "Be the first to share your thoughts!"}</p>
                </div>
              ) : (
                comments.map((comment) => {
                  const isMyComment = currentUser?.uid === comment.authorId;
                  return (
                    <div
                      key={comment.id}
                      className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                        isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950/60 border-slate-800/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Link to={`/user/${comment.authorUsername}`} onClick={() => setShowComments(false)} className="flex items-center gap-2 min-w-0">
                          <img
                            src={comment.authorAvatar}
                            alt={comment.authorName}
                            className="w-7 h-7 rounded-lg object-cover bg-slate-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className={`font-bold block truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                              {comment.authorName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block truncate">
                              @{comment.authorUsername}
                            </span>
                          </div>
                        </Link>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(comment.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", day: "numeric" })}
                          </span>
                          {isMyComment && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="p-1 text-slate-400 hover:text-rose-500 transition"
                              title={isAr ? "حذف التعليق" : "Delete comment"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className={`text-xs leading-relaxed ${isLight ? "text-slate-800" : "text-slate-200"}`}>
                        {comment.content}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input Form Footer */}
            <div className={`p-3.5 border-t ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
              {currentUser ? (
                <form onSubmit={handleAddComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={isAr ? "اكتب تعليقاً..." : "Write a comment..."}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className={`flex-1 rounded-2xl px-4 py-2.5 text-xs border focus:outline-none ${
                      isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-slate-950 border-slate-700 text-white"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !newComment.trim()}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 border ${
                      isLight
                        ? "bg-slate-900 text-white border-slate-900 hover:bg-black disabled:opacity-40"
                        : "bg-white text-slate-900 border-white hover:bg-slate-200 disabled:opacity-40"
                    }`}
                  >
                    {submittingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{isAr ? "إرسال" : "Send"}</span>
                  </button>
                </form>
              ) : (
                <p className="text-center text-xs text-slate-500 py-1">
                  {isAr ? "يرجى تسجيل الدخول للتعليق." : "Please sign in to comment."}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN SHARE PAGE OVERLAY */}
      {showShareModal && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 flex flex-col items-center justify-center min-h-[100dvh] animate-fade-in">
          <div className={`rounded-3xl max-w-md w-full p-6 shadow-2xl border my-auto space-y-6 ${
            isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
          }`}>
            {/* Header */}
            <div className="flex items-center justify-between border-b pb-4 border-slate-800/40">
              <div className="flex items-center gap-2">
                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold ${
                  isLight ? "bg-slate-100 text-slate-900" : "bg-slate-800 text-white"
                }`}>
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isAr ? "مشاركة المنشور" : "Share Post"}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {isAr ? "انشر المحتوى عبر تطبيقاتك المفضلة" : "Share content via your favorite apps"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className={`p-2 rounded-xl transition ${isLight ? "hover:bg-slate-100 text-slate-600" : "hover:bg-slate-800 text-slate-300"}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Direct Link Section */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 block">
                {isAr ? "رابط المنشور المباشر" : "Direct Post Link"}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/community#post-${post.id}`}
                  className={`flex-1 rounded-2xl px-3.5 py-2.5 text-xs font-mono border focus:outline-none truncate ${
                    isLight ? "bg-slate-50 border-slate-300 text-slate-800" : "bg-slate-950 border-slate-700 text-slate-200"
                  }`}
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 border ${
                    copiedLink
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : isLight
                      ? "bg-slate-900 text-white border-slate-900 hover:bg-black"
                      : "bg-white text-slate-900 border-white hover:bg-slate-200"
                  }`}
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? (isAr ? "تم النسخ!" : "Copied!") : (isAr ? "نسخ" : "Copy")}</span>
                </button>
              </div>
            </div>

            {/* Real Social Apps Monochrome Grid */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-slate-400 block">
                {isAr ? "التطبيقات والمنصات" : "Apps & Platforms"}
              </label>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => handleSocialShare("whatsapp")}
                  className={`p-3 rounded-2xl border transition flex items-center justify-center gap-2.5 ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                      : "bg-slate-950 border-slate-800 hover:bg-slate-800 text-white"
                  }`}
                >
                  <WhatsAppIcon />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSocialShare("telegram")}
                  className={`p-3 rounded-2xl border transition flex items-center justify-center gap-2.5 ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                      : "bg-slate-950 border-slate-800 hover:bg-slate-800 text-white"
                  }`}
                >
                  <TelegramIcon />
                  <span>Telegram</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSocialShare("twitter")}
                  className={`p-3 rounded-2xl border transition flex items-center justify-center gap-2.5 ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                      : "bg-slate-950 border-slate-800 hover:bg-slate-800 text-white"
                  }`}
                >
                  <XTwitterIcon />
                  <span>X (Twitter)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSocialShare("facebook")}
                  className={`p-3 rounded-2xl border transition flex items-center justify-center gap-2.5 ${
                    isLight
                      ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900"
                      : "bg-slate-950 border-slate-800 hover:bg-slate-800 text-white"
                  }`}
                >
                  <FacebookIcon />
                  <span>Facebook</span>
                </button>
              </div>

              {navigator.share && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className={`w-full mt-3 py-3 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 border ${
                    isLight
                      ? "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-900"
                      : "bg-slate-800 border-slate-700 hover:bg-slate-700 text-white"
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isAr ? "خيارات مشاركة نظام الجهاز" : "System Share Sheet"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {showImageLightbox && post.imageUrl && (
        <div
          onClick={() => setShowImageLightbox(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in cursor-pointer select-none"
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex flex-col items-center justify-center">
            <div className="w-full h-full flex items-center justify-center p-2">
              <img
                src={post.imageUrl}
                alt="Full post view"
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-slate-800/80 cursor-pointer active:scale-98 transition-transform"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
