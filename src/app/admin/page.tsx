"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  FolderPlus,
  Cloud,
  Database,
  Loader2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  fetchLiveLatestWork,
  getPublishedLatestWork,
  loadLatestWork,
  saveLatestWorkDraft,
  clearLatestWorkDraft,
  uploadMediaToSupabase,
  type LatestWorkData,
  type LatestWorkItem,
} from "@/lib/latestWorkStore";

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "navami2026";
const SESSION_AUTH_KEY = "navami_admin_unlocked";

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
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);

  // Supabase email/password login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Fallback PIN state (only when Supabase is not configured)
  const [pinInput, setPinInput] = useState("");

  const [categories, setCategories] = useState<string[]>([
    "Interiors",
    "Exteriors",
    "Construction",
    "Architecture",
  ]);
  const [items, setItems] = useState<LatestWorkItem[]>([]);
  const [isDraft, setIsDraft] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>("All Projects");

  // Category creation state
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryMessage, setCategoryMessage] = useState("");

  // Add / Edit item form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Interiors");
  const [description, setDescription] = useState("");
  const [src, setSrc] = useState("");
  const [poster, setPoster] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshData = useCallback(async () => {
    if (isSupabaseConfigured) {
      const { data } = await fetchLiveLatestWork({ allowEmptyItems: true });
      setCategories(data.categories);
      setItems(data.items);
      if (data.categories.length > 0) {
        setCategory((prev) =>
          data.categories.includes(prev) ? prev : data.categories[0]
        );
      }
      setIsDraft(false);
    } else {
      const loaded = loadLatestWork();
      setCategories(loaded.data.categories);
      setItems(loaded.data.items);
      if (loaded.data.categories.length > 0) {
        setCategory(loaded.data.categories[0]);
      }
      setIsDraft(loaded.isDraft);
    }
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setAuthLoading(false);
        return;
      }

      supabase.auth.getSession().then(({ data }) => {
        const hasSession = Boolean(data.session);
        setUnlocked(hasSession);
        setAuthLoading(false);
        if (hasSession) {
          refreshData();
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        const hasSession = Boolean(session);
        setUnlocked(hasSession);
        if (hasSession) {
          refreshData();
        }
      });

      return () => subscription.unsubscribe();
    } else {
      if (
        typeof window !== "undefined" &&
        window.sessionStorage.getItem(SESSION_AUTH_KEY) === "1"
      ) {
        setUnlocked(true);
      }
      refreshData();
    }
  }, [refreshData]);

  const persistLocalDraft = (
    nextCategories: string[],
    nextItems: LatestWorkItem[]
  ) => {
    const payload: LatestWorkData = {
      categories: nextCategories,
      items: nextItems,
    };
    setCategories(nextCategories);
    setItems(nextItems);
    saveLatestWorkDraft(payload);
    setIsDraft(true);
  };

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setAuthError("");
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setAuthLoading(false);

    if (error) {
      setAuthError(error.message);
    }
  };

  const handlePinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setAuthError("");
      window.sessionStorage.setItem(SESSION_AUTH_KEY, "1");
    } else {
      setAuthError("Incorrect PIN. Please try again.");
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      await supabase?.auth.signOut();
    } else {
      window.sessionStorage.removeItem(SESSION_AUTH_KEY);
    }
    setUnlocked(false);
    setPinInput("");
    setPassword("");
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    const exists = categories.some(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setCategoryMessage(`Category "${trimmed}" already exists.`);
      return;
    }

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase.from("work_categories").insert({
        name: trimmed,
        sort_order: categories.length + 1,
      });
      if (error) {
        setCategoryMessage(`Error: ${error.message}`);
        return;
      }
      await refreshData();
    } else {
      persistLocalDraft([...categories, trimmed], items);
    }

    setCategory(trimmed);
    setNewCategoryName("");
    setCategoryMessage(`Created category "${trimmed}".`);
  };

  const handleDeleteCategory = async (catToDelete: string) => {
    if (categories.length <= 1) {
      setCategoryMessage("You must keep at least one category.");
      return;
    }

    const nextCategories = categories.filter((c) => c !== catToDelete);
    const fallbackCategory = nextCategories[0];

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      await supabase
        .from("work_items")
        .update({ category: fallbackCategory })
        .eq("category", catToDelete);
      const { error } = await supabase
        .from("work_categories")
        .delete()
        .eq("name", catToDelete);
      if (error) {
        setCategoryMessage(`Error: ${error.message}`);
        return;
      }
      await refreshData();
    } else {
      const nextItems = items.map((item) =>
        item.category === catToDelete
          ? { ...item, category: fallbackCategory }
          : item
      );
      persistLocalDraft(nextCategories, nextItems);
    }

    if (category === catToDelete) setCategory(fallbackCategory);
    if (filterCategory === catToDelete) setFilterCategory("All Projects");
    setCategoryMessage(
      `Removed "${catToDelete}". Any existing items were moved to "${fallbackCategory}".`
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setMediaType("image");
    setTitle("");
    setCategory(categories[0] || "Interiors");
    setDescription("");
    setSrc("");
    setPoster("");
    setFormNotice("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImg = file.type.startsWith("image/");
    const isVid = file.type.startsWith("video/");
    if (!isImg && !isVid) {
      setFormNotice(
        "Please choose an image (.jpg, .png, .webp) or video (.mp4, .webm) file."
      );
      return;
    }

    setMediaType(isVid ? "video" : "image");
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
    }

    if (isSupabaseConfigured) {
      setUploading(true);
      setFormNotice(
        `Uploading ${isVid ? "video" : "photo"} to live cloud storage...`
      );
      try {
        const publicUrl = await uploadMediaToSupabase(file);
        setSrc(publicUrl);
        setFormNotice(
          `${isVid ? "Video" : "Photo"} uploaded! Click "${
            editingId ? "Update Item" : "Add to Latest Work"
          }" to publish it live.`
        );
      } catch (err) {
        setFormNotice(`Upload failed: ${(err as Error).message}`);
      } finally {
        setUploading(false);
      }
      return;
    }

    // Static fallback mode
    if (isImg) {
      setFormNotice("Optimizing photo...");
      try {
        const dataUrl = await compressImageToDataUrl(file);
        setSrc(dataUrl);
        setFormNotice(
          "Photo ready! It will be embedded when you save latest-work.json."
        );
      } catch {
        setFormNotice("Could not read image file.");
      }
    } else {
      const cleanName = file.name.replace(/\s+/g, "-");
      setSrc(`/videos/${cleanName}`);
      setFormNotice(
        `Video path set to /videos/${cleanName}. Remember to copy "${file.name}" into public/videos/${cleanName} before pushing to GitHub.`
      );
    }
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim() || !src.trim()) {
      setFormNotice("Please fill in House Title, Category, and Media Source.");
      return;
    }

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      setSaving(true);

      if (editingId) {
        const { error } = await supabase
          .from("work_items")
          .update({
            title: title.trim(),
            category: category.trim(),
            description: description.trim(),
            media_type: mediaType,
            src: src.trim(),
            poster: poster.trim() || null,
          })
          .eq("id", editingId);

        setSaving(false);
        if (error) {
          setFormNotice(`Update failed: ${error.message}`);
          return;
        }
      } else {
        const minOrder =
          items.length > 0 ? -items.length - 1 : 0;
        const { error } = await supabase.from("work_items").insert({
          title: title.trim(),
          category: category.trim(),
          description: description.trim(),
          media_type: mediaType,
          src: src.trim(),
          poster: poster.trim() || null,
          sort_order: minOrder,
        });

        setSaving(false);
        if (error) {
          setFormNotice(`Save failed: ${error.message}`);
          return;
        }
      }

      await refreshData();
      resetForm();
      return;
    }

    // Static fallback mode
    if (editingId) {
      const next = items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: title.trim(),
              category: category.trim(),
              description: description.trim(),
              mediaType,
              src: src.trim(),
              poster: poster.trim() || undefined,
            }
          : item
      );
      persistLocalDraft(categories, next);
      resetForm();
      return;
    }

    const newItem: LatestWorkItem = {
      id: Date.now().toString(),
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      mediaType,
      src: src.trim(),
      poster: poster.trim() || undefined,
    };

    persistLocalDraft(categories, [newItem, ...items]);
    resetForm();
  };

  const startEdit = (item: LatestWorkItem) => {
    setEditingId(item.id);
    setMediaType(item.mediaType);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description || "");
    setSrc(item.src);
    setPoster(item.poster || "");
    setFormNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const moveItem = async (id: string, direction: -1 | 1) => {
    const index = items.findIndex((i) => i.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      setItems(next);
      await Promise.all(
        next.map((item, idx) =>
          supabase
            .from("work_items")
            .update({ sort_order: idx })
            .eq("id", item.id)
        )
      );
      return;
    }

    persistLocalDraft(categories, next);
  };

  const deleteItem = async (id: string) => {
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { error } = await supabase.from("work_items").delete().eq("id", id);
      if (!error) {
        await refreshData();
      }
      if (editingId === id) resetForm();
      return;
    }

    persistLocalDraft(
      categories,
      items.filter((item) => item.id !== id)
    );
    if (editingId === id) resetForm();
  };

  const handleImportStarterToSupabase = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setImporting(true);
    setSaveMessage("");
    try {
      const starter = getPublishedLatestWork();
      // Ensure all starter categories exist
      for (let i = 0; i < starter.categories.length; i++) {
        await supabase
          .from("work_categories")
          .upsert(
            { name: starter.categories[i], sort_order: i + 1 },
            { onConflict: "name" }
          );
      }

      const rows = starter.items.map((item, idx) => ({
        title: item.title,
        category: item.category,
        description: item.description || "",
        media_type: item.mediaType,
        src: item.src,
        poster: item.poster || null,
        sort_order: idx,
      }));

      const { error } = await supabase.from("work_items").insert(rows);
      if (error) {
        setSaveMessage(`Import failed: ${error.message}`);
      } else {
        setSaveMessage(
          `Imported all ${rows.length} existing projects into your live Supabase database!`
        );
        await refreshData();
      }
    } finally {
      setImporting(false);
    }
  };

  const handleSaveJsonFile = async () => {
    const payload: LatestWorkData = { categories, items };
    const jsonString = JSON.stringify(payload, null, 2) + "\n";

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
          "Saved latest-work.json! Commit & push to GitHub to update your static site."
        );
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }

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
    const payload: LatestWorkData = { categories, items };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetToPublished = () => {
    const published = clearLatestWorkDraft();
    setCategories(published.categories);
    setItems(published.items);
    setIsDraft(false);
    setFilterCategory("All Projects");
    setCategoryMessage("");
    setSaveMessage("Reverted to published src/data/latest-work.json.");
    resetForm();
  };

  const displayedItems = useMemo(() => {
    if (filterCategory === "All Projects") return items;
    return items.filter((i) => i.category === filterCategory);
  }, [items, filterCategory]);

  return (
    <main className="min-h-screen bg-[#f8f9fa] flex flex-col">
      <Navbar />

      <div className="flex-1 pt-28 sm:pt-32 pb-20 px-4 sm:px-8 lg:px-14 max-w-6xl w-full mx-auto">
        {authLoading ? (
          <div className="max-w-md mx-auto mt-16 bg-white rounded-[28px] p-10 shadow-md border border-[#dbd0be]/60 text-center">
            <Loader2
              size={28}
              className="animate-spin text-[#c86931] mx-auto mb-3"
            />
            <p className="text-sm text-[#2f3d4d]/75">Checking admin session...</p>
          </div>
        ) : !unlocked ? (
          <div className="max-w-md mx-auto mt-10 bg-white rounded-[28px] p-8 shadow-xl border border-[#dbd0be]/60 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#2f3d4d] text-[#dbd0be] flex items-center justify-center mx-auto mb-5 shadow-md">
              <Lock size={24} />
            </div>
            <h1 className="font-serif font-bold text-2xl text-[#2f3d4d] mb-2">
              Latest Work Admin
            </h1>

            {isSupabaseConfigured ? (
              <>
                <p className="text-xs sm:text-sm text-[#2f3d4d]/70 mb-6">
                  Sign in with your Supabase admin account to upload photos &amp;
                  videos live to{" "}
                  <span className="font-semibold text-[#2f3d4d]">
                    Our Latest Work
                  </span>
                  .
                </p>
                <form onSubmit={handleSupabaseLogin} className="space-y-4">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Admin Email"
                    required
                    autoFocus
                    className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be] bg-[#f8f9fa] text-sm focus:outline-none focus:border-[#c86931]"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be] bg-[#f8f9fa] text-sm focus:outline-none focus:border-[#c86931]"
                  />
                  {authError && (
                    <p className="text-xs text-red-600 font-medium">
                      {authError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors shadow-md"
                  >
                    Sign In
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="text-xs sm:text-sm text-[#2f3d4d]/70 mb-6">
                  Enter your admin PIN to manage categories, add photos &amp;
                  videos, and update house descriptions in{" "}
                  <span className="font-semibold text-[#2f3d4d]">
                    Our Latest Work
                  </span>
                  .
                </p>
                <form onSubmit={handlePinLogin} className="space-y-4">
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter Admin PIN"
                    autoFocus
                    className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be] bg-[#f8f9fa] text-center text-sm tracking-widest focus:outline-none focus:border-[#c86931]"
                  />
                  {authError && (
                    <p className="text-xs text-red-600 font-medium">
                      {authError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors shadow-md"
                  >
                    Unlock Admin
                  </button>
                </form>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Top Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-[24px] p-6 shadow-sm border border-[#dbd0be]/50">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#c86931]">
                    Admin Panel
                  </span>
                  {isSupabaseConfigured ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      <Cloud size={11} /> Live Cloud Sync (Supabase)
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {isDraft ? "Local Preview Draft" : "Static JSON Mode"}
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
                  <span>View Live Section</span>
                  <ExternalLink size={13} />
                </Link>
                {!isSupabaseConfigured && isDraft && (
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
                  <span>{isSupabaseConfigured ? "Sign Out" : "Lock"}</span>
                </button>
              </div>
            </div>

            {/* Supabase Empty State Helper OR Static Setup Notice */}
            {isSupabaseConfigured && items.length === 0 && (
              <div className="bg-[#2f3d4d] text-white rounded-[28px] p-6 sm:p-8 shadow-lg border border-[#dbd0be]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#dbd0be] block mb-1">
                    First-Time Cloud Setup
                  </span>
                  <h3 className="font-serif font-bold text-xl mb-1">
                    Import Existing Projects to Your Live Database
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
                    Your Supabase database is connected! Click once to copy all 67
                    existing projects into Supabase so you can edit or delete any
                    of them right here.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleImportStarterToSupabase}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#c86931] hover:bg-[#b35924] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-colors shrink-0 disabled:opacity-60"
                >
                  {importing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Database size={16} />
                  )}
                  <span>
                    {importing
                      ? "Importing..."
                      : "Import Existing 67 Projects"}
                  </span>
                </button>
              </div>
            )}

            {/* Category Manager Card */}
            <div className="bg-white rounded-[28px] p-6 sm:p-8 shadow-sm border border-[#dbd0be]/50">
              <div className="flex items-center gap-2 mb-4">
                <FolderPlus size={18} className="text-[#c86931]" />
                <h2 className="font-serif font-bold text-xl text-[#2f3d4d]">
                  Categories ({categories.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-2.5 mb-5">
                {categories.map((cat) => {
                  const count = items.filter((i) => i.category === cat).length;
                  return (
                    <div
                      key={cat}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#f8f9fa] border border-[#dbd0be] text-xs font-semibold text-[#2f3d4d]"
                    >
                      <span>{cat}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#2f3d4d]/10 text-[#2f3d4d]">
                        {count}
                      </span>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          title={`Delete ${cat}`}
                          aria-label={`Delete category ${cat}`}
                          className="text-[#2f3d4d]/50 hover:text-red-600 transition-colors ml-0.5"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddCategory}
                className="flex flex-col sm:flex-row gap-3 max-w-lg"
              >
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Create a new category (e.g. Renovations)"
                  className="flex-1 px-4 py-2.5 rounded-full border border-[#dbd0be]/80 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0"
                >
                  <Plus size={14} />
                  <span>Create Category</span>
                </button>
              </form>

              {categoryMessage && (
                <p className="mt-3 text-xs text-[#6d8fa3] font-medium">
                  {categoryMessage}
                </p>
              )}
            </div>

            {/* Add / Edit House Media Card */}
            <div className="bg-white rounded-[28px] p-6 sm:p-8 shadow-md border border-[#dbd0be]/50">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif font-bold text-xl text-[#2f3d4d]">
                  {editingId
                    ? "Edit House / Project Item"
                    : "Add Photo or Video to Category"}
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
                    {uploading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>
                      {uploading
                        ? "Uploading..."
                        : "Choose Photo / Video from Device"}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      disabled={uploading}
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
                      House / Project Title *
                    </label>
                    <input
                      id="admin-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Begur Lake Modern Villa"
                      className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-category"
                      className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                    >
                      Select Category *
                    </label>
                    <select
                      id="admin-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3]"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* House Description */}
                <div>
                  <label
                    htmlFor="admin-description"
                    className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                  >
                    House / Project Description
                  </label>
                  <textarea
                    id="admin-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the house (e.g. 30x40 G+2 duplex villa in Begur with natural stone facade, Italian modular kitchen, and double-height living area)..."
                    className="w-full px-4 py-3 rounded-2xl border border-[#dbd0be]/70 bg-[#f8f9fa] text-sm text-[#2f3d4d] focus:outline-none focus:border-[#6d8fa3] resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="admin-src"
                      className="block text-xs font-bold uppercase tracking-wider text-[#2f3d4d] mb-2"
                    >
                      {mediaType === "video"
                        ? "Video URL or Path *"
                        : "Photo URL or Path *"}
                    </label>
                    <input
                      id="admin-src"
                      type="text"
                      value={src}
                      onChange={(e) => setSrc(e.target.value)}
                      placeholder={
                        mediaType === "video"
                          ? "Auto-filled on upload or paste /videos/tour.mp4"
                          : "Auto-filled on upload or paste https://..."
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
                    disabled={uploading || saving}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Plus size={16} />
                    )}
                    <span>
                      {saving
                        ? "Saving..."
                        : editingId
                        ? "Update Item"
                        : isSupabaseConfigured
                        ? "Publish Live Now"
                        : "Add to Latest Work"}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* Static JSON Export Bar (only shown when Supabase is NOT configured yet) */}
            {!isSupabaseConfigured && (
              <div className="bg-[#2f3d4d] text-white rounded-[28px] p-6 sm:p-8 shadow-lg border border-[#dbd0be]/30">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#dbd0be] block mb-1">
                      Static Fallback Mode (Add Supabase Env Vars for Live Instant Sync)
                    </span>
                    <h3 className="font-serif font-bold text-xl mb-1">
                      Save Changes to Project
                    </h3>
                    <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
                      Without Supabase keys configured, edits preview in this browser.
                      Save{" "}
                      <code className="bg-white/10 px-1.5 py-0.5 rounded text-[#dbd0be]">
                        src/data/latest-work.json
                      </code>{" "}
                      and push to GitHub, or connect Supabase for instant 1-click live updates.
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
            )}

            {isSupabaseConfigured && saveMessage && (
              <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-2xl">
                {saveMessage}
              </div>
            )}

            {/* Existing Items Grid with Category Filter */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <h2 className="font-serif font-bold text-xl text-[#2f3d4d]">
                  Current Items ({displayedItems.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {["All Projects", ...categories].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        filterCategory === cat
                          ? "bg-[#2f3d4d] text-white"
                          : "bg-white text-[#2f3d4d]/75 border border-[#dbd0be] hover:border-[#2f3d4d]/40"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedItems.map((item) => {
                  const realIndex = items.findIndex((i) => i.id === item.id);
                  return (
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
                          <h3 className="font-bold text-sm text-[#2f3d4d] leading-snug mb-1">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="text-xs text-[#2f3d4d]/70 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#dbd0be]/40">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveItem(item.id, -1)}
                              disabled={realIndex <= 0}
                              aria-label="Move up"
                              className="p-2 rounded-lg hover:bg-[#f8f9fa] text-[#2f3d4d] disabled:opacity-30"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveItem(item.id, 1)}
                              disabled={realIndex >= items.length - 1}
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
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
