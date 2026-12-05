"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowUpRight, Play, X } from "lucide-react";
import {
  getPublishedLatestWork,
  loadLatestWork,
  type LatestWorkItem,
} from "@/lib/latestWorkStore";

export default function ProjectsSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const [items, setItems] = useState<LatestWorkItem[]>(() =>
    getPublishedLatestWork()
  );
  const [activeItem, setActiveItem] = useState<LatestWorkItem | null>(null);

  useEffect(() => {
    const { items: loaded } = loadLatestWork();
    setItems(loaded);
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem]);

  return (
    <section
      id="portfolio"
      ref={ref}
      className="bg-white py-24 px-6 md:px-10 lg:px-16"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-px bg-[#dbd0be]" />
              <span className="text-[#6d8fa3] text-[11px] font-bold tracking-[0.22em] uppercase">
                Portfolio
              </span>
            </div>
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.1 }}
              className="text-[#2f3d4d] font-serif font-bold text-3xl sm:text-4xl lg:text-[44px] tracking-tight leading-[1.1]"
            >
              Our Latest Work
            </motion.h2>
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.2 }}
            className="text-[#2f3d4d]/70 text-sm leading-relaxed max-w-sm"
          >
            Browse our gallery for ideas and tips, and see why we&apos;re
            recognised as Bangalore&apos;s best builders.
          </motion.p>
        </div>

        {/* Media Grid (Photos & Videos) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {items.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 25 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: Math.min(idx * 0.08, 0.4) }}
              onClick={() => setActiveItem(item)}
              className="relative aspect-[4/3] rounded-[24px] overflow-hidden group shadow-sm hover:shadow-2xl transition-all duration-400 cursor-pointer border border-[#dbd0be]/40 bg-[#2f3d4d]/10"
            >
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
                  {/* Video indicator pill */}
                  <div className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#2f3d4d]/85 backdrop-blur-sm border border-[#dbd0be]/50 flex items-center justify-center text-white shadow-lg group-hover:bg-[#c86931] transition-colors">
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

              {/* Hover overlay in Deep Navy `#2f3d4d` */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#2f3d4d]/92 via-[#2f3d4d]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 flex flex-col justify-end p-6">
                <span className="inline-block self-start text-[10px] font-bold text-[#2f3d4d] bg-[#dbd0be] px-3 py-1 rounded-full uppercase tracking-wider mb-2">
                  {item.category}
                </span>
                <h4 className="font-bold text-base leading-tight text-white">
                  {item.title}
                </h4>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Button */}
        <div className="text-center">
          <Link
            href="/portfolio"
            className="inline-flex items-center justify-center gap-2.5 px-7 sm:px-10 py-3.5 sm:py-4.5 rounded-full bg-[#2f3d4d] hover:bg-[#c86931] text-white font-bold text-sm sm:text-base md:text-[17px] tracking-wide shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border border-[#dbd0be]/40 w-full sm:w-auto"
          >
            <span>View All Projects</span>
            <ArrowUpRight size={17} strokeWidth={2.4} />
          </Link>
        </div>
      </div>

      {/* Lightbox Modal for full Photo & Video playback */}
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

              <div className="bg-black flex items-center justify-center max-h-[75vh]">
                {activeItem.mediaType === "video" ? (
                  <video
                    src={activeItem.src}
                    poster={activeItem.poster}
                    controls
                    autoPlay
                    playsInline
                    className="w-full max-h-[75vh] object-contain"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={activeItem.src}
                    alt={activeItem.title}
                    className="w-full max-h-[75vh] object-contain"
                  />
                )}
              </div>

              <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-[#2f3d4d] text-white">
                <div>
                  <span className="inline-block text-[10px] font-bold text-[#2f3d4d] bg-[#dbd0be] px-3 py-0.5 rounded-full uppercase tracking-wider mb-1">
                    {activeItem.category}
                  </span>
                  <h3 className="font-serif font-bold text-lg sm:text-xl">
                    {activeItem.title}
                  </h3>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
