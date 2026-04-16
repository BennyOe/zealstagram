import { Camera, Image as ImageIcon, PlusSquare, Search, User } from "lucide-react";
import { cn } from "../lib/utils";
import type { Screen } from "../types/models";

export function AppSidebar({
  screen,
  setScreen,
  handleLogout,
}: {
  screen: Screen;
  setScreen: (screen: Screen) => void;
  handleLogout: () => void;
}) {
  return (
    <>
      <nav className="frosted-sidebar hidden w-64 flex-col p-8 md:flex">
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

      <nav className="fixed inset-x-3 bottom-3 z-30 rounded-[1.75rem] border border-white/10 bg-slate-950/85 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5 gap-1">
          <button onClick={() => setScreen("feed")} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold transition-colors", screen === "feed" ? "bg-white/10 text-white" : "text-white/45")}>
            <ImageIcon size={18} />
            <span>Feed</span>
          </button>
          <button onClick={() => setScreen("new-post")} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold transition-colors", screen === "new-post" ? "bg-white/10 text-white" : "text-white/45")}>
            <PlusSquare size={18} />
            <span>Post</span>
          </button>
          <button onClick={() => setScreen("explore")} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold transition-colors", screen === "explore" ? "bg-white/10 text-white" : "text-white/45")}>
            <Search size={18} />
            <span>Explore</span>
          </button>
          <button onClick={() => setScreen("profile")} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold transition-colors", screen === "profile" ? "bg-white/10 text-white" : "text-white/45")}>
            <User size={18} />
            <span>Profile</span>
          </button>
          <button onClick={handleLogout} className="flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold text-secondary/80 transition-colors hover:bg-secondary/10 hover:text-secondary">
            <Camera size={18} />
            <span>Logout</span>
          </button>
        </div>
      </nav>
    </>
  );
}
