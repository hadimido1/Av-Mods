import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut, 
  onAuthStateChanged,
  User 
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  collection, 
  query, 
  where, 
  getDocs, 
  deleteDoc, 
  orderBy, 
  limit, 
  onSnapshot,
  increment
} from "firebase/firestore";
import { UserProfile, SocialPost, PostComment, FollowRelation, Mod, NotificationItem, ChatMessage, ChatConversation } from "../types";

import firebaseConfigJson from "../../firebase-applet-config.json";

const defaultProjectId = firebaseConfigJson.projectId || "av-mods";
const currentProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultProjectId;

const firebaseConfig = {
  projectId: currentProjectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain || `${currentProjectId}.firebaseapp.com`,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket || `${currentProjectId}.firebasestorage.app`,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId,
};

const targetDbId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID ||
  (firebaseConfigJson.firestoreDatabaseId && firebaseConfigJson.firestoreDatabaseId !== "(default)" ? firebaseConfigJson.firestoreDatabaseId : undefined);

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = targetDbId && targetDbId !== "(default)" ? getFirestore(app, targetDbId) : getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google popup", error);
    throw error;
  }
};

export const signInWithGoogleRedirect = async () => {
  try {
    await signInWithRedirect(auth, googleProvider);
  } catch (error) {
    console.error("Error signing in with Google redirect", error);
    throw error;
  }
};

export const checkRedirectResult = async () => {
  try {
    const result = await getRedirectResult(auth);
    return result?.user || null;
  } catch (error) {
    console.error("Error getting redirect result", error);
    throw error;
  }
};

export const signOutUser = async () => {
  await signOut(auth);
};

// User Profile Helpers
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      return userDoc.data() as UserProfile;
    }
    return null;
  } catch (e) {
    console.error("Error getting user profile:", e);
    return null;
  }
};

export const getUserProfileByUsername = async (username: string): Promise<UserProfile | null> => {
  try {
    const cleanUsername = username.toLowerCase().replace("@", "").trim();
    const q = query(collection(db, "users"), where("username", "==", cleanUsername));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as UserProfile;
    }
    return null;
  } catch (e) {
    console.error("Error finding user by username:", e);
    return null;
  }
};

export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  try {
    const userRef = doc(db, "users", profile.uid);
    await setDoc(userRef, {
      ...profile,
      username: profile.username.toLowerCase().replace("@", "").trim()
    }, { merge: true });
  } catch (e) {
    console.error("Error saving user profile:", e);
    throw e;
  }
};

// Check username availability
export const isUsernameAvailable = async (username: string, currentUid: string): Promise<boolean> => {
  const clean = username.toLowerCase().replace("@", "").trim();
  if (!clean) return false;
  const q = query(collection(db, "users"), where("username", "==", clean));
  const snap = await getDocs(q);
  if (snap.empty) return true;
  return snap.docs[0].data().uid === currentUid;
};

// Followers System
export const toggleFollowUser = async (currentUid: string, targetUid: string): Promise<boolean> => {
  if (currentUid === targetUid) return false;
  const followId = `${currentUid}_${targetUid}`;
  const followRef = doc(db, "follows", followId);
  const snap = await getDoc(followRef);

  const currentUserDoc = doc(db, "users", currentUid);
  const targetUserDoc = doc(db, "users", targetUid);

  if (snap.exists()) {
    // Unfollow
    await deleteDoc(followRef);
    
    // Decrement counts safely
    const curP = await getUserProfile(currentUid);
    const tarP = await getUserProfile(targetUid);
    if (curP) {
      await updateDoc(currentUserDoc, { followingCount: Math.max(0, (curP.followingCount || 1) - 1) });
    }
    if (tarP) {
      await updateDoc(targetUserDoc, { followersCount: Math.max(0, (tarP.followersCount || 1) - 1) });
    }
    return false; // Now unfollowed
  } else {
    // Follow
    await setDoc(followRef, {
      id: followId,
      followerId: currentUid,
      followingId: targetUid,
      createdAt: Date.now()
    });

    const curP = await getUserProfile(currentUid);
    const tarP = await getUserProfile(targetUid);
    if (curP) {
      await updateDoc(currentUserDoc, { followingCount: (curP.followingCount || 0) + 1 });
      // Notify target user of new follower
      await createNotification(
        targetUid,
        {
          uid: curP.uid,
          displayName: curP.displayName,
          username: curP.username,
          photoURL: curP.photoURL
        },
        "follow"
      );
    }
    if (tarP) {
      await updateDoc(targetUserDoc, { followersCount: (tarP.followersCount || 0) + 1 });
    }
    return true; // Now following
  }
};

