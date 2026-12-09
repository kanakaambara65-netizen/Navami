import publishedData from "@/data/latest-work.json";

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
 * Loads the active categories and items for "Our Latest Work":
 * Uses the local browser draft if present (for instant admin preview),
 * otherwise falls back to the published JSON data.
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

/**
 * Saves an admin draft to localStorage for immediate preview on the homepage.
 */
export function saveLatestWorkDraft(data: LatestWorkData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
}

/**
 * Clears the local browser draft and reverts to `src/data/latest-work.json`.
 */
export function clearLatestWorkDraft(): LatestWorkData {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  }
  return getPublishedLatestWork();
}
