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
  );
}
