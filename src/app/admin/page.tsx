"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Lock,
  LogOut,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Video as VideoIcon,
  Upload,
  RotateCcw,
  ExternalLink,
  Pencil,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  loadLatestWork,
  saveLatestWorkDraft,
  clearLatestWorkDraft,
  type LatestWorkItem,
} from "@/lib/latestWorkStore";

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "navami2026";
const SESSION_AUTH_KEY = "navami_admin_unlocked";

const PRESET_CATEGORIES = [
  "Structural & Finishes",
  "Premium Interiors",
  "Kitchen & Cabinetry",
  "Civil Construction",
  "Architectural Detailing",
  "Elevation & Facade",
  "Turnkey Villa",
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminLatestWorkPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [items, setItems] = useState<LatestWorkItem[]>([]);
  const [isDraft, setIsDraft] = useState(false);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Turnkey Villa");
  const [src, setSrc] = useState("");
  const [poster, setPoster] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.sessionStorage.getItem(SESSION_AUTH_KEY) === "1") {
        setUnlocked(true);
      }
    }
    const loaded = loadLatestWork();
    setItems(loaded.items);
    setIsDraft(loaded.isDraft);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError("");
      window.sessionStorage.setItem(SESSION_AUTH_KEY, "1");
    } else {
      setPinError("Incorrect PIN. Please try again.");
    }
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(SESSION_AUTH_KEY);
    setUnlocked(false);
    setPinInput("");
  };

  const updateItems = (next: LatestWorkItem[]) => {
    setItems(next);
    saveLatestWorkDraft(next);
    setIsDraft(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setMediaType("image");
    setTitle("");
    setCategory("Turnkey Villa");
    setSrc("");
    setPoster("");
    setFormNotice("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      setMediaType("image");
      setFormNotice("Optimizing photo...");
      try {
        const dataUrl = await compressImageToDataUrl(file);
        setSrc(dataUrl);
        if (!title) {
          setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
        }
        setFormNotice(
          "Photo ready! It will be embedded directly when you save latest-work.json."
        );
      } catch {
        setFormNotice("Could not read image file.");
      }
    } else if (file.type.startsWith("video/")) {
      setMediaType("video");
      const cleanName = file.name.replace(/\s+/g, "-");
      setSrc(`/videos/${cleanName}`);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
      }
      setFormNotice(
        `Video path set to /videos/${cleanName}. Remember to copy "${file.name}" into your project's public/videos/${cleanName} folder before pushing to GitHub.`
      );
    } else {
      setFormNotice("Please choose an image (.jpg, .png, .webp) or video (.mp4, .webm) file.");
    }
  };

  const handleSubmitItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim() || !src.trim()) {
      setFormNotice("Please fill in Title, Category, and Media Source.");
      return;
    }

    if (editingId) {
      const next = items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: title.trim(),
              category: category.trim(),
              mediaType,
              src: src.trim(),
              poster: poster.trim() || undefined,
            }
          : item
      );
      updateItems(next);
      resetForm();
      return;
    }

    const newItem: LatestWorkItem = {
      id: Date.now().toString(),
      title: title.trim(),
      category: category.trim(),
      mediaType,
      src: src.trim(),
      poster: poster.trim() || undefined,
    };

    updateItems([newItem, ...items]);
    resetForm();
  };

  const startEdit = (item: LatestWorkItem) => {
    setEditingId(item.id);
    setMediaType(item.mediaType);
    setTitle(item.title);
    setCategory(item.category);
    setSrc(item.src);
    setPoster(item.poster || "");
    setFormNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    updateItems(next);
  };

  const deleteItem = (id: string) => {
    updateItems(items.filter((item) => item.id !== id));
    if (editingId === id) resetForm();
  };

  const handleSaveJsonFile = async () => {
    const jsonString = JSON.stringify(items, null, 2) + "\n";

    // Use native File System Access API when available (Chrome/Edge)
    const win = window as unknown as {
      showSaveFilePicker?: (opts: unknown) => Promise<{
        createWritable: () => Promise<{
          write: (data: string) => Promise<void>;
          close: () => Promise<void>;
        }>;
      }>;
    };

    if (win.showSaveFilePicker) {
      try {
        const handle = await win.showSaveFilePicker({
          suggestedName: "latest-work.json",
          types: [
            {
              description: "JSON File",
              accept: { "application/json": [".json"] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(jsonString);
        await writable.close();
        setSaveMessage(
          "Saved latest-work.json! Commit & push to GitHub to update your live Cloudflare site."
        );
        return;
      } catch (err) {
        // User cancelled save dialog
        if ((err as Error)?.name === "AbortError") return;
      }
    }

    // Fallback: standard browser download
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "latest-work.json";
    a.click();
    URL.revokeObjectURL(url);
    setSaveMessage(
      "Downloaded latest-work.json! Replace src/data/latest-work.json and push to GitHub."
    );
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(items, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetToPublished = () => {
    const published = clearLatestWorkDraft();
    setItems(published);
    setIsDraft(false);
    setSaveMessage("Reverted to published src/data/latest-work.json.");
    resetForm();
  };

  return (
    <main className="min-h-screen bg-[#f8f9fa] flex flex-col">
      <Navbar />

      <div className="flex-1 pt-28 sm:pt-32 pb-20 px-4 sm:px-8 lg:px-14 max-w-6xl w-full mx-auto">
        {!unlocked ? (
          <div className="max-w-md mx-auto mt-10 bg-white rounded-[28px] p-8 shadow-xl border border-[#dbd0be]/60 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#2f3d4d] text-[#dbd0be] flex items-center justify-center mx-auto mb-5 shadow-md">
              <Lock size={24} />
            </div>
            <h1 className="font-serif font-bold text-2xl text-[#2f3d4d] mb-2">
              Latest Work Admin
            </h1>
            <p className="text-xs sm:text-sm text-[#2f3d4d]/70 mb-6">
              Enter your admin PIN to add, edit, or reorder photos &amp; videos in{" "}
              <span className="font-semibold text-[#2f3d4d]">Our Latest Work</span>.
            </p>

            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter Admin PIN"
                autoFocus
                className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be] bg-[#f8f9fa] text-center text-sm tracking-widest focus:outline-none focus:border-[#c86931]"
              />
              {pinError && (
                <p className="text-xs text-red-600 font-medium">{pinError}</p>
              )}
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors shadow-md"
              >
                Unlock Admin
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Top Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-[24px] p-6 shadow-sm border border-[#dbd0be]/50">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c86931]">
                    Admin Panel
                  </span>
                  {isDraft && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Local Preview Draft
                    </span>
                  )}
                </div>
                <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[#2f3d4d]">
                  Manage &ldquo;Our Latest Work&rdquo;
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/#portfolio"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#dbd0be] text-[#2f3d4d] hover:bg-[#dbd0be]/30 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <span>Preview Section</span>
                  <ExternalLink size={13} />
                </Link>
                {isDraft && (
                  <button
                    type="button"
                    onClick={handleResetToPublished}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#dbd0be] text-[#2f3d4d]/80 hover:text-red-600 hover:border-red-300 text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    <RotateCcw size={13} />
                    <span>Reset Draft</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#2f3d4d]/10 hover:bg-[#2f3d4d] text-[#2f3d4d] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <LogOut size={13} />
                  <span>Lock</span>
                </button>
              </div>
            </div>

            {/* Add / Edit Card */}
            <div className="bg-white rounded-[28px] p-6 sm:p-8 shadow-md border border-[#dbd0be]/50">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif font-bold text-xl text-[#2f3d4d]">
                  {editingId ? "Edit Media Item" : "Add Photo or Video"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#6d8fa3] hover:text-[#c86931]"
                  >
                    <X size={14} /> Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitItem} className="space-y-5">
                {/* Media Type Toggle */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMediaType("image")}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                      mediaType === "image"
                        ? "bg-[#2f3d4d] text-white shadow-md"
                        : "bg-[#f8f9fa] text-[#2f3d4d]/70 border border-[#dbd0be]"
                    }`}
                  >
                    <ImageIcon size={15} />
                    <span>Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaType("video")}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                      mediaType === "video"
                        ? "bg-[#2f3d4d] text-white shadow-md"
                        : "bg-[#f8f9fa] text-[#2f3d4d]/70 border border-[#dbd0be]"
                    }`}
                  >
                    <VideoIcon size={15} />
                    <span>Video</span>
                  </button>

                  <label className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#c86931]/10 hover:bg-[#c86931] text-[#c86931] hover:text-white border border-[#c86931]/30 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors">
                    <Upload size={14} />
                    <span>Choose File from Device</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                </div>

                {formNotice && (
                  <p className="text-xs bg-[#dbd0be]/25 border border-[#dbd0be] text-[#2f3d4d] px-4 py-2.5 rounded-xl">
                    {formNotice}
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="admin-title"
                      className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                    >
                      Project Title *
                    </label>
                    <input
                      id="admin-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Modern Villa Elevation"
                      className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-category"
                      className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                    >
                      Category *
                    </label>
                    <input
                      id="admin-category"
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="e.g. Turnkey Villa"
                      className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {PRESET_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`text-[10px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                            category === cat
                              ? "bg-[#2f3d4d] text-white"
                              : "bg-[#dbd0be]/30 text-[#2f3d4d]/75 hover:bg-[#dbd0be]/60"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="admin-src"
                      className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                    >
                      {mediaType === "video"
                        ? "Video Path or URL *"
                        : "Photo Path, URL, or Uploaded Data *"}
                    </label>
                    <input
                      id="admin-src"
                      type="text"
                      value={src}
                      onChange={(e) => setSrc(e.target.value)}
                      placeholder={
                        mediaType === "video"
                          ? "/videos/navami-cinematic-render.mp4"
                          : "/images/portfolio/villa.jpg or https://..."
                      }
                      className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                    />
                  </div>

                  {mediaType === "video" && (
                    <div>
                      <label
                        htmlFor="admin-poster"
                        className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                      >
                        Video Thumbnail / Poster (Optional)
                      </label>
                      <input
                        id="admin-poster"
                        type="text"
                        value={poster}
                        onChange={(e) => setPoster(e.target.value)}
                        placeholder="/images/about-villa-day.jpg"
                        className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all"
                  >
                    <Plus size={16} />
                    <span>{editingId ? "Update Item" : "Add to Latest Work"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Publish / Export to GitHub Bar */}
            <div className="bg-[#2f3d4d] text-white rounded-[28px] p-6 sm:p-8 shadow-lg border border-[#dbd0be]/30">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#dbd0be] block mb-1">
                    Publish to Live Website (GitHub + Cloudflare)
                  </span>
                  <h3 className="font-serif font-bold text-xl mb-1">
                    Save Changes to Project
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
                    Your edits preview immediately in this browser. To publish them for all visitors, save{" "}
                    <code className="bg-white/10 px-1.5 py-0.5 rounded text-[#dbd0be]">
                      src/data/latest-work.json
                    </code>{" "}
                    and push to GitHub.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleSaveJsonFile}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#c86931] hover:bg-[#b35924] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-colors"
                  >
                    <Download size={16} />
                    <span>Save latest-work.json</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm uppercase tracking-wider border border-white/20 transition-colors"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copied ? "Copied!" : "Copy JSON"}</span>
                  </button>
                </div>
              </div>

              {saveMessage && (
                <div className="mt-4 text-xs bg-white/10 border border-[#dbd0be]/40 text-[#dbd0be] px-4 py-2.5 rounded-xl">
                  {saveMessage}
                </div>
              )}
            </div>

            {/* Existing Items Grid */}
            <div>
              <h2 className="font-serif font-bold text-xl text-[#2f3d4d] mb-4">
                Current Items ({items.length})
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-[24px] overflow-hidden border border-[#dbd0be]/50 shadow-sm flex flex-col"
                  >
                    <div className="relative aspect-[4/3] bg-[#2f3d4d]/10">
                      {item.mediaType === "video" ? (
                        <video
                          src={item.src}
                          poster={item.poster}
                          muted
                          playsInline
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.src}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#2f3d4d]/85 text-white text-[10px] font-bold uppercase tracking-wider">
                        {item.mediaType === "video" ? "Video" : "Photo"}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <span className="inline-block text-[10px] font-bold text-[#c86931] uppercase tracking-wider mb-1">
                          {item.category}
                        </span>
                        <h3 className="font-bold text-sm text-[#2f3d4d] leading-snug">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#dbd0be]/40">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move up"
                            className="p-2 rounded-lg hover:bg-[#f8f9fa] text-[#2f3d4d] disabled:opacity-30"
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, 1)}
                            disabled={idx === items.length - 1}
                            aria-label="Move down"
                            className="p-2 rounded-lg hover:bg-[#f8f9fa] text-[#2f3d4d] disabled:opacity-30"
                          >
                            <ArrowDown size={15} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label="Edit item"
                            className="p-2 rounded-lg hover:bg-[#f8f9fa] text-[#6d8fa3] hover:text-[#2f3d4d]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteItem(item.id)}
                            aria-label="Delete item"
                            className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
