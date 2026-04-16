import fs from "fs";
import path from "path";

export const JWT_SECRET = process.env.JWT_SECRET || "zeal-secret-key-123";
export const PORT = 3000;
export const UPLOADS_DIR = path.join(process.cwd(), "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}
