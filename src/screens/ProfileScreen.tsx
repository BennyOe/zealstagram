import { Download, Pencil, Trash2, Upload, X } from "lucide-react";
import { motion } from "motion/react";
import { UserAvatar } from "../components/avatars";
import type { Post, UserData } from "../types/models";

export function ProfileScreen({
  user,
  profileAvatarPreview,
  profileAvatarInputRef,
  handleProfileAvatarChange,
  handleRemoveProfileAvatar,
  isEditingProfileName,
  profileName,
  profileNameInputRef,
  setProfileName,
  handleProfileUpdate,
  setIsEditingProfileName,
  posts,
  toggleSelectedPost,
  handleExportData,
  isDeleting,
  setIsDeleting,
  handleDeleteAccount,
}: any) {
  const myPosts = posts.filter((p: Post) => p.user_id === user?.id);

  return (
    <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-10 pb-24 md:space-y-12 md:pb-20" onClick={(e) => e.stopPropagation()}>
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:gap-8">
        <div onClick={() => profileAvatarInputRef.current?.click()} className="relative group text-left cursor-pointer">
          <UserAvatar user={{ ...user, avatar_url: profileAvatarPreview } as UserData} className="w-24 h-24 border-4 border-accent shadow-2xl bg-slate-900 md:w-32 md:h-32" iconSize={48} />
          <input ref={profileAvatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfileAvatarChange} />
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
        <div className="w-full">
          {isEditingProfileName ? (
            <input
              ref={profileNameInputRef}
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              onBlur={() => void handleProfileUpdate()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleProfileUpdate();
                if (e.key === "Escape") {
                  setProfileName(user?.name || "");
                  setIsEditingProfileName(false);
                }
              }}
              className="mb-2 w-full min-w-0 bg-transparent border-b border-accent/40 text-3xl font-black focus:outline-none focus:border-accent md:min-w-[260px] md:text-4xl"
            />
          ) : (
            <button onClick={() => setIsEditingProfileName(true)} className="relative mb-2 pr-8 text-left text-3xl font-black transition-colors hover:text-accent md:text-4xl">
              {user?.name}
              <Pencil size={14} className="absolute right-0 bottom-1 text-white/35" />
            </button>
          )}
          <p className="text-white/40 uppercase tracking-widest text-xs mb-4">{user?.email}</p>
          <p className="text-[10px] uppercase tracking-widest text-white/30 mb-4">Klick auf Name oder Bild zum Bearbeiten</p>
          <div className="flex gap-6">
            <div className="text-center">
              <p className="text-xl font-black">{myPosts.length}</p>
              <p className="text-[10px] uppercase tracking-widest text-white/40">Posts</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] uppercase tracking-widest text-white/40 font-bold">My Moments</h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {myPosts.map((post: Post) => (
            <div
              key={post.id}
              className="aspect-square rounded-2xl overflow-hidden frosted-card group cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                toggleSelectedPost(post);
              }}
            >
              <img src={post.image_path} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-white/5" />

      <div className="space-y-8">
        <h3 className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Account Settings</h3>

        <div className="frosted-panel space-y-8">
          <div className="flex flex-col items-start gap-4 md:flex-row">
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

          <div className="flex flex-col items-start gap-4 md:flex-row">
            <div className="p-3 bg-secondary/10 rounded-xl">
              <Trash2 size={24} className="text-secondary" />
            </div>
            <div>
              <h4 className="font-bold text-lg mb-1">Delete Account</h4>
              <p className="text-sm text-white/60 mb-4">Permanently remove your account and all associated data from ZEAL. This action is irreversible.</p>

              {!isDeleting ? (
                <button onClick={() => setIsDeleting(true)} className="px-6 py-2 bg-secondary/10 text-secondary border border-secondary/20 rounded-xl text-xs font-bold hover:bg-secondary hover:text-white transition-all">
                  Delete Everything
                </button>
              ) : (
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                  <button onClick={handleDeleteAccount} className="px-6 py-2 bg-secondary text-white rounded-xl text-xs font-bold hover:bg-secondary/80 transition-all">
                    Confirm Delete
                  </button>
                  <button onClick={() => setIsDeleting(false)} className="px-6 py-2 bg-white/5 text-white/60 rounded-xl text-xs font-bold hover:bg-white/10 transition-all">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 md:p-8">
          <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-bold mb-4">GDPR Compliance</h4>
          <p className="text-xs text-white/40 leading-relaxed">
            ZEAL is committed to protecting your privacy. We process your data based on your consent and for the performance of our services. You have the right to access, rectify, and erase your personal data at any time.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
