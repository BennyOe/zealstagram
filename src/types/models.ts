export type Screen = "feed" | "explore" | "new-post" | "messages" | "profile" | "auth";

export interface UserData {
  id: number;
  email: string;
  name: string;
  avatar_url?: string | null;
}

export interface Post {
  id: number;
  user_id: number;
  author_name: string;
  author_avatar_url?: string | null;
  image_path: string;
  caption: string;
  is_private: number;
  exif_data: string;
  tags: string;
  avg_rating: number | null;
  rating_count: number;
  user_rating?: number | null;
  created_at: string;
}

export interface Comment {
  id: number;
  user_id: number;
  author_name: string;
  author_avatar_url?: string | null;
  content: string;
  created_at: string;
}
