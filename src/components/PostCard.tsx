import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "../lib/utils";
import { PostAuthorAvatar } from "./avatars";
import type { Post } from "../types/models";

const getDisplayTags = (tags: string) =>
  (tags || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

export function PostCard({
  post,
  onSelect,
  isSelected,
}: {
  post: Post;
  onSelect: (post: Post) => void;
  isSelected: boolean;
}) {
  const displayTags = getDisplayTags(post.tags);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(post);
      }}
      className={cn(
        "frosted-card group cursor-pointer relative",
        isSelected && "border-accent ring-1 ring-accent/50"
      )}
    >
      <div className="status-pill absolute top-3 right-3 z-10 bg-black/50 px-2 py-1 rounded-md text-[10px] uppercase font-bold tracking-tighter">
        {post.is_private === 1 ? <span className="text-secondary">Private</span> : "Public"}
      </div>

      <div className="aspect-[4/3] overflow-hidden bg-slate-800 flex items-center justify-center">
        <img
          src={post.image_path}
          alt={post.caption}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <PostAuthorAvatar post={post} className="w-7 h-7" iconSize={14} />
          <p className="text-[11px] font-bold text-white/80 truncate">{post.author_name}</p>
        </div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold truncate pr-4">{post.caption || "Untitled Moment"}</h3>
          <div className="flex items-center gap-1 text-secondary text-[10px]">
            <Heart size={12} fill="currentColor" />
            <span className="font-mono">{post.like_count || 0}</span>
          </div>
        </div>
        <div className="flex min-h-[1.25rem] gap-2 flex-wrap content-start">
          {displayTags.map((tag, i) => (
            <span key={i} className="text-[10px] text-accent font-medium">#{tag}</span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
