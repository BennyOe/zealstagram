import { PlusSquare, Shield, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "../lib/utils";

export function NewPostScreen({
  previewUrls,
  handleFileChange,
  newCaption,
  setNewCaption,
  tagsArray,
  setTagsArray,
  tagInput,
  setTagInput,
  isPrivate,
  setIsPrivate,
  handleUpload,
  selectedFiles,
}: any) {
  return (
    <motion.div
      key="new-post"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="frosted-panel"
      onClick={(e) => e.stopPropagation()}
    >
      <h2 className="mb-6 text-2xl font-black md:mb-8">New Moment</h2>

      <div className="space-y-6">
        <div
          onClick={() => document.getElementById("file-upload")?.click()}
          className="aspect-video rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:border-accent/50 transition-all group overflow-hidden relative"
        >
          {previewUrls.length > 0 ? (
            <div className="grid h-full w-full grid-cols-2 gap-1 p-1">
              {previewUrls.slice(0, 4).map((url: string, i: number) => (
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
            {tagsArray.map((tag: string, i: number) => (
              <span key={i} className="badge flex items-center gap-1">
                #{tag}
                <button onClick={() => setTagsArray(tagsArray.filter((_: string, idx: number) => idx !== i))}>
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

        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex min-w-0 items-center gap-3">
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
            <div className={cn("absolute top-1 w-3 h-3 rounded-full bg-white transition-all", isPrivate ? "right-1" : "left-1")} />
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
  );
}
