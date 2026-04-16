import { useEffect, useRef, useState } from "react";
import { Heart, Pencil, Plus, Share2, Shield, Trash2, User, X } from "lucide-react";
import { cn } from "../lib/utils";
import { PostAuthorAvatar } from "./avatars";
import type { Comment, Post, UserData } from "../types/models";

export function PostDetailsSidebar({
  selectedPost,
  user,
  editCaption,
  setEditCaption,
  handleUpdatePost,
  handleRate,
  isConfirmingDelete,
  setIsConfirmingDelete,
  handleDeletePost,
  comments,
  handleDeleteComment,
  handleUpdateComment,
  selectedPostTags,
  removeTag,
  addTag,
  newComment,
  setNewComment,
  handleAddComment,
  sharedWithUsers,
  userSearch,
  setIsSharing,
  isSharing,
  searchUsers,
  foundUsers,
  handleSharePost,
  handleUnsharePost,
  setSelectedPost,
}: any) {
  if (!selectedPost) return null;

  const formatCommentTimestamp = (value: string) =>
    new Date(value).toLocaleString([], {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const editCommentInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditingCommentId(null);
    setEditingCommentText("");
  }, [selectedPost?.id]);

  useEffect(() => {
    if (editingCommentId !== null) {
      editCommentInputRef.current?.focus();
      editCommentInputRef.current?.select();
    }
  }, [editingCommentId]);

  const startEditingComment = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.content);
  };

  const stopEditingComment = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
  };

  const saveEditedComment = async () => {
    if (editingCommentId === null) return;

    const trimmedContent = editingCommentText.trim();
    if (!trimmedContent) {
      stopEditingComment();
      return;
    }

    await handleUpdateComment(editingCommentId, trimmedContent);
    stopEditingComment();
  };

  return (
    <div className="fixed inset-0 z-40 md:static" onClick={(e) => e.stopPropagation()}>
      <button className="absolute inset-0 bg-black/65 md:hidden" onClick={() => setSelectedPost(null)} aria-label="Close details" />
      <div className="frosted-panel absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col overflow-hidden rounded-b-none rounded-t-[2rem] p-4 md:relative md:max-h-none md:w-[350px] md:rounded-[2rem] md:p-8">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/15 md:hidden" />
        <div className="mb-6 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Selected Image Info</p>
            <button
              onClick={() => setSelectedPost(null)}
              className="w-7 h-7 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:border-white/30 transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <div className="mb-2">
            {selectedPost.user_id === user?.id ? (
              <input
                type="text"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                onBlur={() => handleUpdatePost(selectedPost.id, { caption: editCaption })}
                onKeyDown={(e) => e.key === "Enter" && handleUpdatePost(selectedPost.id, { caption: editCaption })}
                className="text-xl font-black bg-transparent border-b border-white/10 w-full focus:outline-none focus:border-accent transition-colors py-1"
                placeholder="Add a title..."
              />
            ) : (
              <h2 className="text-xl font-black truncate">{selectedPost.caption || "Untitled"}</h2>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4">
            <PostAuthorAvatar post={selectedPost} className="w-7 h-7" iconSize={14} />
            <p className="text-xs text-white/60 leading-relaxed">
              By <span className="text-accent font-bold">{selectedPost.author_name}</span> on {new Date(selectedPost.created_at).toLocaleDateString()}
            </p>
          </div>

          <div className="space-y-2">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold mb-2">Your Like</p>
              <div className="flex items-center gap-2">
                <button onClick={() => handleRate(selectedPost.id)} className="transition-transform hover:scale-110">
                  <Heart
                    size={18}
                    className={cn("transition-colors", selectedPost.is_liked ? "fill-secondary text-secondary" : "text-white/20")}
                  />
                </button>
                <span className="text-[10px] text-white/40 font-bold">
                  {selectedPost.is_liked ? "Liked" : "Not liked"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-white/50 font-bold">
              <span>{selectedPost.like_count || 0} hearts</span>
              <span className="text-white/25">•</span>
              <span>{selectedPost.is_liked ? "you like this" : "tap to like"}</span>
            </div>
          </div>

          {selectedPost.user_id === user?.id && (
            <div className="mt-8 flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
              <div className="flex items-center gap-2">
                <Shield size={14} className={selectedPost.is_private === 1 ? "text-secondary" : "text-white/40"} />
                <span className="text-[10px] font-bold uppercase tracking-tight">
                  {selectedPost.is_private === 1 ? "Private Moment" : "Public Moment"}
                </span>
              </div>
              <button
                onClick={() => handleUpdatePost(selectedPost.id, { is_private: selectedPost.is_private === 0 })}
                className={cn("w-8 h-4 rounded-full transition-colors relative", selectedPost.is_private === 1 ? "bg-secondary" : "bg-white/10")}
              >
                <div className={cn("absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all", selectedPost.is_private === 1 ? "right-0.5" : "left-0.5")} />
              </button>
            </div>
          )}

          {selectedPost.user_id === user?.id && (
            <div className="mt-4 space-y-2">
              {!isConfirmingDelete ? (
                <button
                  onClick={() => setIsConfirmingDelete(true)}
                  className="w-full flex items-center justify-center gap-2 p-3 bg-secondary/10 border border-secondary/20 rounded-xl text-secondary text-[10px] font-bold uppercase tracking-widest hover:bg-secondary/20 transition-all"
                >
                  <Trash2 size={14} />
                  Delete Moment
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => handleDeletePost(selectedPost.id)} className="flex-1 p-3 bg-secondary text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-all">
                    Confirm Delete
                  </button>
                  <button onClick={() => setIsConfirmingDelete(false)} className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl text-white/60 text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-all">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-8 md:pr-2">
          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Comments</p>
            <div className="space-y-3">
              {comments.length === 0 && <p className="text-[10px] text-white/20 italic">No comments yet.</p>}
              {comments.map((c: Comment) => (
                <div key={c.id} className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-white/10 flex-shrink-0 overflow-hidden flex items-center justify-center">
                    {c.author_avatar_url ? (
                      <img src={c.author_avatar_url} alt={c.author_name || "Comment author"} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <User size={10} className="text-white/40" />
                    )}
                  </div>
                  <div className="group bg-white/5 rounded-xl p-2 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <p className="min-w-0 text-[10px] font-bold">{c.author_name}</p>
                      <div className="flex items-center gap-1.5">
                        {c.user_id === user?.id && (
                          <button
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-secondary/80 opacity-100 transition-all hover:text-secondary md:opacity-0 md:group-hover:opacity-100"
                            aria-label="Delete comment"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    {editingCommentId === c.id ? (
                      <input
                        ref={editCommentInputRef}
                        type="text"
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        onBlur={() => void saveEditedComment()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") void saveEditedComment();
                          if (e.key === "Escape") stopEditingComment();
                        }}
                        className="w-full bg-transparent border-b border-accent/40 text-[10px] text-white/80 focus:outline-none focus:border-accent py-0.5"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => c.user_id === user?.id && startEditingComment(c)}
                        className={cn(
                          "group flex w-full items-start text-left",
                          c.user_id === user?.id ? "cursor-text" : "cursor-default"
                        )}
                        disabled={c.user_id !== user?.id}
                      >
                        <span className="inline-flex items-center gap-1 text-[10px] text-white/60">
                          <span>{c.content}</span>
                          {c.user_id === user?.id && (
                            <Pencil size={10} className="shrink-0 text-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
                          )}
                        </span>
                      </button>
                    )}
                    <div className="mt-1 flex justify-end">
                      <p className="text-[9px] text-white/30 whitespace-nowrap">
                        {formatCommentTimestamp(c.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Metadata (EXIF)</p>
            <div className="exif-box space-y-1 text-[10px]">
              {Object.keys(JSON.parse(selectedPost.exif_data || "{}")).length > 0 ? (
                Object.entries(JSON.parse(selectedPost.exif_data || "{}")).map(([key, val]: any) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-white/40 capitalize">{key}</span>
                    <span className="font-mono text-white/80">{val}</span>
                  </div>
                ))
              ) : (
                <p className="text-white/20 italic">No EXIF metadata found in this image.</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedPostTags.map((tag: string, i: number) => (
                <span key={i} className="badge text-[9px] px-2 py-0.5 flex items-center gap-1 group">
                  {tag}
                  {selectedPost.user_id === user?.id && (
                    <button onClick={() => removeTag(tag)} className="hover:text-secondary transition-colors opacity-0 group-hover:opacity-100">
                      <X size={10} />
                    </button>
                  )}
                </span>
              ))}
              {selectedPost.user_id === user?.id && (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="New tag..."
                    className="bg-white/5 border border-white/10 rounded px-2 py-0.5 text-[9px] w-16 focus:outline-none focus:border-accent"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        addTag((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = "";
                      }
                    }}
                  />
                  <button className="text-accent hover:scale-110 transition-transform">
                    <Plus size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-white/5 space-y-3 flex-shrink-0">
          <div className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
              placeholder="Comment..."
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-[10px] focus:outline-none focus:border-accent/50"
            />
            <button onClick={handleAddComment} className="btn-primary px-3 py-1.5 text-[10px]">Post</button>
          </div>

          {selectedPost.is_private === 1 && selectedPost.user_id === user?.id && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">Shared with</p>
                <div className="space-y-1">
                  {sharedWithUsers.length > 0 ? (
                    sharedWithUsers.map((u: UserData) => (
                      <div key={u.id} className="flex items-center justify-between p-2 bg-white/5 rounded-lg border border-white/5 group">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold">{u.name}</span>
                          <span className="text-[8px] text-white/40">{u.email}</span>
                        </div>
                        <button onClick={() => handleUnsharePost(u.id)} className="p-1 hover:bg-secondary/20 text-secondary/40 hover:text-secondary rounded transition-colors" title="Remove access">
                          <X size={12} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-white/20 italic">Not shared with anyone yet.</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <button onClick={() => setIsSharing(!isSharing)} className="btn-outline w-full py-2 text-[10px] flex items-center justify-center gap-2">
                  <Share2 size={12} />
                  Share with Friends
                </button>

                {isSharing && (
                  <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => searchUsers(e.target.value)}
                      placeholder="Search users by name/email..."
                      className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[9px] focus:outline-none focus:border-accent"
                    />
                    <div className="max-h-32 overflow-y-auto space-y-1 custom-scrollbar">
                      {foundUsers.map((u: UserData) => (
                        <button key={u.id} onClick={() => handleSharePost(u.id)} className="w-full text-left p-2 hover:bg-white/5 rounded text-[9px] flex justify-between items-center group">
                          <span>{u.name} ({u.email})</span>
                          <Plus size={10} className="opacity-0 group-hover:opacity-100 text-accent" />
                        </button>
                      ))}
                      {userSearch.length >= 2 && foundUsers.length === 0 && (
                        <p className="text-[9px] text-white/20 p-2">No users found.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
