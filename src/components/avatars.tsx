import { User } from "lucide-react";
import { cn } from "../lib/utils";
import type { Post, UserData } from "../types/models";

export const UserAvatar = ({ user, className = "", iconSize = 20 }: { user?: UserData | null; className?: string; iconSize?: number }) => (
  <div className={cn("overflow-hidden rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center", className)}>
    {user?.avatar_url ? (
      <img
        src={user.avatar_url}
        alt={user.name || "Profile"}
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
    ) : (
      <User size={iconSize} className="text-accent" />
    )}
  </div>
);

export const PostAuthorAvatar = ({ post, className = "", iconSize = 14 }: { post: Post; className?: string; iconSize?: number }) => (
  <div className={cn("overflow-hidden rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center", className)}>
    {post.author_avatar_url ? (
      <img
        src={post.author_avatar_url}
        alt={post.author_name || "Author"}
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
    ) : (
      <User size={iconSize} className="text-accent" />
    )}
  </div>
);
