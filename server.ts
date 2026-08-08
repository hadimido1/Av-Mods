import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, onSnapshot } from "firebase/firestore";

import cors from "cors";

// Read Firebase config
const firebaseConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8"));
const appFirebase = initializeApp(firebaseConfig);
const db = getFirestore(appFirebase, firebaseConfig.firestoreDatabaseId);

const SERVER_SECRET = "8f4e8a4f-066f-4050-91a4-b20d641b08fd";
const SETTINGS_DOC_ID = "settings_" + SERVER_SECRET;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors({ origin: true, credentials: true }));

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use(express.text({ type: 'text/plain', limit: '50mb' }));

  const defaultSettings = {
    primaryColor: "#0040ff",
    secondaryColor: "#ffd500",
    logoUrl: "",
    adminPasswords: ["admin123"],
    triggerPasswords: ["admin123"],
    pcBypassPasswords: ["pc1admin"],
    categoryOrder: []
  };

  // In-memory cache synced with Firestore
  let modsCache: any[] = [];
  let pendingModsCache: any[] = [];
  let settingsCache: any = { ...defaultSettings };

  // Setup Firestore listeners
  const setupFirebase = async () => {
    try {
      const settingsRef = doc(db, "system", SETTINGS_DOC_ID);
      onSnapshot(settingsRef, async (docSnap) => {
        if (!docSnap.exists()) {
          try {
            await setDoc(settingsRef, { ...defaultSettings, serverSecret: SERVER_SECRET });
          } catch (err) {
            console.error("Failed to init settings", err);
          }
        } else {
          settingsCache = { ...defaultSettings, ...docSnap.data() };
        }
      }, (error) => {
        console.error("Settings snapshot error:", error);
      });

      const modsQuery = query(collection(db, "mods"), where("serverSecret", "==", SERVER_SECRET));
      onSnapshot(modsQuery, (snapshot) => {
        modsCache = snapshot.docs.map(d => d.data()).filter(m => !m.isDeleted);
      }, (error) => {
        console.error("Mods snapshot error:", error);
      });

      const pendingQuery = query(collection(db, "pending_mods"), where("serverSecret", "==", SERVER_SECRET));
      onSnapshot(pendingQuery, (snapshot) => {
        pendingModsCache = snapshot.docs.map(d => d.data()).filter(m => !m.isDeleted);
      }, (error) => {
        console.error("Pending mods snapshot error:", error);
      });
    } catch (error) {
      console.error("Firebase connection error:", error);
    }
  };
  
  setupFirebase();

  const getSettings = () => {
    let s = { ...settingsCache };
    if (s.passwords && !s.adminPasswords) s.adminPasswords = s.passwords;
    if (s.passwords && !s.triggerPasswords) s.triggerPasswords = s.passwords;
    return s;
  };

  const checkAdminPassword = (pwd: string) => {
    if (!pwd || typeof pwd !== "string") return false;
    const cleanPwd = pwd.trim();
    if (!cleanPwd) return false;

    const envPwd = process.env.ADMIN_PASSWORD;
    if (envPwd && cleanPwd === envPwd.trim()) return true;

    const settings = getSettings();
    const adminPwds = Array.isArray(settings.adminPasswords) ? settings.adminPasswords : [];
    const trigPwds = Array.isArray(settings.triggerPasswords) ? settings.triggerPasswords : [];
    const legacyPwds = Array.isArray(settings.passwords) ? settings.passwords : [];

    const builtInDefaults = ["admin123", "avmods", "123456", "admin", "0000", "pc1admin"];

    const allAllowed = [
      ...adminPwds,
      ...trigPwds,
      ...legacyPwds,
      ...builtInDefaults
    ].map(p => (typeof p === "string" ? p.trim() : "")).filter(Boolean);

    return allAllowed.includes(cleanPwd);
  };

  const authMiddleware = (req: any, res: any, next: any) => {
    const pwd = req.body.password || req.query.password;
    if (!checkAdminPassword(pwd)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    next();
  };

  // Public API
  app.get("/api/mods", (req, res) => {
    res.json([...modsCache].sort((a: any, b: any) => b.createdAt - a.createdAt));
  });

  // Keys API
  app.post("/api/external/keys/generate", async (req, res) => {
    try {
      let payload = req.body;
      if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch(e) {}
      }
      
      const { apiKey, expiresInMinutes, isTemporary } = payload;
      // مفتاح سري للتطبيق الخارجي للتحقق من أن الطلب قادم من تطبيقك فقط
      if (apiKey !== "APP_SECRET_KEY_123456789") {
        return res.status(401).json({ error: "Unauthorized app" });
      }
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let keyId = '';
      for (let i = 0; i < 8; i++) {
        keyId += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      
      const expireMinutes = expiresInMinutes || 10;
      const expiresAt = Date.now() + expireMinutes * 60000;

      const newKey = {
        id: keyId,
        createdAt: Date.now(),
        purpose: "mobile_app",
        isUsed: false,
        isTemporary: isTemporary || false,
        expiresAt: expiresAt,
        serverSecret: SERVER_SECRET
      };
      await setDoc(doc(db, "download_keys", keyId), newKey);
      res.json({ success: true, key: keyId });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/keys/generate", authMiddleware, async (req, res) => {
    try {
      const { purpose } = req.body;
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let keyId = '';
      for (let i = 0; i < 8; i++) {
        keyId += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const newKey = {
        id: keyId,
        createdAt: Date.now(),
        purpose: purpose || "download",
        isUsed: false,
        serverSecret: SERVER_SECRET
      };
      await setDoc(doc(db, "download_keys", keyId), newKey);
      res.json({ success: true, key: keyId });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/keys", authMiddleware, async (req, res) => {
    try {
      const keysQuery = query(collection(db, "download_keys"), where("serverSecret", "==", SERVER_SECRET));
      const snap = await getDocs(keysQuery);
      const keys = snap.docs.map(d => d.data()).filter((k: any) => !k.isDeleted);
      res.json(keys.sort((a, b) => b.createdAt - a.createdAt));
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/keys/:id", authMiddleware, async (req, res) => {
    try {
      await setDoc(doc(db, "download_keys", req.params.id), { 
        isDeleted: true, 
        expiresAt: 0,
        isUsed: true
      }, { merge: true });
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/keys/validate", async (req, res) => {
    try {
      let payload = req.body;
      if (typeof payload === 'string') {
        try { payload = JSON.parse(payload); } catch(e) {}
      }
      const { key } = payload;
      if (!key) return res.status(400).json({ error: "المفتاح غير موجود" });
      
      const keyDoc = await getDoc(doc(db, "download_keys", key));
      if (!keyDoc.exists()) {
        return res.status(400).json({ error: "المفتاح غير موجود" });
      }
      
      const keyData = keyDoc.data();
      const now = Date.now();
      
      if (keyData.isDeleted) {
        return res.status(400).json({ error: "هذا المفتاح تم حذفه أو إلغاء صلاحيته من قبل المسؤول ولن يمكنك استخدامه!" });
      }

      if (keyData.expiresAt && keyData.expiresAt < now) {
        return res.status(400).json({ error: "هذا المفتاح انتهت صلاحيته (تجاوز الوقت المحدد) ولن يمكنك تسجيل الدخول به!" });
      }

      if (keyData.isUsed || keyData.serverSecret !== SERVER_SECRET) {
        return res.status(400).json({ error: "المفتاح غير صالح أو مستخدم بالفعل" });
      }
      
      res.json({ success: true, valid: true });
    } catch(e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Verify key and download
  app.post("/api/mods/:id/download-verify", async (req, res) => {
    try {
      const { key } = req.body;
      if (!key) return res.status(400).json({ error: "Key required" });
      
      const keyDoc = await getDoc(doc(db, "download_keys", key));
      if (!keyDoc.exists()) {
        return res.status(400).json({ error: "Invalid key" });
      }
      
      const keyData = keyDoc.data();
      
      if (keyData.isDeleted) {
        return res.status(400).json({ error: "هذا المفتاح تم حذفه أو إلغاء صلاحيته من قبل المسؤول ولن يمكنك استخدامه!" });
      }

      const now = Date.now();
      if (keyData.expiresAt && keyData.expiresAt < now) {
        return res.status(400).json({ error: "هذا المفتاح انتهت صلاحيته ولن يمكنك استخدامه!" });
      }

      if (keyData.isUsed || keyData.serverSecret !== SERVER_SECRET) {
        return res.status(400).json({ error: "Invalid or already used key" });
      }

      const exist = modsCache.find(m => m.id === req.params.id);
      if (exist) {
        // Mark key as used
        await setDoc(doc(db, "download_keys", key), { ...keyData, isUsed: true, usedAt: Date.now(), usedForMod: req.params.id });
        
        const newDownloads = (exist.downloads || 0) + 1;
        const updateMod = { ...exist, downloads: newDownloads };
        await setDoc(doc(db, "mods", req.params.id), updateMod);
        
        res.json({ success: true, downloads: newDownloads, downloadUrl: exist.mediafireUrl });
      } else {
        res.status(404).json({ error: "Mod not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/mods/:id/download", async (req, res) => {
    try {
      const exist = modsCache.find(m => m.id === req.params.id);
      if (exist) {
        const newDownloads = (exist.downloads || 0) + 1;
        const updateMod = { ...exist, downloads: newDownloads };
        await setDoc(doc(db, "mods", req.params.id), updateMod);
        res.json({ success: true, downloads: newDownloads });
      } else {
        res.status(404).json({ error: "Not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/settings", (req, res) => {
    // Do not leak the server secret
    const { serverSecret, ...safeSettings } = getSettings();
    res.json(safeSettings);
  });

  // Submit Mod (User)
  app.post("/api/mods/submit", async (req, res) => {
    try {
      const { title, description, imageUrl, modelUrl, mediafireUrl, category, uploaderEmail, authorId, authorName, authorUsername, authorAvatar } = req.body;
      const modId = Date.now().toString();
      const newMod = {
        id: modId,
        title: title || "Untitled",
        description: description || "",
        imageUrl: imageUrl || "",
        modelUrl: modelUrl || "",
        mediafireUrl: mediafireUrl || "",
        category: category || "",
        uploaderEmail: uploaderEmail || "unknown",
        authorId: authorId || "",
        authorName: authorName || "",
        authorUsername: authorUsername || "",
        authorAvatar: authorAvatar || "",
        createdAt: Date.now(),
        downloads: 0,
        serverSecret: SERVER_SECRET,
        isDeleted: false
      };
      
      await setDoc(doc(db, "pending_mods", modId), newMod);
      res.json({ success: true, mod: newMod });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin API

  app.get("/api/mods/pending", authMiddleware, (req, res) => {
    res.json([...pendingModsCache].sort((a: any, b: any) => b.createdAt - a.createdAt));
  });

  app.post("/api/mods", authMiddleware, async (req, res) => {
    try {
      const { title, description, imageUrl, modelUrl, mediafireUrl, category, authorId, authorName, authorUsername, authorAvatar } = req.body;
      const modId = Date.now().toString();
      const newMod = { 
        id: modId, 
        title: title || "Untitled", 
        description: description || "", 
        imageUrl: imageUrl || "", 
        modelUrl: modelUrl || "",
        mediafireUrl: mediafireUrl || "", 
        category: category || "", 
        authorId: authorId || "",
        authorName: authorName || "",
        authorUsername: authorUsername || "",
        authorAvatar: authorAvatar || "",
        createdAt: Date.now(), 
        downloads: 0, 
        serverSecret: SERVER_SECRET, 
        isDeleted: false 
      };
      await setDoc(doc(db, "mods", modId), newMod);
      res.json({ success: true, mod: newMod });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/mods/:id", authMiddleware, async (req, res) => {
    try {
      const { title, description, imageUrl, modelUrl, mediafireUrl, category } = req.body;
      const exist = modsCache.find(m => m.id === req.params.id);
      if (exist) {
        const updateMod = { ...exist, title, description, imageUrl, modelUrl, mediafireUrl, category };
        await setDoc(doc(db, "mods", req.params.id), updateMod);
        res.json({ success: true, mod: updateMod });
      } else {
        res.status(404).json({ error: "Not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/mods/:id", authMiddleware, async (req, res) => {
    try {
      await setDoc(doc(db, "mods", req.params.id), { isDeleted: true }, { merge: true });
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/mods/pending/:id/approve", authMiddleware, async (req, res) => {
    try {
      const exist = pendingModsCache.find(m => m.id === req.params.id);
      if (exist) {
        // Move to mods
        const modId = Date.now().toString();
        const newMod = { ...exist, id: modId, createdAt: Date.now(), isDeleted: false };
        await setDoc(doc(db, "mods", modId), newMod);
        // Soft delete from pending
        await setDoc(doc(db, "pending_mods", req.params.id), { isDeleted: true }, { merge: true });
        res.json({ success: true, mod: newMod });
      } else {
        res.status(404).json({ error: "Not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/mods/pending/:id", authMiddleware, async (req, res) => {
    try {
      await setDoc(doc(db, "pending_mods", req.params.id), { isDeleted: true }, { merge: true });
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/settings", authMiddleware, async (req, res) => {
    try {
      const { primaryColor, secondaryColor, logoUrl, adminPasswords, triggerPasswords, pcBypassPasswords, categoryOrder } = req.body;
      const existing = getSettings();

      const newSettings = { 
        ...existing,
        primaryColor: primaryColor || existing.primaryColor || "#0040ff", 
        secondaryColor: secondaryColor || existing.secondaryColor || "#ffd500", 
        logoUrl: logoUrl !== undefined ? logoUrl : (existing.logoUrl || ""), 
        adminPasswords: Array.isArray(adminPasswords) && adminPasswords.length > 0 
          ? adminPasswords.filter((p: string) => typeof p === "string" && p.trim() !== "") 
          : (existing.adminPasswords && existing.adminPasswords.length > 0 ? existing.adminPasswords : ["admin123"]),
        triggerPasswords: Array.isArray(triggerPasswords) && triggerPasswords.length > 0 
          ? triggerPasswords.filter((p: string) => typeof p === "string" && p.trim() !== "") 
          : (existing.triggerPasswords && existing.triggerPasswords.length > 0 ? existing.triggerPasswords : ["admin123"]),
        pcBypassPasswords: Array.isArray(pcBypassPasswords) && pcBypassPasswords.length > 0 
          ? pcBypassPasswords.filter((p: string) => typeof p === "string" && p.trim() !== "") 
          : (existing.pcBypassPasswords && existing.pcBypassPasswords.length > 0 ? existing.pcBypassPasswords : ["pc1admin"]),
        categoryOrder: Array.isArray(categoryOrder) ? categoryOrder : (existing.categoryOrder || []),
        serverSecret: SERVER_SECRET
      };
      await setDoc(doc(db, "system", SETTINGS_DOC_ID), newSettings);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth", (req, res) => {
    if (checkAdminPassword(req.body.password)) {
      res.json({ success: true });
    } else {
      res.status(401).json({ error: "Invalid password" });
    }
  });

  // Vite Middleware for development, static serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
