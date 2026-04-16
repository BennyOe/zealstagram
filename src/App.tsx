import React, { useState, useEffect, useRef } from "react";
import { 
  Camera, 
  Heart, 
  MessageCircle, 
  User, 
  Upload,
  Search, 
  PlusSquare, 
  Settings, 
  LogOut, 
  Image as ImageIcon,
  Share2,
  Star,
  Shield,
  Download,
  Trash2,
  ChevronLeft,
  Pencil,
  X,
  Send,
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "./lib/utils";

// --- Types ---

type Screen = "feed" | "explore" | "new-post" | "messages" | "profile" | "auth";
interface UserData {
  id: number;
  email: string;
  name: string;
  avatar_url?: string | null;
}

interface Post {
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

interface Comment {
  id: number;
  user_id: number;
  author_name: string;
  author_avatar_url?: string | null;
  content: string;
  created_at: string;
}

// --- Components ---

const GlassButton = ({ children, onClick, className, active }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "p-3 rounded-2xl transition-all duration-300 flex items-center justify-center",
      active ? "bg-cyan-400 text-black scale-110 shadow-[0_0_20px_rgba(0,255,255,0.3)]" : "text-white/60 hover:text-white hover:bg-white/10",
      className
    )}
  >
    {children}
  </button>
);

