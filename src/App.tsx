import React, { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "./lib/utils";
import { UserAvatar } from "./components/avatars";
import { AppSidebar } from "./components/AppSidebar";
import { PostDetailsSidebar } from "./components/PostDetailsSidebar";
import { AuthScreen } from "./screens/AuthScreen";
import { ExploreScreen } from "./screens/ExploreScreen";
import { FeedScreen } from "./screens/FeedScreen";
import { NewPostScreen } from "./screens/NewPostScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import type { Comment, Post, Screen, UserData } from "./types/models";

const getDisplayTags = (tags: string) =>
  (tags || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

export default function App() {
  const [screen, setScreen] = useState<Screen>("auth");
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("zeal_token"));
  const [posts, setPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [newCaption, setNewCaption] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tagsArray, setTagsArray] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editCaption, setEditCaption] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [foundUsers, setFoundUsers] = useState<UserData[]>([]);
  const [isSharing, setIsSharing] = useState(false);
  const [sharedWithUsers, setSharedWithUsers] = useState<UserData[]>([]);
  const selectedPostTags = getDisplayTags(selectedPost?.tags || "");
  const [profileName, setProfileName] = useState("");
  const [profileAvatarFile, setProfileAvatarFile] = useState<File | null>(null);
  const [profileAvatarPreview, setProfileAvatarPreview] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isEditingProfileName, setIsEditingProfileName] = useState(false);
  const profileAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const profileNameInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSelectedPost = (post: Post) => {
    setSelectedPost((current) => (current?.id === post.id ? null : post));
  };

  useEffect(() => {
    setIsConfirmingDelete(false);
  }, [selectedPost]);

  useEffect(() => {
    setSelectedPost(null);
    setError(null);
  }, [screen]);

  useEffect(() => {
    if (!token) return;

    fetchUser();
    fetchPosts();
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const eventSource = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);

    eventSource.addEventListener("posts_updated", () => {
      fetchPosts({ silent: true });
    });

    eventSource.addEventListener("comments_updated", ((event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (selectedPost && Number(data.postId) === selectedPost.id) {
        fetchComments(selectedPost.id);
      }
    }) as EventListener);

    eventSource.onerror = () => {};

    return () => {
      eventSource.close();
    };
  }, [token, selectedPost]);

  useEffect(() => {
    if (selectedPost && token) {
      fetchComments(selectedPost.id);
      if (selectedPost.user_id === user?.id && selectedPost.is_private === 1) {
        fetchSharedUsers(selectedPost.id);
      } else {
        setSharedWithUsers([]);
      }
      setEditCaption(selectedPost.caption || "");
    } else {
      setComments([]);
      setSharedWithUsers([]);
    }
  }, [selectedPost, token, user?.id]);

  useEffect(() => {
    setProfileName(user?.name || "");
    setProfileAvatarPreview(user?.avatar_url || null);
    setProfileAvatarFile(null);
    setIsEditingProfileName(false);
  }, [user]);

  useEffect(() => {
    if (isEditingProfileName) {
      profileNameInputRef.current?.focus();
      profileNameInputRef.current?.select();
    }
  }, [isEditingProfileName]);

  const fetchUser = async () => {
    const savedUser = localStorage.getItem("zeal_user");
    if (savedUser) setUser(JSON.parse(savedUser));
  };

  const fetchPosts = async ({ silent = false }: { silent?: boolean } = {}) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const res = await fetch("/api/posts", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setPosts(data);
      setSelectedPost((current) => {
        if (!current) return current;
        return data.find((post: Post) => post.id === current.id) || null;
      });
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const patchPostLocally = (postId: number, updater: (post: Post) => Post) => {
    setPosts((currentPosts) => currentPosts.map((post) => (post.id === postId ? updater(post) : post)));
    setSelectedPost((current) => (current?.id === postId ? updater(current) : current));
  };

  const fetchComments = async (postId: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setComments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSharedUsers = async (postId: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}/shared-users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setSharedWithUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const body = isLogin ? { email, password } : { email, password, name };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem("zeal_token", data.token);
        localStorage.setItem("zeal_user", JSON.stringify(data.user));
        setScreen("feed");
      } else {
        setError(isLogin && data.error === "Invalid credentials" ? "E-Mail oder Passwort ist falsch." : data.error);
      }
    } catch (err) {
      setError("Login fehlgeschlagen.");
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("zeal_token");
    localStorage.removeItem("zeal_user");
    setScreen("auth");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = Array.from(e.target.files || []);
    if (files.length > 0) {
      setSelectedFiles(files);
      const urls = files.map((file: File) => URL.createObjectURL(file));
      setPreviewUrls(urls);
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append("images", file);
    });
    formData.append("caption", newCaption);
    formData.append("tags", tagsArray.join(","));
    formData.append("is_private", String(isPrivate));

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        setNewCaption("");
        setTagInput("");
        setTagsArray([]);
        setSelectedFiles([]);
        setPreviewUrls([]);
        fetchPosts();
        setScreen("feed");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportData = () => {
    window.location.href = `/api/user/export?token=${token}`;
    fetch("/api/user/export", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.blob())
      .then((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `zeal_export_${user?.id}.xml`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await fetch("/api/user", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        handleLogout();
      }
    } catch (err) {
      setError("Failed to delete account");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleProfileAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileAvatarFile(file);
    setProfileAvatarPreview(URL.createObjectURL(file));
    void handleProfileUpdate({ avatarFile: file });
    e.target.value = "";
  };

  const handleProfileUpdate = async ({ nextName, avatarFile, removeAvatar = false }: { nextName?: string; avatarFile?: File | null; removeAvatar?: boolean } = {}) => {
    const trimmedName = (nextName ?? profileName).trim();
    const nextAvatarFile = avatarFile ?? profileAvatarFile;

    if (!trimmedName) {
      setError("Name is required");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    if (removeAvatar) {
      formData.append("remove_avatar", "true");
    } else if (nextAvatarFile) {
      formData.append("avatar", nextAvatarFile);
    }

    try {
      setIsSavingProfile(true);
      let res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.status === 404) {
        res = await fetch("/api/user", {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
      }

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update profile");
        return;
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem("zeal_user", JSON.stringify(data.user));
      localStorage.setItem("zeal_token", data.token);
      setProfileAvatarFile(null);
      setProfileAvatarPreview(data.user.avatar_url || null);
      setProfileName(data.user.name || "");
      setIsEditingProfileName(false);
      fetchPosts({ silent: true });
    } catch (err) {
      setError("Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleRemoveProfileAvatar = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setProfileAvatarFile(null);
    setProfileAvatarPreview(null);
    void handleProfileUpdate({ removeAvatar: true });
  };

  const filteredPosts = posts.filter((post) => {
    const query = searchQuery.toLowerCase();
    const captionMatch = (post.caption || "").toLowerCase().includes(query);
    const tagsMatch = (post.tags || "").toLowerCase().includes(query);
    const authorMatch = (post.author_name || "").toLowerCase().includes(query);
    return captionMatch || tagsMatch || authorMatch;
  });

  const handleUpdatePost = async (postId: number, updates: { caption?: string; tags?: string; is_private?: boolean }) => {
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        patchPostLocally(postId, (post) => ({
          ...post,
          ...updates,
          is_private: typeof updates.is_private === "boolean" ? (updates.is_private ? 1 : 0) : post.is_private,
        }));
        fetchPosts({ silent: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async (postId: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setSelectedPost(null);
        setIsConfirmingDelete(false);
        fetchPosts();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete post");
      }
    } catch (err) {
      console.error(err);
      setError("Network error");
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (!selectedPost) return;
    const currentTags = (selectedPost.tags || "").split(",").map(t => t.trim()).filter(Boolean);
    const newTags = currentTags.filter(t => t !== tagToRemove).join(", ");
    handleUpdatePost(selectedPost.id, { tags: newTags });
  };

  const addTag = (newTag: string) => {
    if (!selectedPost || !newTag.trim()) return;
    const currentTags = (selectedPost.tags || "").split(",").map(t => t.trim()).filter(Boolean);
    if (!currentTags.includes(newTag.trim())) {
      const updatedTags = [...currentTags, newTag.trim()].join(", ");
      handleUpdatePost(selectedPost.id, { tags: updatedTags });
    }
  };

  const handleRate = async (postId: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}/rate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({})
      });
      if (res.ok) {
        patchPostLocally(postId, (post) => {
          const wasLiked = Boolean(post.is_liked);
          return {
            ...post,
            is_liked: wasLiked ? 0 : 1,
            like_count: Math.max(0, (post.like_count || 0) + (wasLiked ? -1 : 1)),
          };
        });
        fetchPosts({ silent: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !user || !selectedPost) return;
    try {
      const res = await fetch(`/api/posts/${selectedPost.id}/comment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: newComment })
      });
      if (res.ok) {
        fetchComments(selectedPost.id);
        setNewComment("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!selectedPost) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        fetchComments(selectedPost.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateComment = async (commentId: number, content: string) => {
    if (!selectedPost) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      });

      if (res.ok) {
        setComments((currentComments) =>
          currentComments.map((comment) => (
            comment.id === commentId ? { ...comment, content } : comment
          ))
        );
        fetchComments(selectedPost.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const searchUsers = async (q: string) => {
    setUserSearch(q);
    if (q.length < 2) {
      setFoundUsers([]);
      return;
    }
    try {
      const res = await fetch(`/api/users?q=${q}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setFoundUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSharePost = async (targetUserId: number) => {
    if (!selectedPost) return;
    try {
      const res = await fetch(`/api/posts/${selectedPost.id}/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUserId })
      });
      if (res.ok) {
        fetchSharedUsers(selectedPost.id);
        setIsSharing(false);
        setUserSearch("");
        setFoundUsers([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUnsharePost = async (targetUserId: number) => {
    if (!selectedPost) return;
    try {
      const res = await fetch(`/api/posts/${selectedPost.id}/share/${targetUserId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchSharedUsers(selectedPost.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (screen === "auth") {
    return (
      <AuthScreen
        isLogin={isLogin}
        setIsLogin={setIsLogin}
        name={name}
        setName={setName}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        handleAuth={handleAuth}
        error={error}
        setError={setError}
      />
    );
  }

  return (
    <div className="flex min-h-screen overflow-x-hidden md:h-screen">
      <AppSidebar screen={screen} setScreen={setScreen} handleLogout={handleLogout} />

      <main
        className={cn(
          "relative grid flex-1 gap-4 overflow-hidden p-4 pb-24 md:gap-8 md:p-10 md:pb-10",
          ((screen === "feed" || screen === "explore" || screen === "profile") && selectedPost) ? "grid-cols-1 md:grid-cols-[minmax(0,1fr)_350px]" : "grid-cols-1"
        )}
        onClick={() => setSelectedPost(null)}
      >
        <div className="flex h-full min-w-0 flex-col gap-4 overflow-hidden md:gap-8">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-shrink-0 items-center justify-between rounded-2xl border border-secondary/30 bg-secondary/20 p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-secondary text-xs font-bold">{error}</p>
              <button onClick={() => setError(null)} className="text-secondary/60 hover:text-secondary">
                <X size={14} />
              </button>
            </motion.div>
          )}

          {(screen === "feed" || screen === "explore") && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6" onClick={(e) => e.stopPropagation()}>
              <div className="relative flex-1 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-accent transition-colors" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value) setSelectedPost(null);
                  }}
                  placeholder="Search moments, tags, or creators..."
                  className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-12 pr-4 text-sm transition-all focus:outline-none focus:border-accent/50 md:py-4"
                />
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="block sm:text-right">
                  <p className="text-xs font-bold">{user?.name}</p>
                  <p className="text-[10px] text-white/40">{user?.email}</p>
                </div>
                <UserAvatar user={user} className="w-10 h-10" iconSize={20} />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto pr-0 custom-scrollbar md:pr-4">
            <AnimatePresence mode="wait">
              {screen === "feed" && (
                <FeedScreen
                  loading={loading}
                  filteredPosts={filteredPosts}
                  selectedPost={selectedPost}
                  toggleSelectedPost={toggleSelectedPost}
                />
              )}
              {screen === "new-post" && (
                <NewPostScreen
                  previewUrls={previewUrls}
                  handleFileChange={handleFileChange}
                  newCaption={newCaption}
                  setNewCaption={setNewCaption}
                  tagsArray={tagsArray}
                  setTagsArray={setTagsArray}
                  tagInput={tagInput}
                  setTagInput={setTagInput}
                  isPrivate={isPrivate}
                  setIsPrivate={setIsPrivate}
                  handleUpload={handleUpload}
                  selectedFiles={selectedFiles}
                />
              )}
              {screen === "explore" && (
                <ExploreScreen
                  filteredPosts={filteredPosts}
                  selectedPost={selectedPost}
                  toggleSelectedPost={toggleSelectedPost}
                />
              )}
              {screen === "profile" && (
                <ProfileScreen
                  user={user}
                  profileAvatarPreview={profileAvatarPreview}
                  profileAvatarInputRef={profileAvatarInputRef}
                  handleProfileAvatarChange={handleProfileAvatarChange}
                  handleRemoveProfileAvatar={handleRemoveProfileAvatar}
                  isEditingProfileName={isEditingProfileName}
                  profileName={profileName}
                  profileNameInputRef={profileNameInputRef}
                  setProfileName={setProfileName}
                  handleProfileUpdate={handleProfileUpdate}
                  setIsEditingProfileName={setIsEditingProfileName}
                  posts={posts}
                  toggleSelectedPost={toggleSelectedPost}
                  handleExportData={handleExportData}
                  isDeleting={isDeleting}
                  setIsDeleting={setIsDeleting}
                  handleDeleteAccount={handleDeleteAccount}
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {(screen === "feed" || screen === "explore" || screen === "profile") && selectedPost && (
          <PostDetailsSidebar
            selectedPost={selectedPost}
            user={user}
            editCaption={editCaption}
            setEditCaption={setEditCaption}
            handleUpdatePost={handleUpdatePost}
            handleRate={handleRate}
            isConfirmingDelete={isConfirmingDelete}
            setIsConfirmingDelete={setIsConfirmingDelete}
            handleDeletePost={handleDeletePost}
            comments={comments}
            handleDeleteComment={handleDeleteComment}
            handleUpdateComment={handleUpdateComment}
            selectedPostTags={selectedPostTags}
            removeTag={removeTag}
            addTag={addTag}
            newComment={newComment}
            setNewComment={setNewComment}
            handleAddComment={handleAddComment}
            sharedWithUsers={sharedWithUsers}
            userSearch={userSearch}
            setIsSharing={setIsSharing}
            isSharing={isSharing}
            searchUsers={searchUsers}
            foundUsers={foundUsers}
            handleSharePost={handleSharePost}
            handleUnsharePost={handleUnsharePost}
            setSelectedPost={setSelectedPost}
          />
        )}
      </main>
    </div>
  );
}
