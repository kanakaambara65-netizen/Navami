import publishedData from "@/data/latest-work.json";
import { getSupabaseClient } from "@/lib/supabaseClient";

export interface LatestWorkItem {
  id: string;
  title: string;
  category: string;
  description: string;
  mediaType: "image" | "video";
  src: string;
  poster?: string;
}

export interface LatestWorkData {
  categories: string[];
  items: LatestWorkItem[];
}

const DRAFT_STORAGE_KEY = "navami_latest_work_draft_v3";

/**
 * Returns the static categories and items committed in `src/data/latest-work.json`.
 */
export function getPublishedLatestWork(): LatestWorkData {
  const raw = publishedData as Partial<LatestWorkData>;
  return {
    categories: Array.isArray(raw.categories)
      ? raw.categories
      : ["Interiors", "Exteriors", "Construction", "Architecture"],
    items: Array.isArray(raw.items) ? (raw.items as LatestWorkItem[]) : [],
  };
}

/**
 * Loads local browser draft or static JSON fallback.
 */
export function loadLatestWork(): { data: LatestWorkData; isDraft: boolean } {
  const published = getPublishedLatestWork();
  if (typeof window === "undefined") {
    return { data: published, isDraft: false };
  }

  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { data: published, isDraft: false };
    const parsed = JSON.parse(raw) as Partial<LatestWorkData>;
    if (Array.isArray(parsed.categories) && Array.isArray(parsed.items)) {
      return {
        data: {
          categories: parsed.categories,
          items: parsed.items.map((item) => ({
            ...item,
            description: item.description || "",
          })),
        },
        isDraft: true,
      };
    }
  } catch {
    // Ignore malformed local draft and fall back to published data
  }

  return { data: published, isDraft: false };
}

export function saveLatestWorkDraft(data: LatestWorkData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
}

export function clearLatestWorkDraft(): LatestWorkData {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  }
  return getPublishedLatestWork();
}

/**
 * Fetches live categories & projects from Supabase when configured.
 * Falls back to static JSON when Supabase is not configured or has 0 items yet.
 */
export async function fetchLiveLatestWork(options?: {
  allowEmptyItems?: boolean;
}): Promise<{ data: LatestWorkData; source: "supabase" | "static" }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { data: loadLatestWork().data, source: "static" };
  }

  try {
    const [catRes, itemRes] = await Promise.all([
      supabase
        .from("work_categories")
        .select("name, sort_order")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("work_items")
        .select("id, title, category, description, media_type, src, poster, sort_order")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (catRes.error || itemRes.error) {
      return { data: loadLatestWork().data, source: "static" };
    }

    const categories =
      catRes.data && catRes.data.length > 0
        ? catRes.data.map((c) => c.name as string)
        : getPublishedLatestWork().categories;

    const items: LatestWorkItem[] = (itemRes.data || []).map((row) => ({
      id: row.id as string,
      title: row.title as string,
      category: row.category as string,
      description: (row.description as string) || "",
      mediaType: (row.media_type as "image" | "video") || "image",
      src: row.src as string,
      poster: (row.poster as string | null) || undefined,
    }));

    if (items.length === 0 && !options?.allowEmptyItems) {
      return { data: getPublishedLatestWork(), source: "static" };
    }

    return {
      data: { categories, items },
      source: "supabase",
    };
  } catch {
    return { data: loadLatestWork().data, source: "static" };
  }
}

/**
 * Uploads a photo or video file to Supabase Storage bucket `latest-work`
 * and returns its public CDN URL.
 */
export async function uploadMediaToSupabase(file: File): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const safeBase = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .slice(0, 48);
  const filePath = `${Date.now()}-${safeBase}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("latest-work")
    .upload(filePath, file, {
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage.from("latest-work").getPublicUrl(filePath);
  return data.publicUrl;
}
