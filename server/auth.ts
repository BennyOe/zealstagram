import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config";

export const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(" ")[1] || req.query.token;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (_error) {
    res.status(401).json({ error: "Invalid token" });
  }
};

export function signUserToken(user: { id: number; email: string; name: string; avatar_url?: string | null }) {
  return jwt.sign(user, JWT_SECRET);
}
