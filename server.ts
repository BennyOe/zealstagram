import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import multer from "multer";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import exifParser from "exif-parser";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "zeal-secret-key-123";
const UPLOADS_DIR = path.join(__dirname, "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

const db = new Database("zeal.db");
db.pragma("foreign_keys = ON");

// Initialize DB
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT,
    avatar_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    image_path TEXT,
    caption TEXT,
    is_private INTEGER DEFAULT 0,
    exif_data TEXT,
    tags TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    score INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(post_id, user_id),
    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS shared_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Migration for existing databases
try {
  db.exec("ALTER TABLE posts ADD COLUMN tags TEXT");
} catch (e) {
  // Column already exists or table doesn't exist yet
}

try {
  db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT");
} catch (e) {
  // Column already exists or table doesn't exist yet
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

async function startServer() {
  const app = express();
  const PORT = 3000;
  const sseClients = new Set<any>();

  app.use(express.json());
  app.use("/uploads", express.static(UPLOADS_DIR));

  const broadcastPostsUpdated = () => {
    const payload = `event: posts_updated\ndata: ${JSON.stringify({ timestamp: Date.now() })}\n\n`;
    for (const client of sseClients) {
      client.write(payload);
    }
  };

  const broadcastCommentsUpdated = (postId: number | string) => {
    const payload = `event: comments_updated\ndata: ${JSON.stringify({ postId, timestamp: Date.now() })}\n\n`;
    for (const client of sseClients) {
      client.write(payload);
    }
  };

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(" ")[1] || req.query.token;
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    const { email, password, name } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      const info = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)").run(email, hashedPassword, name);
      const token = jwt.sign({ id: info.lastInsertRowid, email, name, avatar_url: null }, JWT_SECRET);
      res.json({ token, user: { id: info.lastInsertRowid, email, name, avatar_url: null } });
    } catch (err) {
      res.status(400).json({ error: "Email already exists" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, email: user.email, name: user.name, avatar_url: user.avatar_url || null }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, avatar_url: user.avatar_url || null } });
  });

  app.get("/api/events", authenticate, (req: any, res: any) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      res.write(`event: heartbeat\ndata: ${Date.now()}\n\n`);
    }, 30000);

    req.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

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

    db.prepare("UPDATE users SET name = ?, avatar_url = ? WHERE id = ?")
      .run(nextName, nextAvatarUrl, userId);

    const updatedUser = {
      id: existingUser.id,
      email: existingUser.email,
      name: nextName,
      avatar_url: nextAvatarUrl,
    };

    const token = jwt.sign(updatedUser, JWT_SECRET);
    broadcastPostsUpdated();
    res.json({ token, user: updatedUser });
  };

  app.patch("/api/user/profile", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.patch("/api/user", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.put("/api/user/profile", authenticate, upload.single("avatar"), handleProfileUpdate);
  app.put("/api/user", authenticate, upload.single("avatar"), handleProfileUpdate);

  // Post Routes
  app.post("/api/posts", authenticate, upload.array("images"), (req: any, res) => {
    const { caption, is_private, tags } = req.body;
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No images provided" });
    }

    const results = [];
    const stmt = db.prepare("INSERT INTO posts (user_id, image_path, caption, is_private, exif_data, tags) VALUES (?, ?, ?, ?, ?, ?)");

    for (const file of files) {
      const image_path = `/uploads/${file.filename}`;
      let exif_data = JSON.stringify({ device: "ZEAL Camera", date: new Date().toISOString() });
      
      try {
        const buffer = fs.readFileSync(file.path);
        const parser = exifParser.create(buffer);
        const result = parser.parse();
        
        if (result && result.tags) {
          const tags = result.tags;
          exif_data = JSON.stringify({
            device: tags.Model || tags.Make || "ZEAL Camera",
            date: tags.DateTimeOriginal ? new Date(tags.DateTimeOriginal * 1000).toISOString() : new Date().toISOString(),
            exposure: tags.ExposureTime ? `1/${Math.round(1/tags.ExposureTime)}s` : "Auto",
            iso: tags.ISO || "Auto",
            fStop: tags.FNumber ? `f/${tags.FNumber}` : "Auto",
            resolution: result.imageSize ? `${result.imageSize.width}x${result.imageSize.height}` : "Unknown"
          });
        }
      } catch (e) {
        console.error("EXIF extraction failed:", e);
      }

      const info = stmt.run(req.user.id, image_path, caption || "", is_private === "true" ? 1 : 0, exif_data, tags || "");
      results.push({ id: info.lastInsertRowid, image_path, caption, is_private, tags });
    }
    
    broadcastPostsUpdated();
    res.json(results);
  });

  app.patch("/api/posts/:id", authenticate, (req: any, res) => {
    const { caption, tags, is_private } = req.body;
    const postId = req.params.id;
    const userId = req.user.id;

    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== userId) return res.status(403).json({ error: "Forbidden" });

    db.prepare("UPDATE posts SET caption = ?, tags = ?, is_private = ? WHERE id = ?")
      .run(
        caption ?? post.caption, 
        tags ?? post.tags, 
        is_private !== undefined ? (is_private ? 1 : 0) : post.is_private,
        postId
      );
    
    broadcastPostsUpdated();
    res.json({ success: true });
  });

  app.get("/api/posts", authenticate, (req: any, res) => {
    // Get public posts + private posts shared with user + user's own private posts
    const posts = db.prepare(`
      SELECT posts.*, users.name as author_name, users.avatar_url as author_avatar_url,
      (SELECT AVG(score) FROM ratings WHERE post_id = posts.id) as avg_rating,
      (SELECT COUNT(*) FROM ratings WHERE post_id = posts.id) as rating_count,
      (SELECT score FROM ratings WHERE post_id = posts.id AND user_id = ?) as user_rating
      FROM posts 
      JOIN users ON posts.user_id = users.id
      WHERE posts.is_private = 0 
      OR posts.user_id = ?
      OR posts.id IN (SELECT post_id FROM shared_posts WHERE user_id = ?)
      ORDER BY posts.created_at DESC
    `).all(req.user.id, req.user.id, req.user.id);
    res.json(posts);
  });

  app.post("/api/posts/:id/rate", authenticate, (req: any, res) => {
    const { score } = req.body;
    const postId = req.params.id;
    try {
      db.prepare("INSERT OR REPLACE INTO ratings (post_id, user_id, score) VALUES (?, ?, ?)")
        .run(postId, req.user.id, score);
      broadcastPostsUpdated();
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ error: "Failed to rate" });
    }
  });

  app.post("/api/posts/:id/comment", authenticate, (req: any, res) => {
    const { content } = req.body;
    const postId = req.params.id;
    const info = db.prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)")
      .run(postId, req.user.id, content);
    broadcastCommentsUpdated(postId);
    res.json({ id: info.lastInsertRowid, content });
  });

  app.delete("/api/comments/:id", authenticate, (req: any, res) => {
    const commentId = req.params.id;
    const userId = req.user.id;
    const comment: any = db.prepare("SELECT * FROM comments WHERE id = ?").get(commentId);

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    if (comment.user_id !== userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);
    broadcastCommentsUpdated(comment.post_id);
    res.json({ success: true });
  });

  app.get("/api/posts/:id/comments", authenticate, (req, res) => {
    const comments = db.prepare(`
      SELECT comments.*, users.name as author_name, users.avatar_url as author_avatar_url
      FROM comments 
      JOIN users ON comments.user_id = users.id 
      WHERE post_id = ?
      ORDER BY created_at ASC
    `).all(req.params.id);
    res.json(comments);
  });

  app.get("/api/users", authenticate, (req: any, res) => {
    const query = req.query.q as string;
    if (!query || query.length < 2) return res.json([]);
    
    const users = db.prepare("SELECT id, name, email FROM users WHERE (name LIKE ? OR email LIKE ?) AND id != ? LIMIT 10")
      .all(`%${query}%`, `%${query}%`, req.user.id);
    res.json(users);
  });

  app.post("/api/posts/:id/share", authenticate, (req: any, res) => {
    const postId = req.params.id;
    const { targetUserId } = req.body;
    const userId = req.user.id;

    // Verify post ownership
    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== userId) return res.status(403).json({ error: "Only the owner can share private posts" });

    try {
      db.prepare("INSERT OR IGNORE INTO shared_posts (post_id, user_id) VALUES (?, ?)")
        .run(postId, targetUserId);
      broadcastPostsUpdated();
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ error: "Failed to share post" });
    }
  });

  app.get("/api/posts/:id/shared-users", authenticate, (req: any, res) => {
    const postId = req.params.id;
    const userId = req.user.id;

    // Verify post ownership
    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== userId) return res.status(403).json({ error: "Forbidden" });

    const sharedUsers = db.prepare(`
      SELECT users.id, users.name, users.email 
      FROM users 
      JOIN shared_posts ON users.id = shared_posts.user_id 
      WHERE shared_posts.post_id = ?
    `).all(postId);
    res.json(sharedUsers);
  });

  app.delete("/api/posts/:id", authenticate, (req: any, res) => {
    const postId = req.params.id;
    const userId = req.user.id;

    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== userId) return res.status(403).json({ error: "Forbidden" });

    try {
      db.transaction(() => {
        // Manual cascade just in case foreign keys aren't fully active on existing tables
        db.prepare("DELETE FROM ratings WHERE post_id = ?").run(postId);
        db.prepare("DELETE FROM comments WHERE post_id = ?").run(postId);
        db.prepare("DELETE FROM shared_posts WHERE post_id = ?").run(postId);
        db.prepare("DELETE FROM posts WHERE id = ?").run(postId);
      })();
      broadcastPostsUpdated();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete post" });
    }
  });

  app.delete("/api/posts/:id/share/:targetUserId", authenticate, (req: any, res) => {
    const postId = req.params.id;
    const targetUserId = req.params.targetUserId;
    const userId = req.user.id;

    // Verify post ownership
    const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (post.user_id !== userId) return res.status(403).json({ error: "Forbidden" });

    db.prepare("DELETE FROM shared_posts WHERE post_id = ? AND user_id = ?")
      .run(postId, targetUserId);
    broadcastPostsUpdated();
    res.json({ success: true });
  });

  // Data Management Routes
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
        // Delete everything related to the user
        // 1. Ratings by user OR on user's posts
        db.prepare("DELETE FROM ratings WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        // 2. Comments by user OR on user's posts
        db.prepare("DELETE FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        // 3. Shared posts involving user OR user's posts
        db.prepare("DELETE FROM shared_posts WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").run(userId, userId);
        // 4. User's posts
        db.prepare("DELETE FROM posts WHERE user_id = ?").run(userId);
        // 5. The user
        db.prepare("DELETE FROM users WHERE id = ?").run(userId);
      })();
      res.json({ success: true });
    } catch (err) {
      console.error("Delete account error:", err);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  // Vite middleware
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
