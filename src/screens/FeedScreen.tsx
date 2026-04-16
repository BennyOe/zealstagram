import { motion } from "motion/react";
import { cn } from "../lib/utils";
import { PostCard } from "../components/PostCard";
import type { Post } from "../types/models";

export function FeedScreen({
  loading,
  filteredPosts,
  selectedPost,
  toggleSelectedPost,
}: {
  loading: boolean;
  filteredPosts: Post[];
  selectedPost: Post | null;
  toggleSelectedPost: (post: Post) => void;
}) {
  return (
    <motion.div key="feed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="grid grid-cols-2 gap-6 pb-10">
        {loading ? (
          <div className="col-span-2 flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div
              key={post.id}
              className={cn(
                "transition-all duration-500 ease-in-out",
                selectedPost?.id === post.id ? "col-span-2" : "col-span-1"
              )}
            >
              <PostCard
                post={post}
                onSelect={toggleSelectedPost}
                isSelected={selectedPost?.id === post.id}
              />
            </div>
          ))
        )}
        {filteredPosts.length === 0 && !loading && (
          <div className="col-span-2 py-20 text-center">
            <p className="text-white/20 italic">No moments found matching your search.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