export const checkIsFollowing = async (currentUid: string, targetUid: string): Promise<boolean> => {
  if (!currentUid || !targetUid) return false;
  const followId = `${currentUid}_${targetUid}`;
  const snap = await getDoc(doc(db, "follows", followId));
  return snap.exists();
};

export const getFollowers = async (targetUid: string): Promise<UserProfile[]> => {
  try {
    const q = query(collection(db, "follows"), where("followingId", "==", targetUid));
    const snap = await getDocs(q);
    const followerIds = snap.docs.map(d => d.data().followerId);
    if (followerIds.length === 0) return [];

    const profiles = await Promise.all(followerIds.map(id => getUserProfile(id)));
    return profiles.filter((p): p is UserProfile => p !== null);
  } catch (e) {
    console.error("Error getting followers:", e);
    return [];
  }
};

export const getFollowing = async (targetUid: string): Promise<UserProfile[]> => {
  try {
    const q = query(collection(db, "follows"), where("followerId", "==", targetUid));
    const snap = await getDocs(q);
    const followingIds = snap.docs.map(d => d.data().followingId);
    if (followingIds.length === 0) return [];

    const profiles = await Promise.all(followingIds.map(id => getUserProfile(id)));
    return profiles.filter((p): p is UserProfile => p !== null);
  } catch (e) {
    console.error("Error getting following:", e);
    return [];
  }
};

// Social Posts System
export const createSocialPost = async (postData: Omit<SocialPost, "id" | "likesCount" | "likedBy" | "createdAt">): Promise<SocialPost> => {
  const postId = Date.now().toString();
  const newPost: SocialPost = {
    ...postData,
    id: postId,
    likesCount: 0,
    likedBy: [],
    createdAt: Date.now()
  };

  await setDoc(doc(db, "posts", postId), newPost);
  return newPost;
};

export const toggleLikePost = async (postId: string, userUid: string): Promise<{ liked: boolean; count: number }> => {
  const postRef = doc(db, "posts", postId);
  const snap = await getDoc(postRef);
  if (!snap.exists()) throw new Error("Post not found");

  const post = snap.data() as SocialPost;
  const likedBy = post.likedBy || [];
  const hasLiked = likedBy.includes(userUid);

  let newLikedBy: string[];
  if (hasLiked) {
    newLikedBy = likedBy.filter(id => id !== userUid);
  } else {
    newLikedBy = [...likedBy, userUid];
  }

  const newCount = newLikedBy.length;
  await updateDoc(postRef, {
    likedBy: newLikedBy,
    likesCount: newCount
  });

  if (!hasLiked && post.authorId !== userUid) {
    const likerProfile = await getUserProfile(userUid);
    if (likerProfile) {
      await createNotification(
        post.authorId,
        {
          uid: likerProfile.uid,
          displayName: likerProfile.displayName,
          username: likerProfile.username,
          photoURL: likerProfile.photoURL
        },
        "like",
        postId,
        post.content?.slice(0, 50)
      );
    }
  }

  return { liked: !hasLiked, count: newCount };
};

export const deletePost = async (postId: string, authorUid?: string): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  await deleteDoc(postRef);
};

export const updateSocialPost = async (postId: string, authorUid: string, updates: { content?: string; imageUrl?: string }): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  const snap = await getDoc(postRef);
  if (snap.exists() && snap.data().authorId === authorUid) {
    await updateDoc(postRef, updates);
  }
};

export const addPostComment = async (
  postId: string,
  commentData: {
    authorId: string;
    authorName: string;
    authorUsername: string;
    authorAvatar: string;
    content: string;
  }
): Promise<PostComment> => {
  const commentId = Date.now().toString();
  const newComment: PostComment = {
    ...commentData,
    id: commentId,
    postId,
    createdAt: Date.now()
  };

  const commentRef = doc(db, "posts", postId, "comments", commentId);
  await setDoc(commentRef, newComment);

  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    commentsCount: increment(1)
  });

  const postSnap = await getDoc(postRef);
  if (postSnap.exists()) {
    const postData = postSnap.data() as SocialPost;
    if (postData.authorId !== commentData.authorId) {
      await createNotification(
        postData.authorId,
        {
          uid: commentData.authorId,
          displayName: commentData.authorName,
          username: commentData.authorUsername,
          photoURL: commentData.authorAvatar
        },
        "comment",
        postId,
        commentData.content.slice(0, 50)
      );
    }
  }

  return newComment;
};

