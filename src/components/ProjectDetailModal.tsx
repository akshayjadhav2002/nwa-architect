import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Project } from '../types';

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ project, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Derive the active images array (up to 6 images)
  const images: string[] = useMemo(() => {
    if (!project) return [];
    if (project.gallery && Array.isArray(project.gallery) && project.gallery.length > 0) {
      return project.gallery.filter(Boolean).slice(0, 6);
    }
    return project.imageUrl ? [project.imageUrl] : [];
  }, [project]);

  // Reset to the first photo whenever a new project is opened
  useEffect(() => {
    setCurrentIndex(0);
  }, [project?.id]);

  // Keyboard navigation (Left, Right, Escape)
  useEffect(() => {
    if (!project || images.length <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, images.length]);

  if (!project) return null;

  const currentImageUrl = images[currentIndex] || project.imageUrl;
  const hasMultipleImages = images.length > 1;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#f8f9fa] w-full max-w-4xl max-h-[92vh] overflow-y-auto border border-[#747878]/30 shadow-2xl relative my-auto rounded-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white bg-black/50 hover:bg-[#a33e00] transition-colors p-2 z-30 rounded-full border border-white/20 backdrop-blur-md cursor-pointer"
          aria-label="Close modal"
        >
          <span className="material-symbols-outlined text-2xl leading-none">close</span>
        </button>

        {/* Hero Gallery Slider Area */}
        <div className="w-full h-80 sm:h-96 md:h-[460px] overflow-hidden relative bg-[#121415] select-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentImageUrl + currentIndex}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="w-full h-full"
            >
              <img
                src={currentImageUrl}
                alt={`${project.title} - view ${currentIndex + 1}`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </AnimatePresence>

          {/* Gradient Overlay for Title Legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

          {/* Photo Counter Pill (Visible when multiple images exist) */}
          {hasMultipleImages && (
            <div className="absolute top-4 left-4 z-20 px-3 py-1 bg-black/60 backdrop-blur-md border border-white/20 text-white text-[11px] label-caps tracking-widest font-semibold flex items-center gap-1.5 shadow-md">
              <span className="material-symbols-outlined text-sm text-amber-400">photo_library</span>
              <span>
                {String(currentIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
              </span>
            </div>
          )}

          {/* Navigation Arrows (Manual Click Trigger) */}
          {hasMultipleImages && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 bg-black/55 hover:bg-[#a33e00] text-white border border-white/25 flex items-center justify-center backdrop-blur-md transition-all duration-200 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                aria-label="Previous Project Image"
              >
                <span className="material-symbols-outlined text-2xl sm:text-3xl leading-none">chevron_left</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 bg-black/55 hover:bg-[#a33e00] text-white border border-white/25 flex items-center justify-center backdrop-blur-md transition-all duration-200 cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                aria-label="Next Project Image"
              >
                <span className="material-symbols-outlined text-2xl sm:text-3xl leading-none">chevron_right</span>
              </button>
            </>
          )}

          {/* Bottom Title Overlay */}
          <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 text-white pointer-events-none z-10">
            <span className="label-caps text-white/80 block mb-1 sm:mb-2 text-xs sm:text-sm tracking-wider">
              {project.category} • {project.year} • {project.location}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl font-bold tracking-tight drop-shadow-md">
              {project.title}
            </h2>
          </div>
        </div>

        {/* Interactive Thumbnail Strip (When Multiple Images Exist) */}
        {hasMultipleImages && (
          <div className="bg-[#121415] border-t border-b border-white/10 px-4 sm:px-6 py-3 flex items-center gap-2.5 overflow-x-auto scrollbar-thin">
            <span className="text-[10px] label-caps text-white/50 tracking-widest uppercase mr-1 shrink-0 hidden sm:inline-block">
              Gallery ({images.length})
            </span>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {images.map((imgUrl, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`relative w-16 h-12 sm:w-20 sm:h-14 overflow-hidden transition-all duration-200 cursor-pointer rounded-xs shrink-0 ${
                      isActive
                        ? 'border-2 border-[#a33e00] scale-105 shadow-md opacity-100 ring-2 ring-[#a33e00]/40'
                        : 'border border-white/20 opacity-60 hover:opacity-100 hover:border-white/50'
                    }`}
                    aria-label={`View slide ${idx + 1}`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {isActive && (
                      <span className="absolute bottom-0 right-0 bg-[#a33e00] text-white text-[9px] px-1 font-mono font-bold leading-tight">
                        {idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] text-white/40 ml-auto hidden md:inline-block font-sans">
              Click arrows or thumbnails to slide
            </span>
          </div>
        )}

        {/* Project Meta & Description */}
        <div className="p-6 sm:p-8 md:p-12 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-[#747878]/20">
            <div>
              <span className="label-caps text-[#444748] block mb-1 text-xs">Category</span>
              <p className="font-semibold text-base text-[#000000]">{project.category}</p>
            </div>
            <div>
              <span className="label-caps text-[#444748] block mb-1 text-xs">Location</span>
              <p className="font-semibold text-base text-[#000000]">{project.location}</p>
            </div>
            <div>
              <span className="label-caps text-[#444748] block mb-1 text-xs">Status</span>
              <p className="font-semibold text-base text-[#a33e00]">{project.status}</p>
            </div>
          </div>

          <div>
            <h3 className="label-caps text-[#000000] mb-4 uppercase tracking-widest border-b border-[#747878]/10 pb-2 text-xs font-bold">
              Architectural Concept & Brief
            </h3>
            <p className="text-base sm:text-lg text-[#191c1d] leading-relaxed font-sans">
              {project.description}
            </p>
          </div>

          <div className="pt-4 flex justify-between items-center border-t border-[#747878]/10">
            <div className="text-xs text-[#747878] label-caps">
              {hasMultipleImages ? `${images.length} High-Res Architectural Views` : 'Primary Architectural View'}
            </div>
            <button
              onClick={onClose}
              className="bg-[#000000] text-white label-caps px-6 sm:px-8 py-3 hover:bg-[#a33e00] transition-colors uppercase text-xs tracking-wider font-semibold cursor-pointer"
            >
              Close Project
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
