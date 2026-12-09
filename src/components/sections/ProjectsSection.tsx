"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowUpRight, Play, X } from "lucide-react";
import {
  fetchLiveLatestWork,
  getPublishedLatestWork,
  type LatestWorkData,
  type LatestWorkItem,
} from "@/lib/latestWorkStore";

export default function ProjectsSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const [workData, setWorkData] = useState<LatestWorkData>(() =>
    getPublishedLatestWork()
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("All Projects");
  const [showAll, setShowAll] = useState(false);
  const [activeItem, setActiveItem] = useState<LatestWorkItem | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveLatestWork().then(({ data }) => {
      if (active) setWorkData(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem]);

  const filterTabs = useMemo(
    () => ["All Projects", ...workData.categories],
    [workData.categories]
  );

  const filteredItems = useMemo(() => {
    if (selectedCategory === "All Projects") return workData.items;
    return workData.items.filter((item) => item.category === selectedCategory);
  }, [workData.items, selectedCategory]);

  const visibleItems = useMemo(() => {
    if (showAll) return filteredItems;
    return filteredItems.slice(0, 9);
  }, [filteredItems, showAll]);

  return (
    <section
      id="portfolio"
      ref={ref}
      className="bg-white py-24 px-6 md:px-10 lg:px-16"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-px bg-[#dbd0be]" />
              <span className="text-[#6d8fa3] text-[10px] sm:text-[11px] font-bold tracking-[0.22em] uppercase">
                Portfolio
              </span>
            </div>
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.1 }}
              className="text-[#2f3d4d] font-serif font-bold text-[36px] lg:text-[42px] tracking-tight leading-[1.1]"
            >
              Our Latest Work
            </motion.h2>
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.2 }}
            className="text-[#2f3d4d]/70 text-[13px] sm:text-[14px] leading-relaxed max-w-sm"
          >
            Browse our gallery for ideas and tips, and see why we&apos;re
            recognised as Bangalore&apos;s best builders.
          </motion.p>
        </div>

        {/* Category Filter Pills (All Projects + Interiors, Exteriors, Construction, Architecture + Custom) */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-10">
          {filterTabs.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowAll(false);
                }}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#2f3d4d] text-white shadow-md border border-[#2f3d4d]"
                    : "bg-[#f8f9fa] text-[#2f3d4d]/80 hover:text-[#2f3d4d] border border-[#dbd0be]/80 hover:border-[#2f3d4d]/40"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Media Grid (Photos & Videos with House Descriptions) */}
        {filteredItems.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#dbd0be] bg-[#f8f9fa] py-16 px-6 text-center mb-12">
            <p className="text-sm text-[#2f3d4d]/70">
              No projects added in <span className="font-bold">{selectedCategory}</span> yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {visibleItems.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.35) }}
                onClick={() => setActiveItem(item)}
                className="rounded-[24px] overflow-hidden group shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-[#dbd0be]/40 bg-white flex flex-col hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#2f3d4d]/10">
                  {item.mediaType === "video" ? (
                    <>
                      <video
                        src={item.src}
                        poster={item.poster}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        onMouseEnter={(e) => {
                          e.currentTarget.play().catch(() => {});
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.pause();
                        }}
                      />
                      <div className="absolute top-3.5 right-3.5 z-10 w-10 h-10 rounded-full bg-[#2f3d4d]/85 backdrop-blur-sm border border-[#dbd0be]/50 flex items-center justify-center text-white shadow-lg group-hover:bg-[#c86931] transition-colors">
                        <Play size={16} fill="currentColor" className="ml-0.5" />
                      </div>
                    </>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.src}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      loading="lazy"
                    />
                  )}
                </div>

                {/* Card Details: Category, House Title & Description */}
                <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                  <div>
                    <span className="inline-block text-[10px] sm:text-[11px] font-bold text-[#c86931] bg-[#dbd0be]/30 px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-2">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-[16px] sm:text-[17px] text-[#2f3d4d] leading-snug mb-1.5 group-hover:text-[#c86931] transition-colors">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-[13px] sm:text-[14px] text-[#2f3d4d]/75 leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {filteredItems.length > 9 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 px-7 sm:px-9 py-3.5 sm:py-4 rounded-full bg-white hover:bg-[#dbd0be]/30 text-[#2f3d4d] font-bold text-[15px] sm:text-[16px] tracking-wide shadow-sm transition-all duration-300 border border-[#dbd0be] w-full sm:w-auto cursor-pointer"
            >
              <span>
                {showAll
                  ? "Show Less"
                  : `Show All ${filteredItems.length} Projects`}
              </span>
            </button>
          )}
          <Link
            href="/portfolio"
            className="inline-flex items-center justify-center gap-2.5 px-7 sm:px-10 py-3.5 sm:py-4.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-[15px] sm:text-[16px] tracking-wide shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border border-[#dbd0be]/40 w-full sm:w-auto"
          >
            <span>View All Projects</span>
            <ArrowUpRight size={17} strokeWidth={2.4} />
          </Link>
        </div>
      </div>

      {/* Lightbox Modal for full Photo, Video & House Description */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveItem(null)}
            className="fixed inset-0 z-50 bg-[#1a242f]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#2f3d4d] rounded-[28px] overflow-hidden shadow-2xl border border-[#dbd0be]/30"
            >
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close preview"
                className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-[#c86931] text-white flex items-center justify-center transition-colors"
              >
                <X size={20} />
              </button>

              <div className="bg-black flex items-center justify-center max-h-[68vh]">
                {activeItem.mediaType === "video" ? (
                  <video
                    src={activeItem.src}
                    poster={activeItem.poster}
                    controls
                    autoPlay
                    playsInline
                    className="w-full max-h-[68vh] object-contain"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={activeItem.src}
                    alt={activeItem.title}
                    className="w-full max-h-[68vh] object-contain"
                  />
                )}
              </div>

              <div className="px-6 py-5 bg-[#2f3d4d] text-white">
                <span className="inline-block text-[10px] font-bold text-[#2f3d4d] bg-[#dbd0be] px-3 py-0.5 rounded-full uppercase tracking-wider mb-1.5">
                  {activeItem.category}
                </span>
                <h3 className="font-serif font-bold text-lg sm:text-xl mb-1.5">
                  {activeItem.title}
                </h3>
                {activeItem.description && (
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    {activeItem.description}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