export const getPostComments = async (postId: string): Promise<PostComment[]> => {
  try {
    const commentsRef = collection(db, "posts", postId, "comments");
    const q = query(commentsRef, orderBy("createdAt", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as PostComment);
  } catch (e) {
    console.error("Error fetching comments:", e);
    return [];
  }
};

export const deletePostComment = async (postId: string, commentId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, "posts", postId, "comments", commentId));
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      commentsCount: increment(-1)
    });
  } catch (e) {
    console.error("Error deleting comment:", e);
  }
};

export const incrementPostShare = async (postId: string): Promise<number> => {
  try {
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      sharesCount: increment(1)
    });
    const snap = await getDoc(postRef);
    if (snap.exists()) {
      return snap.data().sharesCount || 1;
    }
  } catch (e) {
    console.error("Error incrementing post share:", e);
  }
  return 1;
};

export const getUserPosts = async (authorUid: string): Promise<SocialPost[]> => {
  try {
    const q = query(collection(db, "posts"), where("authorId", "==", authorUid));
    const snap = await getDocs(q);
    const posts = snap.docs.map(d => d.data() as SocialPost);
    return posts.sort((a, b) => b.createdAt - a.createdAt);
  } catch (e) {
    console.error("Error getting user posts:", e);
    return [];
  }
};

export const getAuthorsMap = async (authorIds: string[]): Promise<Record<string, UserProfile>> => {
  try {
    const uniqueIds = Array.from(new Set(authorIds.filter(Boolean)));
    if (uniqueIds.length === 0) return {};
    const profiles = await Promise.all(uniqueIds.map(id => getUserProfile(id)));
    const map: Record<string, UserProfile> = {};
    profiles.forEach(p => {
      if (p) map[p.uid] = p;
    });
    return map;
  } catch (e) {
    console.error("Error fetching authors map:", e);
    return {};
  }
};

// Notifications System
export const createNotification = async (
  recipientUid: string,
  senderProfile: { uid: string; displayName: string; username: string; photoURL?: string },
  type: "follow" | "like" | "comment",
  postId?: string,
  postSnippet?: string
): Promise<void> => {
  if (!recipientUid || recipientUid === senderProfile.uid) return;
  try {
    const notifId = Date.now().toString() + "_" + Math.random().toString(36).substring(2, 6);
    const notifRef = doc(db, "notifications", notifId);
    const notificationData: NotificationItem = {
      id: notifId,
      recipientUid,
      senderUid: senderProfile.uid,
      senderName: senderProfile.displayName,
      senderUsername: senderProfile.username,
      senderAvatar: senderProfile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${senderProfile.uid}`,
      type,
      postId,
      postSnippet,
      read: false,
      createdAt: Date.now()
    };
    await setDoc(notifRef, notificationData);
  } catch (e) {
    console.error("Error creating notification:", e);
  }
};

export const getNotifications = async (recipientUid: string): Promise<NotificationItem[]> => {
  try {
    const q = query(
      collection(db, "notifications"),
      where("recipientUid", "==", recipientUid)
    );
    const snap = await getDocs(q);
    const notifs = snap.docs.map(d => d.data() as NotificationItem);
    return notifs.sort((a, b) => b.createdAt - a.createdAt);
  } catch (e) {
    console.error("Error getting notifications:", e);
    return [];
  }
};

export const markNotificationsAsRead = async (recipientUid: string): Promise<void> => {
  try {
    const q = query(
      collection(db, "notifications"),
      where("recipientUid", "==", recipientUid),
      where("read", "==", false)
    );
    const snap = await getDocs(q);
    const promises = snap.docs.map(d => updateDoc(d.ref, { read: true }));
    await Promise.all(promises);
  } catch (e) {
    console.error("Error marking notifications as read:", e);
  }
};

// Direct Chat System
export const getOrCreateChat = async (
  user1: { uid: string; displayName: string; username: string; photoURL?: string },
  user2: { uid: string; displayName: string; username: string; photoURL?: string }
): Promise<string> => {
  const chatId = [user1.uid, user2.uid].sort().join("_");
  const chatRef = doc(db, "chats", chatId);
  const snap = await getDoc(chatRef);

  if (!snap.exists()) {
    const newChat: ChatConversation = {
      id: chatId,
      participants: [user1.uid, user2.uid],
      participantProfiles: {
        [user1.uid]: {
          uid: user1.uid,
          displayName: user1.displayName,
          username: user1.username,
          photoURL: user1.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user1.uid}`
        },
        [user2.uid]: {
          uid: user2.uid,
          displayName: user2.displayName,
          username: user2.username,
          photoURL: user2.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user2.uid}`
        }
      },
      lastMessage: "",
      lastSenderId: "",
      updatedAt: Date.now()
    };
    await setDoc(chatRef, newChat);
  }
  return chatId;
};

export const sendChatMessage = async (chatId: string, senderUid: string, text: string): Promise<void> => {
  if (!text.trim()) return;
  const messageId = Date.now().toString() + "_" + Math.random().toString(36).substring(2, 6);
  const messageRef = doc(db, "chats", chatId, "messages", messageId);
  const newMsg: ChatMessage = {
    id: messageId,
    chatId,
    senderUid,
    text: text.trim(),
    createdAt: Date.now()
  };
  await setDoc(messageRef, newMsg);

  const chatRef = doc(db, "chats", chatId);
  await updateDoc(chatRef, {
    lastMessage: text.trim(),
    lastSenderId: senderUid,
    updatedAt: Date.now()
  });
};

export const listenToChatMessages = (chatId: string, callback: (messages: ChatMessage[]) => void) => {
  const messagesRef = collection(db, "chats", chatId, "messages");
  const q = query(messagesRef, orderBy("createdAt", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const msgs = snap.docs.map((d) => d.data() as ChatMessage);
      msgs.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      callback(msgs);
    },
    (err) => {
      console.error("listenToChatMessages error:", err);
      const fallbackQ = query(messagesRef);
      return onSnapshot(
        fallbackQ,
        (snap) => {
          const msgs = snap.docs.map((d) => d.data() as ChatMessage);
          msgs.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          callback(msgs);
        },
        (fallbackErr) => {
          console.warn("Fallback chat listener error:", fallbackErr);
          callback([]);
        }
      );
    }
  );
};

export const getUserChats = async (userUid: string): Promise<ChatConversation[]> => {
  try {
    const q = query(collection(db, "chats"), where("participants", "array-contains", userUid));
    const snap = await getDocs(q);
    const chats = snap.docs.map(d => d.data() as ChatConversation);
    return chats.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (e) {
    console.error("Error getting user chats:", e);
    return [];
  }
};
export const submitVerificationRequest = async (
  profile: UserProfile, 
  modsCount: number, 
  postsCount: number
): Promise<void> => {
  try {
    const reqRef = doc(db, "verificationRequests", profile.uid);
    const requestData = {
      id: profile.uid,
      uid: profile.uid,
      username: profile.username,
      displayName: profile.displayName,
      photoURL: profile.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${profile.uid}`,
      followersCount: profile.followersCount || 0,
      modsCount: modsCount || 0,
      postsCount: postsCount || 0,
      status: "pending",
      createdAt: Date.now()
    };
    await setDoc(reqRef, requestData);

    const userRef = doc(db, "users", profile.uid);
    await updateDoc(userRef, {
      verificationRequested: true,
      verificationStatus: "pending"
    });
  } catch (e) {
    console.error("Error submitting verification request:", e);
    throw e;
  }
};

