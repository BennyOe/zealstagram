import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { cn } from "../lib/utils";
import { PostAuthorAvatar } from "../components/avatars";
import type { Post } from "../types/models";

export function ExploreScreen({
  filteredPosts,
  selectedPost,
  toggleSelectedPost,
}: {
  filteredPosts: Post[];
  selectedPost: Post | null;
  toggleSelectedPost: (post: Post) => void;
}) {
  return (
    <motion.div key="explore" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6 pb-10 md:space-y-8">
      <h2 className="text-3xl font-black md:text-4xl">Explore Zeal</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {filteredPosts.map((post) => (
          <div
            key={post.id}
            className={cn("aspect-square rounded-2xl overflow-hidden frosted-card group cursor-pointer border-2 transition-all", selectedPost?.id === post.id ? "border-accent" : "border-transparent")}
            onClick={(e) => {
              e.stopPropagation();
              toggleSelectedPost(post);
            }}
          >
            <img src={post.image_path} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 md:p-3">
              <div className="flex items-end justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <PostAuthorAvatar post={post} className="w-6 h-6" iconSize={12} />
                  <p className="truncate text-[11px] font-bold text-white">{post.author_name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-secondary">
                  <Heart size={11} fill="currentColor" />
                  <span>{post.like_count || 0}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
