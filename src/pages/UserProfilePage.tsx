import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../components/AuthContext";
import { 
  getUserProfileByUsername, 
  getUserProfile, 
  checkIsFollowing, 
  toggleFollowUser, 
  getFollowers, 
  getFollowing,
  createSocialPost,
  toggleLikePost,
  deletePost,
  updateSocialPost,
  getUserPosts,
  submitVerificationRequest
} from "../lib/firebase";
import { compressImage } from "../lib/imageCompressor";
import { UserProfile, Mod, SocialPost } from "../types";
import { ModCard } from "../components/ModCard";
import { PostCard } from "../components/PostCard";
import { ChatModal } from "../components/ChatModal";
import { useLanguage } from "../components/LanguageContext";
import { VerifiedBadge } from "../components/VerifiedBadge";
import { useOverlayLock } from "../hooks/useOverlayLock";
import { 
  UserPlus, 
  UserCheck, 
  Package, 
  MessageSquare,
  MessageCircle, 
  Heart, 
  Loader2, 
  Trash2, 
  Send, 
  Info,
  Edit3,
  X,
  Check,
  Upload,
  ShieldCheck,
  Clock
} from "lucide-react";

export const UserProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, profile: currentProfile, updateProfileData } = useAuth();
  const { themeMode, t, language } = useLanguage();
  const isLight = themeMode === "light";

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<"mods" | "posts" | "about">("mods");
  const [userMods, setUserMods] = useState<Mod[]>([]);
  const [userPosts, setUserPosts] = useState<SocialPost[]>([]);

  // New post input
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostImagePreview, setNewPostImagePreview] = useState("");
  const [compressingImage, setCompressingImage] = useState(false);
  const [creatingPost, setCreatingPost] = useState(false);

  // Edit post state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editImagePreview, setEditImagePreview] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Followers Modal
  const [showFollowersModal, setShowFollowersModal] = useState<"followers" | "following" | null>(null);
  const [followersList, setFollowersList] = useState<UserProfile[]>([]);

  // Direct Messaging Modal
  const [showChatModal, setShowChatModal] = useState(false);

  // Avatar Modal State
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  // Verification request state
  const [submittingVerification, setSubmittingVerification] = useState(false);

  const handleApplyVerification = async () => {
    if (!profile || submittingVerification) return;
    try {
      setSubmittingVerification(true);
      await submitVerificationRequest(profile, userMods.length, userPosts.length);
      setProfile((prev) => prev ? {
        ...prev,
        verificationRequested: true,
        verificationStatus: "pending"
      } : null);
      alert("تم تقديم طلب توثيق الحساب بنجاح! سيتم مراجعته من قبل إدارة المنصة.");
    } catch (e) {
      console.error(e);
      alert("حدث خطأ أثناء تقديم طلب التوثيق.");
    } finally {
      setSubmittingVerification(false);
    }
  };

  // Edit Profile Modal State
  const [showEditModal, setShowEditModal] = useState(false);

  // Lock top and bottom bars when profile modals are open
  useOverlayLock(Boolean(showEditModal || showFollowersModal || showChatModal || showAvatarModal));
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editPhotoURL, setEditPhotoURL] = useState("");
  const [editCoverURL, setEditCoverURL] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [compressingProfilePhoto, setCompressingProfilePhoto] = useState(false);

  const handleProfilePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingProfilePhoto(true);
      const compressed = await compressImage(file, 800, 0.75);
      setEditPhotoURL(compressed);
    } catch (err) {
      console.error(err);
    } finally {
      setCompressingProfilePhoto(false);
    }
  };

  useEffect(() => {
    if (showFollowersModal || showEditModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showFollowersModal, showEditModal]);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      if (!username) return;

      let p: UserProfile | null = null;
      if (username.startsWith("uid_")) {
        p = await getUserProfile(username.replace("uid_", ""));
      } else {
        p = await getUserProfileByUsername(username);
      }

      setProfile(p);

      if (p) {
        setEditDisplayName(p.displayName || "");
        setEditBio(p.bio || "");
        setEditAge(p.age ? String(p.age) : "");
        setEditPhotoURL(p.photoURL || "");
        setEditCoverURL(p.coverURL || "");

        if (currentUser) {
          const following = await checkIsFollowing(currentUser.uid, p.uid);
          setIsFollowing(following);
        }

        // Fetch User Posts
        try {
          const posts = await getUserPosts(p.uid);
          setUserPosts(posts);
        } catch (e) {
          console.error("Error fetching user posts:", e);
        }

        // Fetch Mods
        try {
          const res = await fetch("/api/mods");
          if (res.ok) {
            const allMods: Mod[] = await res.json();
            const filtered = allMods.filter(
              (m) => m.authorId === p?.uid || (m.uploaderEmail && m.uploaderEmail === p?.email)
            );
            setUserMods(filtered);
          }
        } catch (e) {
          console.error("Error fetching user mods:", e);
        }
      }

      setLoading(false);
    };

    loadProfile();
  }, [username, currentUser]);

  const handleToggleFollow = async () => {
    if (!currentUser || !profile || followLoading || currentUser.uid === profile.uid) return;
    try {
      setFollowLoading(true);
      const nowFollowing = await toggleFollowUser(currentUser.uid, profile.uid);
      setIsFollowing(nowFollowing);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followersCount: Math.max(0, (prev.followersCount || 0) + (nowFollowing ? 1 : -1)),
            }
          : null
      );
    } catch (e) {
      console.error(e);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !profile) return;

    try {
      setSavingProfile(true);
      const updatedData = {
        displayName: editDisplayName.trim() || profile.displayName,
        bio: editBio.trim(),
        age: editAge ? parseInt(editAge) || undefined : undefined,
        photoURL: editPhotoURL.trim() || profile.photoURL,
        coverURL: editCoverURL.trim() || profile.coverURL,
      };

      await updateProfileData(updatedData);
      setProfile((prev) => prev ? { ...prev, ...updatedData } : null);
      setShowEditModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, isEditMode = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressingImage(true);
      const compressed = await compressImage(file, 1000, 0.75);
      if (isEditMode) {
        setEditImagePreview(compressed);
      } else {
        setNewPostImagePreview(compressed);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCompressingImage(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentProfile || !newPostContent.trim()) return;

    try {
      setCreatingPost(true);
      const post = await createSocialPost({
        authorId: currentProfile.uid,
        authorName: currentProfile.displayName,
        authorUsername: currentProfile.username,
        authorAvatar: currentProfile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentProfile.uid}`,
        content: newPostContent.trim(),
        imageUrl: newPostImagePreview || undefined,
      });

      setUserPosts((prev) => [post, ...prev]);
      setNewPostContent("");
      setNewPostImagePreview("");
    } catch (e) {
      console.error(e);
    } finally {
      setCreatingPost(false);
    }
  };

  const handleStartEdit = (post: SocialPost) => {
    setEditingPostId(post.id);
    setEditContent(post.content);
    setEditImagePreview(post.imageUrl || "");
  };

  const handleSaveEdit = async (postId: string) => {
    if (!currentUser || !editContent.trim()) return;

    try {
      setSavingEdit(true);
      const finalImg = editImagePreview || undefined;
      await updateSocialPost(postId, currentUser.uid, {
        content: editContent.trim(),
        imageUrl: finalImg,
      });

      setUserPosts((prev) =>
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

  const handleLikePost = async (postId: string) => {
    if (!currentUser) return;
    try {
      const { liked, count } = await toggleLikePost(postId, currentUser.uid);
      setUserPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likesCount: count,
                likedBy: liked
                  ? [...p.likedBy, currentUser.uid]
                  : p.likedBy.filter((id) => id !== currentUser.uid),
              }
            : p
        )
      );
    } catch (e) {
      console.error(e);
    }
  };

  // Delete confirmation modal state
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  const confirmDeletePostAction = async () => {
    if (!currentUser || !deletingPostId) return;
    try {
      await deletePost(deletingPostId, currentUser.uid);
      setUserPosts((prev) => prev.filter((p) => p.id !== deletingPostId));
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingPostId(null);
    }
  };

  const openFollowList = async (type: "followers" | "following") => {
    if (!profile) return;
    setShowFollowersModal(type);
    if (type === "followers") {
      const list = await getFollowers(profile.uid);
      setFollowersList(list);
    } else {
      const list = await getFollowing(profile.uid);
      setFollowersList(list);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-[60vh] flex items-center justify-center gap-2 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        <span className="text-xs">{t("loading")}</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-slate-400">
        <h2 className="text-base font-bold text-slate-200 mb-2">{t("userNotFound")}</h2>
        <Link to="/" className="inline-block px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold">
          {t("home")}
        </Link>
      </div>
    );
  }

  const isOwnProfile = currentUser?.uid === profile.uid;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Profile Card Header */}
      <div className={`border rounded-3xl overflow-hidden shadow-xl mb-6 ${
        isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
      }`}>
        {/* Cover Photo */}
        <div className="h-36 sm:h-44 w-full relative bg-slate-800">
          <img
            src={profile.coverURL || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80"}
            alt="Cover"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>

        {/* Profile Info Row */}
        <div className="px-5 pb-5">
          {/* Avatar & Action Button Row */}
          <div className="flex items-end justify-between gap-3 -mt-10 sm:-mt-12 mb-3">
            {/* Avatar Logo */}
            <button
              type="button"
              onClick={() => setShowAvatarModal(true)}
              className="relative group shrink-0 focus:outline-none"
              title="اضغط لمعاينة صورة البروفايل"
            >
              <img
                src={profile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${profile.uid}`}
                alt={profile.displayName}
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover ring-4 shadow-xl bg-slate-800 transition-transform group-hover:scale-105 ${
                  isLight ? "ring-white" : "ring-slate-900"
                }`}
              />
            </button>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              {isOwnProfile ? (
                <button
                  onClick={() => setShowEditModal(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-900" : "bg-slate-800 hover:bg-slate-700 text-white"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t("editBtn")}</span>
                </button>
              ) : currentUser && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowChatModal(true)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                      isLight
                        ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-900"
                        : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-white"
                    }`}
                    title={language === "ar" ? "مراسلة" : "Message"}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{language === "ar" ? "مراسلة" : "Message"}</span>
                  </button>

                  <button
                    onClick={handleToggleFollow}
                    disabled={followLoading}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 min-w-[100px] justify-center border ${
                      isFollowing
                        ? "bg-slate-800 border-slate-700 text-slate-300"
                        : isLight
                        ? "bg-slate-900 border-slate-900 hover:bg-black text-white"
                        : "bg-white border-white hover:bg-slate-200 text-slate-900"
                    }`}
                  >
                    {followLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("followingBtn")}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("follow")}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Display Name & Handle (On solid background, zero overlap with banner) */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className={`text-base sm:text-lg font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                {profile.displayName}
              </h1>
              {profile.isVerified && (
                <VerifiedBadge className="w-4 h-4 text-blue-500 shrink-0" />
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono">@{profile.username}</p>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className={`mt-3 text-xs leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              {profile.bio}
            </p>
          )}

          {/* Stats Bar */}
          <div className={`flex items-center gap-5 mt-4 pt-3 border-t text-xs ${
            isLight ? "border-slate-100" : "border-slate-800"
          }`}>
            <button
              onClick={() => openFollowList("followers")}
              className="text-slate-400 hover:text-white transition flex items-center gap-1"
            >
              <strong className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{profile.followersCount || 0}</strong>
              <span>{t("followers")}</span>
            </button>

            <button
              onClick={() => openFollowList("following")}
              className="text-slate-400 hover:text-white transition flex items-center gap-1"
            >
              <strong className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{profile.followingCount || 0}</strong>
              <span>{t("following")}</span>
            </button>

            <div className="text-slate-400 flex items-center gap-1">
              <strong className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{userMods.length}</strong>
              <span>{t("modsCount")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className={`flex items-center gap-2 border-b mb-6 pb-2 ${isLight ? "border-slate-200" : "border-slate-800"}`}>
        <button
          onClick={() => setActiveTab("mods")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === "mods"
              ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>{t("modsCount")} ({userMods.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("posts")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === "posts"
              ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{t("postsCount")} ({userPosts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("about")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
            activeTab === "about"
              ? isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          <span>{t("about")}</span>
        </button>
      </div>

      {/* Tab Content: Mods */}
      {activeTab === "mods" && (
        <div>
          {userMods.length === 0 ? (
            <div className={`p-8 text-center border rounded-2xl text-xs ${
              isLight ? "bg-white border-slate-200 text-slate-500" : "bg-slate-900 border-slate-800 text-slate-400"
            }`}>
              {t("noModsForUser")}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {userMods.map((mod) => (
                <ModCard key={mod.id} mod={mod} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Social Posts */}
      {activeTab === "posts" && (
        <div className="space-y-4">
          {isOwnProfile && (
            <form onSubmit={handleCreatePost} className={`p-4 border rounded-2xl space-y-3 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"
            }`}>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  placeholder={t("writePost")}
                  className={`flex-1 border rounded-xl px-3 py-2 text-xs focus:outline-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />

                <label
                  htmlFor="profile-post-image"
                  className={`cursor-pointer p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1 ${
                    isLight ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700" : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                  }`}
                >
                  <Upload className="w-4 h-4" />
                </label>
                <input
                  id="profile-post-image"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileSelect(e, false)}
                  className="hidden"
                />

                <button
                  type="submit"
                  disabled={creatingPost || compressingImage || !newPostContent.trim()}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition flex items-center gap-1"
                >
                  {creatingPost ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{t("postBtn")}</span>
                </button>
              </div>

              {newPostImagePreview && (
                <div className="relative rounded-xl overflow-hidden max-h-36 border border-slate-700 bg-black/40 w-fit">
                  <img src={newPostImagePreview} alt="Preview" className="h-28 object-cover rounded-xl" />
                  <button
                    type="button"
                    onClick={() => setNewPostImagePreview("")}
                    className="absolute top-1 right-1 p-1 bg-black/70 text-white rounded-full hover:bg-red-600 transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </form>
          )}

          {userPosts.length === 0 ? (
            <div className={`p-8 text-center border rounded-2xl text-xs ${
              isLight ? "bg-white border-slate-200 text-slate-500" : "bg-slate-900 border-slate-800 text-slate-400"
            }`}>
              {t("noPostsYet")}
            </div>
          ) : (
            userPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                authorProfile={profile}
                currentUser={currentUser}
                currentProfile={currentProfile}
                onLike={handleLikePost}
                onDelete={(postId) => setDeletingPostId(postId)}
                onPostUpdated={(updatedData) => {
                  setUserPosts((prev) =>
                    prev.map((p) => (p.id === updatedData.id ? { ...p, ...updatedData } : p))
                  );
                }}
              />
            ))
          )}
        </div>
      )}

      {/* Tab Content: About */}
      {activeTab === "about" && (
        <div className={`p-5 border rounded-2xl space-y-3 text-xs ${
          isLight ? "bg-white border-slate-200 text-slate-700" : "bg-slate-900 border-slate-800 text-slate-300"
        }`}>
          <div className="flex justify-between py-1 border-b border-slate-800/20">
            <span className="text-slate-400">{t("displayName")}</span>
            <span className="font-bold">{profile.displayName}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-800/20">
            <span className="text-slate-400">{t("usernameLabel")}</span>
            <span className="font-mono">@{profile.username}</span>
          </div>
          {profile.age && (
            <div className="flex justify-between py-1 border-b border-slate-800/20">
              <span className="text-slate-400">{t("age")}</span>
              <span>{profile.age}</span>
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Full Screen Page */}
      {showEditModal && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 md:p-6 flex flex-col items-center justify-center min-h-[100dvh]">
          <div className={`rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6 border my-auto max-h-[92dvh] overflow-y-auto ${
            isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
          }`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-800/40">
              <h3 className="text-sm font-bold">{t("editProfile")}</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold block mb-1">{t("displayName")}</label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold block mb-1">{t("bio")}</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none resize-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold block mb-1">{t("age")}</label>
                <input
                  type="number"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold block mb-1">{t("photoURL")}</label>
                <div className="flex items-center gap-3 mb-2">
                  <img
                    src={editPhotoURL || currentUser?.photoURL || (profile ? `https://api.dicebear.com/7.x/bottts/svg?seed=${profile.uid}` : "")}
                    alt="Avatar preview"
                    className="w-12 h-12 rounded-2xl object-cover border border-slate-700/50 bg-slate-800 shrink-0 shadow-inner"
                  />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <label
                      htmlFor="user-edit-photo-upload"
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        isLight
                          ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                          : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-white"
                      }`}
                    >
                      {compressingProfilePhoto ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{t("uploadImageFromDevice")}</span>
                    </label>
                    <input
                      id="user-edit-photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePhotoSelect}
                      className="hidden"
                    />

                    {currentUser?.photoURL && editPhotoURL !== currentUser.photoURL && (
                      <button
                        type="button"
                        onClick={() => setEditPhotoURL(currentUser.photoURL || "")}
                        className="text-[10px] text-blue-400 hover:underline text-right"
                      >
                        {t("useGooglePhoto")}
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={editPhotoURL}
                  onChange={(e) => setEditPhotoURL(e.target.value)}
                  placeholder={t("orDirectImageUrl")}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold block mb-1">{t("coverURL")}</label>
                <input
                  type="text"
                  value={editCoverURL}
                  onChange={(e) => setEditCoverURL(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                    isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-slate-800 border-slate-700 text-white"
                  }`}
                />
              </div>

              {/* Account Verification Section inside Edit Profile Modal */}
              <div className={`p-3 rounded-2xl border space-y-2 mt-4 ${
                isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/40 border-slate-700/60"
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-blue-400" />
                    <span>توثيق الحساب</span>
                  </div>
                  {profile?.isVerified ? (
                    <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20 flex items-center gap-1">
                      <VerifiedBadge className="w-3 h-3 text-blue-400" />
                      <span>حسابك موثق</span>
                    </span>
                  ) : profile?.verificationRequested || profile?.verificationStatus === "pending" ? (
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>طلبك قيد المراجعة</span>
                    </span>
                  ) : null}
                </div>

                {!profile?.isVerified && !profile?.verificationRequested && profile?.verificationStatus !== "pending" && (
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] text-slate-400 leading-snug">
                      احصل على الشارة الزرقاء الموثقة لحسابك. يتطلب التوثيق الحصول على 100 متابع على الأقل.
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-slate-400 font-mono">
                        المتابعون الحاليون: <strong className={isLight ? "text-slate-900" : "text-white"}>{profile?.followersCount || 0}/100</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyVerification}
                        disabled={submittingVerification || (profile?.followersCount || 0) < 100}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                          (profile?.followersCount || 0) >= 100
                            ? "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20"
                            : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50"
                        }`}
                      >
                        {submittingVerification ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        <span>طلب التوثيق</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className={`w-full py-2.5 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 ${
                  isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"
                }`}
              >
                {savingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{t("saveProfile")}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Followers Modal */}
      {showFollowersModal && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 backdrop-blur-md p-2 sm:p-4 flex flex-col items-center justify-center min-h-[100dvh]">
          <div className={`rounded-3xl max-w-md w-full p-6 shadow-2xl border my-auto space-y-4 max-h-[92dvh] flex flex-col ${
            isLight ? "bg-white border-slate-200 text-slate-900" : "bg-slate-900 border-slate-800 text-white"
          }`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-800/40">
              <h3 className="text-sm font-bold">
                {showFollowersModal === "followers" ? t("followers") : t("following")}
              </h3>
              <button onClick={() => setShowFollowersModal(null)} className="p-1.5 rounded-xl text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin">
              {followersList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">{t("noUsersFound")}</p>
              ) : (
                followersList.map((f) => (
                  <Link
                    key={f.uid}
                    to={`/user/${f.username}`}
                    onClick={() => setShowFollowersModal(null)}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl transition border ${
                      isLight ? "hover:bg-slate-50 border-slate-200" : "hover:bg-slate-800/60 border-slate-800"
                    }`}
                  >
                    <img src={f.photoURL} alt={f.displayName} className="w-10 h-10 rounded-xl object-cover bg-slate-800 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold">{f.displayName}</h4>
                      <p className="text-[10px] text-slate-400 font-mono">@{f.username}</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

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
      {/* Avatar Preview Modal */}
      {showAvatarModal && (
        <div
          onClick={() => setShowAvatarModal(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200 cursor-pointer select-none"
        >
          <div className="relative max-w-sm w-full flex flex-col items-center justify-center">
            <div className="aspect-square w-72 h-72 sm:w-80 sm:h-80 rounded-2xl overflow-hidden shadow-2xl border-2 border-slate-700/80 bg-slate-900 active:scale-98 transition-transform">
              <img
                src={profile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${profile.uid}`}
                alt={profile.displayName}
                className="w-full h-full object-cover cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
      {/* Direct Chat Modal */}
      <ChatModal
        isOpen={showChatModal}
        onClose={() => setShowChatModal(false)}
        currentUser={currentUser}
        currentProfile={currentProfile}
        targetUser={profile}
      />
    </div>
  );
};