export const getPendingVerificationRequests = async (): Promise<any[]> => {
  try {
    const q = query(collection(db, "verificationRequests"), where("status", "==", "pending"));
    const snap = await getDocs(q);
    const requests = snap.docs.map(d => d.data());
    return requests.sort((a, b) => b.createdAt - a.createdAt);
  } catch (e) {
    console.error("Error getting verification requests:", e);
    return [];
  }
};

export const processVerificationRequest = async (uid: string, approve: boolean): Promise<void> => {
  try {
    const reqRef = doc(db, "verificationRequests", uid);
    await updateDoc(reqRef, {
      status: approve ? "approved" : "rejected",
      processedAt: Date.now()
    });

    const userRef = doc(db, "users", uid);
    await updateDoc(userRef, {
      isVerified: approve,
      verificationRequested: false,
      verificationStatus: approve ? "approved" : "rejected"
    });
  } catch (e) {
    console.error("Error processing verification request:", e);
    throw e;
  }
};

export const setDirectUserVerification = async (identifier: string, isVerified: boolean): Promise<UserProfile | null> => {
  try {
    const clean = identifier.toLowerCase().replace("@", "").trim();
    if (!clean) return null;

    let targetProfile: UserProfile | null = await getUserProfile(clean);
    if (!targetProfile) {
      targetProfile = await getUserProfileByUsername(clean);
    }

    if (!targetProfile) return null;

    const userRef = doc(db, "users", targetProfile.uid);
    await updateDoc(userRef, {
      isVerified: isVerified,
      verificationRequested: false,
      verificationStatus: isVerified ? "approved" : "rejected"
    });

    return {
      ...targetProfile,
      isVerified: isVerified,
      verificationRequested: false,
      verificationStatus: isVerified ? "approved" : "rejected"
    };
  } catch (e) {
    console.error("Error setting direct verification:", e);
    throw e;
  }
};


