import type express from "express";
import { authenticate } from "../auth";
import { db } from "../db";
import type { EventBus } from "../events";
import { signUserToken } from "../auth";
import { upload } from "../upload";

export function registerUserRoutes(app: express.Express, events: EventBus) {
  const handleProfileUpdate = (req: any, res: any) => {
    const userId = req.user.id;
    const existingUser: any = db.prepare("SELECT id, email, name, avatar_url FROM users WHERE id = ?").get(userId);

    if (!existingUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const nextName = (req.body.name || existingUser.name || "").trim();
    const avatarFile = req.file as Express.Multer.File | undefined;
    const shouldRemoveAvatar = req.body.remove_avatar === "true";
    const nextAvatarUrl = shouldRemoveAvatar
      ? null
      : avatarFile
        ? `/uploads/${avatarFile.filename}`
        : existingUser.avatar_url || null;

    if (!nextName) {
      return res.status(400).json({ error: "Name is required" });
    }

    db.prepare("UPDATE users SET name = ?, avatar_url = ? WHERE id = ?").run(nextName, nextAvatarUrl, userId);

    const updatedUser = {
      id: existingUser.id,
      email: existingUser.email,
      name: nextName,
      avatar_url: nextAvatarUrl,
    };

    events.broadcastPostsUpdated();
    res.json({ token: signUserToken(updatedUser), user: updatedUser });
  };

  app.patch("/api/user/profile", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.patch("/api/user", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.put("/api/user/profile", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.put("/api/user", authenticate, upload.single("avatar"), handleProfileUpdate);

  app.get("/api/users", authenticate, (req: any, res) => {
    const query = req.query.q as string;
    if (!query || query.length < 2) return res.json([]);

    const users = db.prepare("SELECT id, name, email FROM users WHERE (name LIKE ? OR email LIKE ?) AND id != ? LIMIT 10")
      .all(`%${query}%`, `%${query}%`, req.user.id);
    res.json(users);
  });

  app.get("/api/user/export", authenticate, (req: any, res: any) => {
    const userId = req.user.id;
    const user: any = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    const posts = db.prepare("SELECT * FROM posts WHERE user_id = ?").all(userId);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<zeal_archive>\n`;
    xml += `  <user>\n    <name>${user.name}</name>\n    <email>${user.email}</email>\n    <avatar_url>${user.avatar_url || ""}</avatar_url>\n    <created_at>${user.created_at}</created_at>\n  </user>\n`;
    xml += `  <posts>\n`;
    posts.forEach((p: any) => {
      xml += `    <post>\n      <caption>${p.caption || ""}</caption>\n      <image_path>${p.image_path}</image_path>\n      <tags>${p.tags || ""}</tags>\n      <is_private>${p.is_private}</is_private>\n      <created_at>${p.created_at}</created_at>\n    </post>\n`;
    });
    xml += `  </posts>\n</zeal_archive>`;

    res.header("Content-Type", "application/xml");
    res.attachment(`zeal_export_${userId}.xml`);
    res.send(xml);
  });

  app.delete("/api/user", authenticate, (req: any, res: any) => {
    const userId = req.user.id;
    try {
      db.transaction(() => {
        db.prepare("DELETE FROM ratings WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        db.prepare("DELETE FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        db.prepare("DELETE FROM shared_posts WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        db.prepare("DELETE FROM posts WHERE user_id = ?").run(userId);
        db.prepare("DELETE FROM users WHERE id = ?").run(userId);
      })();
      events.broadcastPostsUpdated();
      res.json({ success: true });
    } catch (err) {
      console.error("Delete account error:", err);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });
}
