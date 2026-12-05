import publishedItems from "@/data/latest-work.json";

export interface LatestWorkItem {
  id: string;
  title: string;
  category: string;
  mediaType: "image" | "video";
  src: string;
  poster?: string;
}

const DRAFT_STORAGE_KEY = "navami_latest_work_draft_v1";

/**
 * Returns the static items committed in `src/data/latest-work.json`.
 */
export function getPublishedLatestWork(): LatestWorkItem[] {
  return publishedItems as LatestWorkItem[];
}

/**
 * Loads the active list of items for "Our Latest Work":
 * Uses the local browser draft if present (for instant admin preview),
 * otherwise falls back to the published JSON data.
 */
export function loadLatestWork(): { items: LatestWorkItem[]; isDraft: boolean } {
  const published = getPublishedLatestWork();
  if (typeof window === "undefined") {
    return { items: published, isDraft: false };
  }

  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { items: published, isDraft: false };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { items: parsed as LatestWorkItem[], isDraft: true };
    }
  } catch {
    // Ignore malformed local draft and fall back to published data
  }

  return { items: published, isDraft: false };
}

/**
 * Saves an admin draft to localStorage for immediate preview on the homepage.
 */
export function saveLatestWorkDraft(items: LatestWorkItem[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(items));
}

/**
 * Clears the local browser draft and reverts to `src/data/latest-work.json`.
 */
export function clearLatestWorkDraft(): LatestWorkItem[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  }
  return getPublishedLatestWork();
}