const getDisplayTags = (tags: string) =>
  (tags || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

const UserAvatar = ({ user, className = "", iconSize = 20 }: { user?: UserData | null; className?: string; iconSize?: number }) => (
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

const PostAuthorAvatar = ({ post, className = "", iconSize = 14 }: { post: Post; className?: string; iconSize?: number }) => (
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

const PostCard = ({ post, onRate, onComment, onSelect, isSelected }: any) => {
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
          <div className="flex items-center gap-1 text-amber-400 text-[10px]">
            <Star size={12} fill="currentColor" />
            <span className="font-mono">{post.avg_rating?.toFixed(1) || "0.0"}</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {displayTags.map((tag: string, i: number) => (
            <span key={i} className="text-[10px] text-accent font-medium">#{tag}</span>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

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
  
  // Auth Form State
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  // New Post State
  const [newCaption, setNewCaption] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tagsArray, setTagsArray] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit State
  const [editCaption, setEditCaption] = useState("");
  const [editTags, setEditTags] = useState("");
  const [isEditingPost, setIsEditingPost] = useState(false);
  
  // Sharing State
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
      setEditTags(selectedPost.tags || "");
      setIsEditingPost(false);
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
        setError(data.error);
      }
    } catch (err) {
      setError("Auth failed");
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
    selectedFiles.forEach(file => {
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
    // Note: In a real app, you'd pass token in headers, but for a simple download link, 
    // you might need a different approach or a temporary download token.
    // For this prototype, we'll use a fetch and blob approach to keep headers.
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
      fetchPosts();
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

  const filteredPosts = posts.filter(post => {
    const query = searchQuery.toLowerCase();
    const captionMatch = (post.caption || "").toLowerCase().includes(query);
    const tagsMatch = (post.tags || "").toLowerCase().includes(query);
    const authorMatch = (post.author_name || "").toLowerCase().includes(query);
    return captionMatch || tagsMatch || authorMatch;
  });

  const handleUpdatePost = async (postId: number, updates: { caption?: string, tags?: string, is_private?: boolean }) => {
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
        fetchPosts();
        if (selectedPost && selectedPost.id === postId) {
          const updatedPost = { ...selectedPost, ...updates };
          // Ensure is_private is a number (0 or 1) in local state for consistency
          if (typeof updates.is_private === 'boolean') {
            (updatedPost as any).is_private = updates.is_private ? 1 : 0;
          }
          setSelectedPost(updatedPost as Post);
        }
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

  const handleRate = async (postId: number, score: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}/rate`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ score })
      });
      if (res.ok) {
        const updatedPosts = await (await fetch("/api/posts", {
          headers: { Authorization: `Bearer ${token}` }
        })).json();
        setPosts(updatedPosts);
        const updatedSelected = updatedPosts.find((p: Post) => p.id === postId);
        if (updatedSelected) setSelectedPost(updatedSelected);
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

  // --- Render Screens ---

  if (screen === "auth") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md frosted-panel p-10"
        >
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black tracking-tighter  text-accent">
              ZEAL<span className="font-script text-secondary text-xl lowercase ml-0.5">stagram</span>
            </h1>
          </div>

          <form onSubmit={handleAuth} className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
                  placeholder="Alex Zeal"
                  required
                />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
                placeholder="alex@zeal.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-4">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-6 py-4 focus:outline-none focus:border-accent/50 transition-colors"
                placeholder="••••••••"
                required
              />
            </div>

            <button type="submit" className="w-full btn-primary py-4 text-lg mt-4">
              {isLogin ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-white/40 hover:text-accent text-xs transition-colors"
            >
              {isLogin ? "Don't have an account? Join ZEALstagram" : "Already a member? Sign in"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar Navigation */}
      <nav className="frosted-sidebar w-64 flex flex-col p-8">
        <div className="flex items-center gap-2 mb-12 px-2">
          <div className="w-8 h-8 bg-accent rounded-xl flex items-center justify-center shadow-lg shadow-accent/20">
            <Camera className="text-white" size={18} />
          </div>
          <h1 className="text-2xl font-black tracking-tighter">
            ZEAL<span className="font-script text-secondary text-xl lowercase ml-0.5">stagram</span>
          </h1>
        </div>
        
        <div className="flex-1 space-y-2">
          <button onClick={() => setScreen("feed")} className={cn("nav-link w-full", screen === "feed" && "active")}>
            <ImageIcon size={18} />
            <span>Zeal Feed</span>
          </button>
          <button onClick={() => setScreen("new-post")} className={cn("nav-link w-full", screen === "new-post" && "active")}>
            <PlusSquare size={18} />
            <span>New Post</span>
          </button>
          <button onClick={() => setScreen("explore")} className={cn("nav-link w-full", screen === "explore" && "active")}>
            <Search size={18} />
            <span>Explore Zeal</span>
          </button>
          <button onClick={() => setScreen("profile")} className={cn("nav-link w-full", screen === "profile" && "active")}>
            <User size={18} />
            <span>Profile</span>
          </button>
        </div>

        <div className="mt-auto pt-8 border-t border-white/5 space-y-6">
          <div className="space-y-4">
            <button onClick={handleLogout} className="btn-outline w-full py-2 text-[11px] text-secondary border-secondary/30 hover:bg-secondary/10">Logout</button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main 
        className={cn(
          "flex-1 p-10 overflow-hidden grid gap-8 relative",
          ((screen === "feed" || screen === "explore" || screen === "profile") && selectedPost) ? "grid-cols-[1fr_350px]" : "grid-cols-1"
        )}
        onClick={() => setSelectedPost(null)}
      >
        <div 
          className="flex flex-col gap-8 overflow-hidden h-full"
        >
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-secondary/20 border border-secondary/30 rounded-2xl flex items-center justify-between flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-secondary text-xs font-bold">{error}</p>
              <button onClick={() => setError(null)} className="text-secondary/60 hover:text-secondary">
                <X size={14} />
              </button>
            </motion.div>
          )}
          
          {/* Header with Search - Only on Feed and Explore */}
          {(screen === "feed" || screen === "explore") && (
            <div 
              className="flex items-center justify-between gap-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex-1 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-accent transition-colors" size={18} />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value) setSelectedPost(null);
                  }}
                  placeholder="Search moments, tags, or creators..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-accent/50 transition-all text-sm"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold">{user?.name}</p>
                  <p className="text-[10px] text-white/40">{user?.email}</p>
                </div>
                <UserAvatar user={user} className="w-10 h-10" iconSize={20} />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
            <AnimatePresence mode="wait">
              {screen === "feed" && (
                <motion.div 
                  key="feed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="grid grid-cols-2 gap-6 pb-10">
                    {loading ? (
                      <div className="col-span-2 flex justify-center py-20">
                        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : (
                      filteredPosts.map(post => (
                        <div 
                          key={post.id}
                          className={cn(
                            "transition-all duration-500 ease-in-out",
                            selectedPost?.id === post.id ? "col-span-2" : "col-span-1"
                          )}
                        >
                          <PostCard 
                            post={post} 
                            onRate={handleRate}
                            onComment={(id) => console.log("Comment on", id)}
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
              )}
            {screen === "new-post" && (
              <motion.div 
                key="new-post"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="frosted-panel"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 className="text-2xl font-black mb-8">New Moment</h2>
                
                <div className="space-y-6">
                  <div 
                    onClick={() => document.getElementById("file-upload")?.click()}
                    className="aspect-video rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:border-accent/50 transition-all group overflow-hidden relative"
                  >
                    {previewUrls.length > 0 ? (
                      <div className="grid grid-cols-2 w-full h-full gap-1 p-1">
                        {previewUrls.slice(0, 4).map((url, i) => (
                          <img key={i} src={url} className="w-full h-full object-cover rounded-lg" />
                        ))}
                        {previewUrls.length > 4 && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold">
                            +{previewUrls.length - 4} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <PlusSquare size={32} className="text-white/20 group-hover:text-accent mb-2" />
                        <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Select Images (Bulk)</p>
                      </>
                    )}
                    <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/*" multiple />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-2">Caption</label>
                    <textarea 
                      value={newCaption}
                      onChange={(e) => setNewCaption(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-accent/50 transition-colors h-24 resize-none text-sm"
                      placeholder="Describe the feeling..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-2">Tags</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {tagsArray.map((tag, i) => (
                        <span key={i} className="badge flex items-center gap-1">
                          #{tag}
                          <button onClick={() => setTagsArray(tagsArray.filter((_, idx) => idx !== i))}>
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <input 
                      type="text"
                      value={tagInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.endsWith(" ")) {
                          const tag = val.trim();
                          if (tag && !tagsArray.includes(tag)) {
                            setTagsArray([...tagsArray, tag]);
                          }
                          setTagInput("");
                        } else {
                          setTagInput(val);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && tagInput.trim()) {
                          const tag = tagInput.trim();
                          if (!tagsArray.includes(tag)) {
                            setTagsArray([...tagsArray, tag]);
                          }
                          setTagInput("");
                        }
                      }}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-accent/50 transition-colors text-sm"
                      placeholder="Type and press space..."
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                    <div className="flex items-center gap-3">
                      <Shield size={18} className={isPrivate ? "text-accent" : "text-white/40"} />
                      <div>
                        <p className="text-xs font-bold">Private Moment</p>
                        <p className="text-[9px] text-white/40 uppercase tracking-tighter">Only visible to you and shared friends</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsPrivate(!isPrivate)}
                      className={cn(
                        "w-10 h-5 rounded-full transition-colors relative",
                        isPrivate ? "bg-accent" : "bg-white/10"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-3 h-3 rounded-full bg-white transition-all",
                        isPrivate ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <button 
                    onClick={handleUpload}
                    disabled={selectedFiles.length === 0}
                    className="w-full btn-primary py-4 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Publish {selectedFiles.length > 1 ? `${selectedFiles.length} Moments` : "Moment"} to ZEAL
                  </button>
                </div>
              </motion.div>
            )}

            {screen === "explore" && (
              <motion.div 
                key="explore"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-8 pb-10"
              >
                <h2 className="text-4xl font-black">Explore Zeal</h2>
                <div className="grid grid-cols-3 gap-4">
                  {filteredPosts.map(post => (
                    <div 
                      key={post.id} 
                      className={cn("aspect-square rounded-2xl overflow-hidden frosted-card group cursor-pointer border-2 transition-all", selectedPost?.id === post.id ? "border-accent" : "border-transparent")} 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectedPost(post);
                      }}
                    >
                      <img src={post.image_path} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent">
                        <div className="flex items-center gap-2">
                          <PostAuthorAvatar post={post} className="w-6 h-6" iconSize={12} />
                          <p className="text-[11px] font-bold text-white truncate">{post.author_name}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {screen === "profile" && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-12 pb-20"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-8">
                  <div
                    onClick={() => profileAvatarInputRef.current?.click()}
                    className="relative group text-left cursor-pointer"
                  >
                    <UserAvatar user={{ ...user, avatar_url: profileAvatarPreview }} className="w-32 h-32 border-4 border-accent shadow-2xl bg-slate-900" iconSize={64} />
                    <input
                      ref={profileAvatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleProfileAvatarChange}
                    />
                    {!profileAvatarPreview && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 group-hover:bg-black/45 transition-colors">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Upload size={28} className="text-white" />
                        </span>
                      </span>
                    )}
                    {profileAvatarPreview && (
                      <button
                        type="button"
                        onClick={handleRemoveProfileAvatar}
                        className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-black/75 border border-white/10 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 hover:border-secondary/60 hover:text-secondary transition-all"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  <div>
                    {isEditingProfileName ? (
                      <input
                        ref={profileNameInputRef}
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        onBlur={() => void handleProfileUpdate()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void handleProfileUpdate();
                          }
                          if (e.key === "Escape") {
                            setProfileName(user?.name || "");
                            setIsEditingProfileName(false);
                          }
                        }}
                        className="text-4xl font-black mb-2 bg-transparent border-b border-accent/40 focus:outline-none focus:border-accent min-w-[260px]"
                      />
                    ) : (
                      <button
                        onClick={() => setIsEditingProfileName(true)}
                        className="relative text-4xl font-black mb-2 pr-8 text-left hover:text-accent transition-colors"
                      >
                        {user?.name}
                        <Pencil size={14} className="absolute right-0 bottom-1 text-white/35" />
                      </button>
                    )}
                    <p className="text-white/40 uppercase tracking-widest text-xs mb-4">{user?.email}</p>
                    <p className="text-[10px] uppercase tracking-widest text-white/30 mb-4">Klick auf Name oder Bild zum Bearbeiten</p>
                    <div className="flex gap-6">
                      <div className="text-center">
                        <p className="text-xl font-black">{posts.filter(p => p.user_id === user?.id).length}</p>
                        <p className="text-[10px] uppercase tracking-widest text-white/40">Posts</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[10px] uppercase tracking-widest text-white/40 font-bold">My Moments</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {posts.filter(p => p.user_id === user?.id).map(post => (
                      <div key={post.id} className="aspect-square rounded-2xl overflow-hidden frosted-card group cursor-pointer" onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectedPost(post);
                      }}>
                        <img src={post.image_path} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="h-px bg-white/5" />

                <div className="space-y-8">
                  <h3 className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Account Settings</h3>
                  
                  <div className="frosted-panel space-y-8">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-accent/10 rounded-xl">
                        <Download size={24} className="text-accent" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg mb-1">Export My Data</h4>
                        <p className="text-sm text-white/60 mb-4">Download a complete archive of your posts, comments, and profile information in XML format.</p>
                        <button onClick={handleExportData} className="btn-outline text-xs py-2 px-4">Export User XML</button>
                      </div>
                    </div>

                    <div className="h-px bg-white/10" />

                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-secondary/10 rounded-xl">
                        <Trash2 size={24} className="text-secondary" />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg mb-1">Delete Account</h4>
                        <p className="text-sm text-white/60 mb-4">Permanently remove your account and all associated data from ZEAL. This action is irreversible.</p>
                        
                        {!isDeleting ? (
                          <button 
                            onClick={() => setIsDeleting(true)}
                            className="px-6 py-2 bg-secondary/10 text-secondary border border-secondary/20 rounded-xl text-xs font-bold hover:bg-secondary hover:text-white transition-all"
                          >
                            Delete Everything
                          </button>
                        ) : (
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={handleDeleteAccount}
                              className="px-6 py-2 bg-secondary text-white rounded-xl text-xs font-bold hover:bg-secondary/80 transition-all"
                            >
                              Confirm Delete
                            </button>
                            <button 
                              onClick={() => setIsDeleting(false)}
                              className="px-6 py-2 bg-white/5 text-white/60 rounded-xl text-xs font-bold hover:bg-white/10 transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-8 bg-white/5 rounded-[2rem] border border-white/10">
                    <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-bold mb-4">GDPR Compliance</h4>
                    <p className="text-xs text-white/40 leading-relaxed">
                      ZEAL is committed to protecting your privacy. We process your data based on your consent and for the performance of our services. You have the right to access, rectify, and erase your personal data at any time.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

        {/* Details Sidebar - Only if post selected */}
        {(screen === "feed" || screen === "explore" || screen === "profile") && selectedPost && (
	          <div 
	            className="frosted-panel flex flex-col w-[350px] overflow-hidden"
	            onClick={(e) => e.stopPropagation()}
	          >
	            <div className="flex-1 flex flex-col overflow-hidden">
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
                      <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold mb-2">Your Rating</p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button 
                            key={star}
                            onClick={() => handleRate(selectedPost.id, star)}
                            className="transition-transform hover:scale-125"
                          >
                            <Star 
                              size={16} 
                              className={cn(
                                "transition-colors",
                                star <= (selectedPost.user_rating || 0) ? "fill-amber-400 text-amber-400" : "text-white/20"
                              )} 
                            />
                          </button>
                        ))}
                        <span className="text-[10px] text-white/40 ml-2 font-bold">
                          {selectedPost.user_rating ? `${selectedPost.user_rating}/5` : "Not rated"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-white/50 font-bold">
                      <span>Average {selectedPost.avg_rating?.toFixed(1) || "0.0"}/5</span>
                      <span className="text-white/25">•</span>
                      <span>{selectedPost.rating_count || 0} votes</span>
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
                        className={cn(
                          "w-8 h-4 rounded-full transition-colors relative",
                          selectedPost.is_private === 1 ? "bg-secondary" : "bg-white/10"
                        )}
                      >
                        <div className={cn(
                          "absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all",
                          selectedPost.is_private === 1 ? "right-0.5" : "left-0.5"
                        )} />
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
                          <button 
                            onClick={() => handleDeletePost(selectedPost.id)}
                            className="flex-1 p-3 bg-secondary text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-all"
                          >
                            Confirm Delete
                          </button>
                          <button 
                            onClick={() => setIsConfirmingDelete(false)}
                            className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl text-white/60 text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8">
                  <div className="space-y-4">
                    <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Comments</p>
                    <div className="space-y-3">
                      {comments.length === 0 && (
                        <p className="text-[10px] text-white/20 italic">No comments yet.</p>
                      )}
                      {comments.map(c => (
                        <div key={c.id} className="flex gap-2">
                          <div className="w-6 h-6 rounded-full bg-white/10 flex-shrink-0 overflow-hidden flex items-center justify-center">
                            {c.author_avatar_url ? (
                              <img
                                src={c.author_avatar_url}
                                alt={c.author_name || "Comment author"}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <User size={10} className="text-white/40" />
                            )}
                          </div>
                          <div className="bg-white/5 rounded-xl p-2 flex-1">
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <p className="text-[10px] font-bold">{c.author_name}</p>
                              {c.user_id === user?.id && (
                                <button
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="text-[9px] uppercase tracking-widest text-white/30 hover:text-secondary transition-colors"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            <p className="text-[10px] text-white/60">{c.content}</p>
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
                            <button 
                              onClick={() => removeTag(tag)}
                              className="hover:text-secondary transition-colors opacity-0 group-hover:opacity-100"
                            >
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
                            sharedWithUsers.map(u => (
                              <div key={u.id} className="flex items-center justify-between p-2 bg-white/5 rounded-lg border border-white/5 group">
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold">{u.name}</span>
                                  <span className="text-[8px] text-white/40">{u.email}</span>
                                </div>
                                <button 
                                  onClick={() => handleUnsharePost(u.id)}
                                  className="p-1 hover:bg-secondary/20 text-secondary/40 hover:text-secondary rounded transition-colors"
                                  title="Remove access"
                                >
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
                        <button 
                          onClick={() => setIsSharing(!isSharing)}
                          className="btn-outline w-full py-2 text-[10px] flex items-center justify-center gap-2"
                        >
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
                              {foundUsers.map(u => (
                                <button 
                                  key={u.id}
                                  onClick={() => handleSharePost(u.id)}
                                  className="w-full text-left p-2 hover:bg-white/5 rounded text-[9px] flex justify-between items-center group"
                                >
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
        )}
      </main>

    </div>
  );
}
