import React, { useState } from 'react';
import { motion } from 'motion/react';
import { JobPosting } from '../types';
import { ApplyModal } from '../components/ApplyModal';
import { BlueprintCorners } from '../components/ArchitecturalGraphics';
import draftingStudioImg from '../assets/images/architect_drafting_studio_1795890343925.jpg';
import siteSupervisionImg from '../assets/images/construction_site_supervision_1795890344523.jpg';
import concretePavilionImg from '../assets/images/nwa_concrete_pavilion_1795890344673.jpg';

interface CareersViewProps {
  jobs: JobPosting[];
  onSubmitApplication: (appData: {
    candidateName: string;
    email: string;
    position: string;
    portfolioUrl: string;
    coverLetter: string;
    resumeName?: string;
    resumeUrl?: string;
    experienceSummary?: Array<{
      role: string;
      company: string;
      period: string;
      description?: string;
    }>;
  }) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export const CareersView: React.FC<CareersViewProps> = ({ jobs, onSubmitApplication }) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('All Roles');
  const [activeJobForApply, setActiveJobForApply] = useState<JobPosting | null>(null);

  const filters = ['All Roles', 'Architecture', 'Interior Design', 'Management'];

  const filteredJobs = jobs.filter((job) => {
    if (job.status !== 'Active') return false;
    if (selectedFilter === 'All Roles') return true;
    return job.department.toLowerCase().includes(selectedFilter.toLowerCase());
  });

  return (
    <main className="w-full">
      {/* Hero Section */}
      <section className="arch-blueprint-grid border-b border-[#747878]/15">
        <div className="max-w-[1440px] mx-auto px-6 md:px-20 py-16 md:py-24">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE }}
              className="md:col-span-9 space-y-5"
            >
              <span className="font-mono text-xs text-[#a33e00] font-bold uppercase tracking-widest block">
                STUDIO CAREERS · PUNE PRACTICE
              </span>
              <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold text-[#000000] tracking-tight leading-tight">
                Build the Future of Void &amp; Structure.
              </h1>
              <p className="text-lg md:text-xl text-[#444748] max-w-2xl font-sans leading-relaxed">
                Join NWA Architects in crafting timeless permanence across studio design and live construction sites.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Open Positions Section */}
      <section className="max-w-[1440px] mx-auto px-6 md:px-20 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-12 items-baseline">
          <div className="md:col-span-4">
            <span className="font-mono text-xs text-[#a33e00] uppercase tracking-widest block mb-2">
              OPPORTUNITIES
            </span>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#000000]">
              Open Positions
            </h2>
          </div>

          <div className="md:col-span-8 flex flex-wrap gap-5 items-center">
            <span className="font-mono text-xs text-[#747878] uppercase tracking-wider">Filter:</span>
            {filters.map((f) => {
              const isSelected = selectedFilter === f;
              return (
                <button
                  key={f}
                  onClick={() => setSelectedFilter(f)}
                  className={`relative label-caps pb-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'text-[#000000] font-bold'
                      : 'text-[#444748] hover:text-[#000000]'
                  }`}
                >
                  {f}
                  {isSelected && (
                    <motion.span
                      layoutId="careers-filter-underline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#a33e00]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Job Listings */}
        <div className="divide-y divide-[#747878]/15 border-t border-b border-[#747878]/15">
          {filteredJobs.length === 0 ? (
            <div className="py-12 text-center text-[#444748]">
              No open positions match the selected filter.
            </div>
          ) : (
            filteredJobs.map((job, idx) => (
              <motion.article
                key={job.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.05, ease: EASE }}
                className="group py-8 flex flex-col md:flex-row justify-between items-start md:items-center hover:bg-[#f3f4f5] transition-colors duration-300 px-4 md:px-6 -mx-4 md:-mx-6"
              >
                <div className="mb-4 md:mb-0 space-y-1.5">
                  <span className="font-mono text-xs text-[#444748] uppercase tracking-wider block">
                    {job.department} · {job.location}
                  </span>
                  <h3 className="font-serif text-2xl md:text-3xl font-bold text-[#000000] group-hover:text-[#a33e00] transition-colors">
                    {job.title}
                  </h3>
                </div>

                <button
                  onClick={() => setActiveJobForApply(job)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#000000] text-[#000000] label-caps hover:bg-[#a33e00] hover:text-white hover:border-[#a33e00] transition-all duration-300 uppercase shrink-0 cursor-pointer"
                >
                  <span>Apply Now</span>
                  <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </button>
              </motion.article>
            ))
          )}
        </div>
      </section>

      {/* Studio Environment Bento Grid */}
      <section className="max-w-[1440px] mx-auto px-6 md:px-20 py-16 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-12"
        >
          <div className="md:col-span-8">
            <span className="font-mono text-xs text-[#a33e00] uppercase tracking-widest block mb-2">
              STUDIO &amp; SITE CULTURE
            </span>
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#000000]">
              The Studio Environment
            </h2>
            <p className="text-base md:text-lg text-[#444748] mt-4 max-w-xl leading-relaxed">
              We foster a culture of intense focus and collaborative critique. Our studio is designed to remove friction from the creative process, allowing pure architectural thought to flourish.
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-12 auto-rows-[300px] gap-6">
          {/* Large Image Panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="md:col-span-8 md:row-span-2 relative bg-[#121415] overflow-hidden group border border-[#747878]/20"
          >
            <img
              src={draftingStudioImg}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = concretePavilionImg;
              }}
              alt="NWA Architects Drafting Studio Workspace"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <BlueprintCorners color="rgba(255,255,255,0.45)" size={14} />
            <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/90 block mb-1">
                  PRABHAT ROAD · PUNE STUDIO
                </span>
                <h3 className="font-serif text-2xl md:text-4xl font-bold">
                  Drafting &amp; Design Workspace
                </h3>
              </div>
              <span className="font-mono text-[10px] text-white/75 tracking-widest">
                STUDIO · ARCHIVE
              </span>
            </div>
          </motion.div>

          {/* Text Panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
            className="md:col-span-4 relative bg-[#edeeef] arch-blueprint-grid p-8 flex flex-col justify-center border border-[#747878]/20 group"
          >
            <BlueprintCorners
              color="rgba(163,62,0,0.35)"
              size={10}
              className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
            <span className="material-symbols-outlined text-[#a33e00] text-4xl mb-4">
              architecture
            </span>
            <h4 className="font-serif text-2xl font-bold text-[#000000] mb-2">
              Architectural Excellence
            </h4>
            <p className="text-sm text-[#444748] leading-relaxed">
              Our studio integrates advanced structural engineering with timeless design principles and rigorous periodic site supervision to create spaces that endure.
            </p>
          </motion.div>

          {/* Small Image Panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.14, ease: EASE }}
            className="md:col-span-4 relative bg-[#121415] overflow-hidden group border border-[#747878]/20"
          >
            <img
              src={siteSupervisionImg}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = concretePavilionImg;
              }}
              alt="Construction Site Supervision"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <BlueprintCorners color="rgba(255,255,255,0.45)" size={10} />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <span className="font-mono text-[10px] uppercase tracking-widest text-amber-300/90 block">
                FIELD PRACTICE
              </span>
              <p className="font-serif text-lg font-bold">On-Site Structural Reviews</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Apply Modal */}
      <ApplyModal
        job={activeJobForApply}
        onClose={() => setActiveJobForApply(null)}
        onSubmitApplication={onSubmitApplication}
      />
    </main>
  );
};
