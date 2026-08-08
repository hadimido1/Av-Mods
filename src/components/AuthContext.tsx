import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth, signInWithGoogle, signInWithGoogleRedirect, checkRedirectResult, signOutUser, getUserProfile, saveUserProfile } from "../lib/firebase";
import { UserProfile } from "../types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  needsProfileSetup: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleRedirect: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfileData: (updated: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  needsProfileSetup: false,
  loginWithGoogle: async () => {},
  loginWithGoogleRedirect: async () => {},
  logout: async () => {},
  updateProfileData: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);

  const fetchProfile = async (firebaseUser: User) => {
    try {
      let p = await getUserProfile(firebaseUser.uid);
      const googlePhoto = firebaseUser.photoURL || "";

      if (!p) {
        // First time user registration profile
        const defaultUsername = (firebaseUser.email?.split("@")[0] || "user" + Date.now().toString().slice(-4)).toLowerCase().replace(/[^a-z0-9_]/g, "");
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || "",
          displayName: firebaseUser.displayName || defaultUsername,
          username: defaultUsername,
          photoURL: googlePhoto || `https://api.dicebear.com/7.x/adventurer/svg?seed=${firebaseUser.uid}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
          coverURL: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
          bio: "",
          age: "",
          createdAt: Date.now(),
          followersCount: 0,
          followingCount: 0,
          modsCount: 0,
          isProfileComplete: false,
        };
        try {
          await saveUserProfile(newProfile);
        } catch (saveErr) {
          console.warn("Could not save initial profile to Firestore:", saveErr);
        }
        setProfile(newProfile);
        setNeedsProfileSetup(true);
      } else {
        // If existing profile lacks photoURL or uses default dicebear avatar, update with Google account photo
        if ((!p.photoURL || p.photoURL.includes("dicebear.com")) && googlePhoto) {
          p.photoURL = googlePhoto;
          try {
            await saveUserProfile(p);
          } catch (saveErr) {
            console.warn("Could not update photoURL in Firestore:", saveErr);
          }
        }
        setProfile(p);
        if (!p.isProfileComplete || !p.username) {
          setNeedsProfileSetup(true);
        } else {
          setNeedsProfileSetup(false);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch profile from Firestore, using fallback profile:", err);
      const defaultUsername = (firebaseUser.email?.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "");
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        displayName: firebaseUser.displayName || defaultUsername,
        username: defaultUsername,
        photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${firebaseUser.uid}`,
        coverURL: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
        bio: "",
        createdAt: Date.now(),
        followersCount: 0,
        followingCount: 0,
        modsCount: 0,
        isProfileComplete: true,
      });
      setNeedsProfileSetup(false);
    }
  };

  useEffect(() => {
    // Check if user came back from Google Redirect sign-in
    checkRedirectResult().then(async (redirectUser) => {
      if (redirectUser) {
        await fetchProfile(redirectUser);
      }
    }).catch((err) => {
      console.warn("Redirect result error:", err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchProfile(firebaseUser);
      } else {
        setProfile(null);
        setNeedsProfileSetup(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      const u = await signInWithGoogle();
      if (u) {
        await fetchProfile(u);
      }
    } catch (err) {
      console.error("Login failed:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogleRedirect = async () => {
    await signInWithGoogleRedirect();
  };

  const logout = async () => {
    await signOutUser();
    setUser(null);
    setProfile(null);
    setNeedsProfileSetup(false);
  };

  const updateProfileData = async (updated: Partial<UserProfile>) => {
    if (!user || !profile) return;
    const full: UserProfile = {
      ...profile,
      ...updated,
      isProfileComplete: true,
    };
    await saveUserProfile(full);
    setProfile(full);
    setNeedsProfileSetup(false);
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        needsProfileSetup,
        loginWithGoogle,
        logout,
        updateProfileData,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
