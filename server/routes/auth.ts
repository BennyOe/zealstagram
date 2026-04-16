import bcrypt from "bcryptjs";
import type express from "express";
import { db } from "../db";
import { signUserToken } from "../auth";

export function registerAuthRoutes(app: express.Express) {
  app.post("/api/auth/register", async (req, res) => {
    const { email, password, name } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      const info = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)").run(email, hashedPassword, name);
      const user = { id: Number(info.lastInsertRowid), email, name, avatar_url: null };
      const token = signUserToken(user);
      res.json({ token, user });
    } catch (_error) {
      res.status(400).json({ error: "Email already exists" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const payload = { id: user.id, email: user.email, name: user.name, avatar_url: user.avatar_url || null };
    const token = signUserToken(payload);
    res.json({ token, user: payload });
  });
}
