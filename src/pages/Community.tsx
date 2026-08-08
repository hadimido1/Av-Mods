import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../components/AuthContext";
import { 
  collection, 
  query, 
  getDocs, 
  orderBy, 
  limit 
} from "firebase/firestore";
import { 
  db, 
  createSocialPost, 
  toggleLikePost, 
  toggleFollowUser, 
  checkIsFollowing, 
  deletePost, 
  updateSocialPost,
  getAuthorsMap
} from "../lib/firebase";
import { compressImage } from "../lib/imageCompressor";
import { SocialPost, UserProfile } from "../types";
import { PostCard } from "../components/PostCard";
import { 
  Users, 
  MessageSquare, 
  Send, 
  UserPlus, 
  UserCheck, 
  Loader2, 
  Image as ImageIcon,
  Award,
  Trash2,
  X,
  Upload,
  Check
} from "lucide-react";
import { useLanguage } from "../components/LanguageContext";

export const CommunityPage: React.FC = () => {
  const { user: currentUser, profile: currentProfile } = useAuth();
  const { t, themeMode } = useLanguage();
  const isLight = themeMode === "light";

  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [creators, setCreators] = useState<UserProfile[]>([]);
  const [authorsMap, setAuthorsMap] = useState<Record<string, UserProfile>>({});
  const [loading, setLoading] = useState(true);

  // New post form state
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [compressingImage, setCompressingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [posting, setPosting] = useState(false);

  // Editing post state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editImagePreview, setEditImagePreview] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Follow states for creators sidebar
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      // Fetch Recent Posts
      try {
        let postsData: SocialPost[] = [];
        try {
          const postsQ = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(25));
          const postsSnap = await getDocs(postsQ);
          postsData = postsSnap.docs.map((d) => d.data() as SocialPost);
        } catch (err) {
          console.warn("Ordered posts query failed, trying unordered query:", err);
          const fallbackSnap = await getDocs(collection(db, "posts"));
          postsData = fallbackSnap.docs.map((d) => d.data() as SocialPost);
          postsData.sort((a, b) => b.createdAt - a.createdAt);
        }
        setPosts(postsData);

        const aMap = await getAuthorsMap(postsData.map((p) => p.authorId));
        setAuthorsMap(aMap);
      } catch (e) {
        console.warn("Posts fetch error:", e);
      }

      // Fetch Creators
      try {
        const creatorsQ = query(collection(db, "users"), limit(10));
        const creatorsSnap = await getDocs(creatorsQ);
        const creatorsData = creatorsSnap.docs.map((d) => d.data() as UserProfile);
        setCreators(creatorsData);

        if (currentUser) {
          const map: Record<string, boolean> = {};
          for (const c of creatorsData) {
            if (c.uid !== currentUser.uid) {
              map[c.uid] = await checkIsFollowing(currentUser.uid, c.uid);
            }
          }
          setFollowedMap(map);
        }
      } catch (e) {
        console.error("Creators fetch error:", e);
      }

      setLoading(false);
    };

    fetchData();
  }, [currentUser]);

  // Handle direct image file upload and compression
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isEditMode = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingImage(true);
      setImageError("");
      const compressedDataUrl = await compressImage(file, 1000, 0.75);
      
      if (isEditMode) {
        setEditImagePreview(compressedDataUrl);
        setEditImageUrl(compressedDataUrl);
      } else {
        setImagePreview(compressedDataUrl);
        setImageUrl(compressedDataUrl);
      }
    } catch (err: any) {
      setImageError(err?.message || "فشل تحميل الصورة");
    } finally {
      setCompressingImage(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentProfile || !content.trim()) return;

    try {
      setPosting(true);
      const post = await createSocialPost({
        authorId: currentProfile.uid,
        authorName: currentProfile.displayName,
        authorUsername: currentProfile.username,
        authorAvatar: currentProfile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentProfile.uid}`,
        content: content.trim(),
        imageUrl: imagePreview || imageUrl.trim() || undefined,
      });

      setPosts((prev) => [post, ...prev]);
      setContent("");
      setImageUrl("");
      setImagePreview("");
      setImageError("");
    } catch (e) {
      console.error(e);
    } finally {
      setPosting(false);
    }
  };

  const handleStartEdit = (post: SocialPost) => {
    setEditingPostId(post.id);
    setEditContent(post.content);
    setEditImageUrl(post.imageUrl || "");
    setEditImagePreview(post.imageUrl || "");
  };

  const handleSaveEdit = async (postId: string) => {
    if (!currentUser || !editContent.trim()) return;

    try {
      setSavingEdit(true);
      const finalImg = editImagePreview || editImageUrl.trim() || undefined;
      await updateSocialPost(postId, currentUser.uid, {
        content: editContent.trim(),
        imageUrl: finalImg,
      });

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, content: editContent.trim(), imageUrl: finalImg }
            : p
        )
      );
      setEditingPostId(null);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete confirmation modal state
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  const confirmDeletePostAction = async () => {
    if (!currentUser || !deletingPostId) return;
    try {
      await deletePost(deletingPostId, currentUser.uid);
      setPosts((prev) => prev.filter((p) => p.id !== deletingPostId));
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingPostId(null);
    }
  };

  const handleLike = async (postId: string) => {
    if (!currentUser) return;
    try {
      const { liked, count } = await toggleLikePost(postId, currentUser.uid);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likesCount: count,
                likedBy: liked ? [...p.likedBy, currentUser.uid] : p.likedBy.filter((id) => id !== currentUser.uid),
              }
            : p
        )
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!currentUser || targetUid === currentUser.uid) return;
    try {
      const isNowFollowing = await toggleFollowUser(currentUser.uid, targetUid);
      setFollowedMap((prev) => ({ ...prev, [targetUid]: isNowFollowing }));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 space-y-4">
      
      {/* Page Header */}
      <div className={`flex items-center justify-between border-b pb-3 ${
        isLight ? "border-slate-200" : "border-slate-800"
      }`}>
        <h1 className={`text-base font-bold flex items-center gap-2 ${
          isLight ? "text-slate-900" : "text-white"
        }`}>
          <Users className="w-5 h-5" />
          <span>{t("communityTitle")}</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Main Feed Column */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Post Creation Box */}
          {currentUser && currentProfile ? (
            <form onSubmit={handleCreatePost} className={`p-4 border rounded-2xl shadow-sm space-y-3 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="flex items-start gap-2.5">
                <img
                  src={currentProfile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentProfile.uid}`}
                  alt="Avatar"
                  className="w-9 h-9 rounded-xl object-cover bg-slate-200 shrink-0"
                />
                <textarea
                  rows={2}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t("postPlaceholder")}
                  className={`flex-1 rounded-xl p-2.5 text-xs focus:outline-none resize-none border ${
                    isLight 
                      ? "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400" 
                      : "bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                  }`}
                />
              </div>

              {/* Image Preview Thumbnail */}
              {imagePreview && (
                <div className="relative rounded-xl overflow-hidden max-h-48 border border-slate-700 bg-black/40 w-fit">
                  <img src={imagePreview} alt="Preview" className="h-36 object-cover rounded-xl" />
                  <button
                    type="button"
                    onClick={() => { setImagePreview(""); setImageUrl(""); }}
                    className="absolute top-1.5 right-1.5 p-1 bg-black/70 text-white rounded-full hover:bg-red-600 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {imageError && (
                <p className="text-[11px] text-red-500 font-bold">{imageError}</p>
              )}

              {/* Action Bar: Direct File Upload + URL Option + Submit */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <label 
                    htmlFor="post-image-file"
                    className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                      isLight 
                        ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700" 
                        : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                    }`}
                  >
                    {compressingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{t("uploadImage")}</span>
                  </label>
                  <input
                    id="post-image-file"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, false)}
                    className="hidden"
                  />
                  
                  <span className="text-[10px] text-slate-400 hidden sm:inline">{t("orUrlText")}</span>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImagePreview(e.target.value);
                    }}
                    placeholder={t("imageUrlPlaceholder")}
                    className={`border rounded-xl px-2.5 py-1 text-xs focus:outline-none hidden sm:block w-36 ${
                      isLight
                        ? "bg-slate-50 border-slate-200 text-slate-900"
                        : "bg-slate-800 border-slate-700 text-white"
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={posting || compressingImage || !content.trim()}
                  className={`px-4 py-1.5 font-bold rounded-xl text-xs transition flex items-center gap-1.5 ${
                    isLight ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-white text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{t("postBtn")}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className={`p-4 rounded-xl text-center text-xs border ${
              isLight ? "bg-slate-50 border-slate-200 text-slate-700" : "bg-slate-900 border-slate-800 text-slate-300"
            }`}>
              {t("loginToShare")}
            </div>
          )}

          {/* Posts Feed */}
          {loading ? (
            <div className="p-10 text-center text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs">{t("loading")}</span>
            </div>
          ) : posts.length === 0 ? (
            <div className={`p-10 text-center border rounded-2xl ${
              isLight ? "bg-white border-slate-200 text-slate-500" : "bg-slate-900 border-slate-800 text-slate-400"
            }`}>
              <MessageSquare className="w-8 h-8 mx-auto text-slate-400 mb-1" />
              <p className="text-xs">{t("noPosts")}</p>
            </div>
          ) : (
            posts.map((post) => {
              const authorProfile = authorsMap[post.authorId] || (currentProfile?.uid === post.authorId ? currentProfile : null);

              return (
                <PostCard
                  key={post.id}
                  post={post}
                  authorProfile={authorProfile}
                  currentUser={currentUser}
                  currentProfile={currentProfile}
                  onLike={handleLike}
                  onDelete={(postId) => setDeletingPostId(postId)}
                  onPostUpdated={(updatedData) => {
                    setPosts((prev) =>
                      prev.map((p) => (p.id === updatedData.id ? { ...p, ...updatedData } : p))
                    );
                  }}
                />
              );
            })
          )}
        </div>

        {/* Sidebar: Recommended Creators */}
        <div className="space-y-4">
          <div className={`p-4 border rounded-2xl shadow-sm space-y-3 ${
            isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
          }`}>
            <div className={`flex items-center gap-2 border-b pb-2 ${
              isLight ? "border-slate-100" : "border-slate-800"
            }`}>
              <Award className="w-4 h-4" />
              <h3 className={`text-xs font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{t("topCreators")}</h3>
            </div>

            <div className="space-y-2">
              {creators.map((creator) => {
                const isMe = currentUser?.uid === creator.uid;
                const isFollowing = followedMap[creator.uid];

                return (
                  <div key={creator.uid} className={`flex items-center justify-between gap-2 p-1.5 rounded-xl transition ${
                    isLight ? "hover:bg-slate-50" : "hover:bg-slate-800/60"
                  }`}>
                    <Link to={`/user/${creator.username}`} className="flex items-center gap-2 min-w-0">
                      <img
                        src={creator.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${creator.uid}`}
                        alt={creator.displayName}
                        className="w-8 h-8 rounded-lg object-cover bg-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className={`text-xs font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>{creator.displayName}</h4>
                        <p className="text-[10px] text-slate-400 font-mono truncate">@{creator.username}</p>
                      </div>
                    </Link>

                    {/* ONLY show Follow button if NOT myself */}
                    {!isMe && currentUser && (
                      <button
                        onClick={() => handleToggleFollow(creator.uid)}
                        className={`p-1.5 rounded-lg text-xs font-bold transition shrink-0 ${
                          isFollowing
                            ? isLight ? "bg-slate-100 text-slate-700" : "bg-slate-800 text-slate-300"
                            : isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                        }`}
                      >
                        {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Delete Post Modal */}
      {deletingPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className={`rounded-3xl max-w-xs w-full p-5 shadow-2xl border text-center space-y-4 ${
            isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold">{t("confirmDeletePost")}</h3>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setDeletingPostId(null)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                  isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {t("cancel")}
              </button>
              <button
                onClick={confirmDeletePostAction}
                className="flex-1 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition"
              >
                {t("confirmDelete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
