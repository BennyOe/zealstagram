import fs from "fs";
import exifParser from "exif-parser";
import type express from "express";
import { authenticate } from "../auth";
import { db } from "../db";
import type { EventBus } from "../events";
import { upload } from "../upload";

function getOwnedPost(postId: string, userId: number) {
  const post: any = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
  if (!post) return { error: { status: 404, body: { error: "Post not found" } } };
  if (post.user_id !== userId) return { error: { status: 403, body: { error: "Forbidden" } } };
  return { post };
}

export function registerPostRoutes(app: express.Express, events: EventBus) {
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
          const parsedTags = result.tags;
          exif_data = JSON.stringify({
            device: parsedTags.Model || parsedTags.Make || "ZEAL Camera",
            date: parsedTags.DateTimeOriginal ? new Date(parsedTags.DateTimeOriginal * 1000).toISOString() : new Date().toISOString(),
            exposure: parsedTags.ExposureTime ? `1/${Math.round(1 / parsedTags.ExposureTime)}s` : "Auto",
            iso: parsedTags.ISO || "Auto",
            fStop: parsedTags.FNumber ? `f/${parsedTags.FNumber}` : "Auto",
            resolution: result.imageSize ? `${result.imageSize.width}x${result.imageSize.height}` : "Unknown"
          });
        }
      } catch (error) {
        console.error("EXIF extraction failed:", error);
      }

      const info = stmt.run(req.user.id, image_path, caption || "", is_private === "true" ? 1 : 0, exif_data, tags || "");
      results.push({ id: Number(info.lastInsertRowid), image_path, caption, is_private, tags });
    }

    events.broadcastPostsUpdated();
    res.json(results);
  });

  app.patch("/api/posts/:id", authenticate, (req: any, res) => {
    const { caption, tags, is_private } = req.body;
    const { error, post } = getOwnedPost(req.params.id, req.user.id);
    if (error) return res.status(error.status).json(error.body);

    db.prepare("UPDATE posts SET caption = ?, tags = ?, is_private = ? WHERE id = ?")
      .run(
        caption ?? post.caption,
        tags ?? post.tags,
        is_private !== undefined ? (is_private ? 1 : 0) : post.is_private,
        req.params.id
      );

    events.broadcastPostsUpdated();
    res.json({ success: true });
  });

  app.get("/api/posts", authenticate, (req: any, res) => {
    const posts = db.prepare(`
      SELECT posts.*, users.name as author_name, users.avatar_url as author_avatar_url,
      (SELECT COUNT(*) FROM ratings WHERE post_id = posts.id) as like_count,
      EXISTS(SELECT 1 FROM ratings WHERE post_id = posts.id AND user_id = ?) as is_liked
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
    try {
      const existingRating: any = db.prepare("SELECT id FROM ratings WHERE post_id = ? AND user_id = ?").get(req.params.id, req.user.id);

      if (existingRating) {
        db.prepare("DELETE FROM ratings WHERE post_id = ? AND user_id = ?").run(req.params.id, req.user.id);
      } else {
        db.prepare("INSERT INTO ratings (post_id, user_id, score) VALUES (?, ?, 1)").run(req.params.id, req.user.id);
      }

      events.broadcastPostsUpdated();
      res.json({ success: true, liked: !existingRating });
    } catch (_error) {
      res.status(400).json({ error: "Failed to update like" });
    }
  });

  app.post("/api/posts/:id/comment", authenticate, (req: any, res) => {
    const info = db.prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)")
      .run(req.params.id, req.user.id, req.body.content);
    events.broadcastCommentsUpdated(req.params.id);
    res.json({ id: Number(info.lastInsertRowid), content: req.body.content });
  });

  app.delete("/api/comments/:id", authenticate, (req: any, res) => {
    const comment: any = db.prepare("SELECT * FROM comments WHERE id = ?").get(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
    events.broadcastCommentsUpdated(comment.post_id);
    res.json({ success: true });
  });

  app.patch("/api/comments/:id", authenticate, (req: any, res) => {
    const comment: any = db.prepare("SELECT * FROM comments WHERE id = ?").get(req.params.id);
    const nextContent = (req.body.content || "").trim();

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (!nextContent) {
      return res.status(400).json({ error: "Content is required" });
    }

    db.prepare("UPDATE comments SET content = ? WHERE id = ?").run(nextContent, req.params.id);
    events.broadcastCommentsUpdated(comment.post_id);
    res.json({ success: true, content: nextContent });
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

  app.post("/api/posts/:id/share", authenticate, (req: any, res) => {
    const { error, post } = getOwnedPost(req.params.id, req.user.id);
    if (error) {
      const body = error.status === 403 ? { error: "Only the owner can share private posts" } : error.body;
      return res.status(error.status).json(body);
    }

    try {
      db.prepare("INSERT OR IGNORE INTO shared_posts (post_id, user_id) VALUES (?, ?)")
        .run(req.params.id, req.body.targetUserId);
      events.broadcastPostsUpdated();
      res.json({ success: true });
    } catch (_error) {
      res.status(400).json({ error: "Failed to share post" });
    }
  });

  app.get("/api/posts/:id/shared-users", authenticate, (req: any, res) => {
    const { error } = getOwnedPost(req.params.id, req.user.id);
    if (error) return res.status(error.status).json(error.body);

    const sharedUsers = db.prepare(`
      SELECT users.id, users.name, users.email
      FROM users
      JOIN shared_posts ON users.id = shared_posts.user_id
      WHERE shared_posts.post_id = ?
    `).all(req.params.id);
    res.json(sharedUsers);
  });

  app.delete("/api/posts/:id", authenticate, (req: any, res) => {
    const { error } = getOwnedPost(req.params.id, req.user.id);
    if (error) return res.status(error.status).json(error.body);

    try {
      db.transaction(() => {
        db.prepare("DELETE FROM ratings WHERE post_id = ?").run(req.params.id);
        db.prepare("DELETE FROM comments WHERE post_id = ?").run(req.params.id);
        db.prepare("DELETE FROM shared_posts WHERE post_id = ?").run(req.params.id);
        db.prepare("DELETE FROM posts WHERE id = ?").run(req.params.id);
      })();
      events.broadcastPostsUpdated();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete post" });
    }
  });

  app.delete("/api/posts/:id/share/:targetUserId", authenticate, (req: any, res) => {
    const { error } = getOwnedPost(req.params.id, req.user.id);
    if (error) return res.status(error.status).json(error.body);

    db.prepare("DELETE FROM shared_posts WHERE post_id = ? AND user_id = ?")
      .run(req.params.id, req.params.targetUserId);
    events.broadcastPostsUpdated();
    res.json({ success: true });
  });
}
