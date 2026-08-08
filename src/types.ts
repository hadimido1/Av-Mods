export interface Mod {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  modelUrl?: string; // 3D GLB/GLTF model URL
  mediafireUrl: string;
  category?: string;
  createdAt: number;
  downloads?: number;
  rating?: number;
  version?: string;
  size?: string;
  uploaderEmail?: string;
  authorId?: string;
  authorName?: string;
  authorUsername?: string;
  authorAvatar?: string;
  isDeleted?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  age?: number | string;
  bio?: string;
  photoURL?: string;
  coverURL?: string;
  createdAt: number;
  followersCount?: number;
  followingCount?: number;
  modsCount?: number;
  isProfileComplete?: boolean;
  isVerified?: boolean;
  verificationRequested?: boolean;
  verificationStatus?: "pending" | "approved" | "rejected";
}

export interface VerificationRequest {
  id: string;
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  followersCount: number;
  modsCount: number;
  postsCount: number;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  imageUrl?: string;
  modId?: string;
  modTitle?: string;
  likesCount: number;
  likedBy: string[]; // array of user UIDs
  commentsCount?: number;
  sharesCount?: number;
  createdAt: number;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  createdAt: number;
}

export interface FollowRelation {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  senderUid: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string;
  type: "follow" | "like" | "comment";
  postId?: string;
  postSnippet?: string;
  read: boolean;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderUid: string;
  text: string;
  createdAt: number;
}

export interface ChatConversation {
  id: string;
  participants: string[];
  participantProfiles?: Record<string, Partial<UserProfile>>;
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number;
}


