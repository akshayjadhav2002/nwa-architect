import React from 'react';
import { motion } from 'motion/react';
import { AnimatedMetricValue, BlueprintCorners } from '../components/ArchitecturalGraphics';
import siteSupervisionImg from '../assets/images/construction_site_supervision_1795890344523.jpg';
import concretePavilionImg from '../assets/images/nwa_concrete_pavilion_1795890344673.jpg';

interface AboutViewProps {
  onNavigate: (tab: 'portfolio' | 'about' | 'careers' | 'contact' | 'admin') => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const SECTORS = [
  {
    icon: 'account_balance',
    title: 'Institutional',
    desc: 'Educational, civic, and public sector infrastructure built for longevity.',
    code: 'SEC-01',
  },
  {
    icon: 'factory',
    title: 'Industrial',
    desc: 'Cutting-edge manufacturing, logistics, and technology complexes.',
    code: 'SEC-02',
  },
  {
    icon: 'local_hospital',
    title: 'Hospitals & Healthcare',
    desc: 'Functional, healing, and inspiring healthcare facility environments.',
    code: 'SEC-03',
  },
  {
    icon: 'beach_access',
    title: 'Resorts & Hospitality',
    desc: 'Luxurious retreat spaces integrated seamlessly into natural landscapes.',
    code: 'SEC-04',
  },
  {
    icon: 'storefront',
    title: 'Commercial',
    desc: 'Modern office towers, retail hubs, and multi-use urban developments.',
    code: 'SEC-05',
  },
  {
    icon: 'home_pin',
    title: 'Residential',
    desc: 'Bespoke private estates, luxury villas, and multi-family residences.',
    code: 'SEC-06',
  },
];

const SERVICES = [
  {
    icon: 'architecture',
    code: '01',
    title: 'Building Design',
    desc: 'Introducing NWA Architects, where visionary building design comes to life. Our experienced team is dedicated to transforming your vision into reality, creating inspiring spaces.',
  },
  {
    icon: 'engineering',
    code: '02',
    title: 'Periodic Site Supervisions',
    desc: 'Welcome to NWA Architects, your trusted partner for comprehensive site supervision services. With our experienced team of architects, we are committed to ensuring that your construction project is executed to the highest standards.',
  },
  {
    icon: 'verified_user',
    code: '03',
    title: 'Statutory Compliances',
    desc: 'Welcome to NWA Architects, where we prioritize statutory compliance for your building projects. Our experienced team ensures that your designs adhere to all necessary regulations.',
  },
  {
    icon: 'request_quote',
    code: '04',
    title: 'Estimate, Bill Checking & Tendering',
    desc: 'Welcome to NWA Architects, your trusted partner for professional bill checking services. We understand the importance of accurate and fair financial transactions in your construction project.',
  },
];

export const AboutView: React.FC<AboutViewProps> = ({ onNavigate }) => {
  return (
    <main className="w-full max-w-[1440px] mx-auto px-6 md:px-20 py-12 md:py-20 flex flex-col gap-16 md:gap-24">
      {/* Hero / Intro Header */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start border-b border-[#747878]/15 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE }}
          className="md:col-span-5"
        >
          <div className="mb-5 inline-block bg-white p-2 border border-[#747878]/20 shadow-sm">
            <img
              src="/assets/nwaaritects_logo.jpg"
              alt="NWA Architects Logo"
              className="h-12 md:h-14 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="font-mono text-xs text-[#a33e00] font-bold uppercase tracking-widest block mb-3">
            ESTABLISHED · 2002
          </span>
          <h1 className="font-serif text-4xl md:text-6xl font-bold text-[#000000] leading-tight mb-4">
            About NWA Architects
          </h1>
          <p className="text-base text-[#444748] font-sans leading-relaxed">
            Leading Architectural Firm for Institutional, Industrial, Commercial &amp; Residential Developments
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="md:col-span-7 space-y-6"
        >
          <p className="text-lg md:text-xl text-[#191c1d] leading-relaxed font-serif font-medium border-t border-b border-[#747878]/20 py-5">
            Founded in 2002, NWA Architects has emerged as a leading architectural firm that plays a major role in a wide range of projects. With a strong focus on institutional, industrial, hospitals, resorts, commercial, and residential developments, we have built a reputation for delivering exceptional designs and outstanding results.
          </p>
          <p className="text-base text-[#444748] leading-relaxed">
            At NWA Architects, we bring together a team of skilled professionals with diverse expertise, allowing us to tackle projects of varying complexities and scales. Whether it&apos;s designing cutting-edge industrial facilities, creating functional and inspiring hospital spaces, or crafting luxurious resorts, our architects possess the knowledge and creativity to meet the unique requirements of each project.
          </p>
        </motion.div>
      </section>

      {/* Key Sectors & Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-6 py-4 border-b border-[#747878]/15 pb-16">
        {[
          { icon: 'history_edu', target: 2002, suffix: '', label: 'Established Firm' },
          { icon: 'domain', target: 6, suffix: '+', label: 'Core Specializations' },
          { icon: 'apartment', target: 100, suffix: '+', label: 'Completed Developments' },
          { icon: 'verified', target: 100, suffix: '%', label: 'Commitment to Quality' },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE }}
            className="group relative p-6 bg-white border border-[#747878]/20 hover:border-[#a33e00]/50 transition-colors"
          >
            <BlueprintCorners
              color="rgba(163,62,0,0.35)"
              size={8}
              className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
            <span className="material-symbols-outlined text-3xl text-[#a33e00] mb-3 block">
              {stat.icon}
            </span>
            <h3 className="font-serif text-3xl md:text-4xl font-bold text-[#000000]">
              <AnimatedMetricValue target={stat.target} suffix={stat.suffix} />
            </h3>
            <p className="font-mono text-[11px] text-[#444748] uppercase tracking-wider mt-1.5">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </section>

      {/* Detailed Firm Overview & Philosophy */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center border-b border-[#747878]/15 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="md:col-span-5 order-2 md:order-1"
        >
          <div className="group relative aspect-[4/3] bg-[#f3f4f5] overflow-hidden border border-[#747878]/20 shadow-sm">
            <img
              src={siteSupervisionImg}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = concretePavilionImg;
              }}
              alt="NWA Architects Site Supervision and Design Execution"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
            <BlueprintCorners color="rgba(255,255,255,0.45)" size={12} />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-white/85 uppercase tracking-wider">
              <span>ON-SITE EXECUTION</span>
              <span>DESIGN &amp; SUPERVISION</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="md:col-span-7 order-1 md:order-2 space-y-6"
        >
          <span className="font-mono text-xs text-[#a33e00] font-bold uppercase tracking-widest block">
            PHILOSOPHY · PRECISION
          </span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#000000]">
            Our Architectural Approach
          </h2>

          <p className="text-base text-[#191c1d] leading-relaxed">
            We believe in a collaborative approach, working closely with clients to understand their vision, objectives, and constraints. Our architects blend their technical proficiency, innovative thinking, and extensive experience to design spaces that not only meet the functional needs but also inspire and leave a lasting impression.
          </p>

          <p className="text-base text-[#444748] leading-relaxed">
            With an unwavering commitment to excellence, NWA Architects takes pride in delivering projects that exceed expectations. From concept to completion, we pay meticulous attention to every detail, ensuring that the final outcome reflects our clients&apos; aspirations while adhering to the highest standards of quality, sustainability, and functionality.
          </p>

          <p className="text-base text-[#444748] leading-relaxed">
            Over the years, NWA Architects has successfully completed numerous projects, earning the trust and satisfaction of our clients. We continue to push the boundaries of design, embracing innovation and embracing the latest industry trends to deliver spaces that stand the test of time.
          </p>
        </motion.div>
      </section>

      {/* Specialization Matrix */}
      <section className="arch-blueprint-grid border-b border-[#747878]/15 pb-16 pt-4 px-2 sm:px-6 -mx-2 sm:-mx-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-10 text-center max-w-2xl mx-auto"
        >
          <span className="font-mono text-xs text-[#a33e00] font-bold uppercase tracking-widest block mb-2">
            Diverse Capabilities
          </span>
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#000000]">
            Sectors We Transform
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SECTORS.map((sector, idx) => (
            <motion.div
              key={sector.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: (idx % 3) * 0.07, ease: EASE }}
              className="group relative p-6 bg-white border border-[#747878]/20 hover:border-[#a33e00]/60 transition-colors space-y-2.5"
            >
              <BlueprintCorners
                color="rgba(163,62,0,0.35)"
                size={8}
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              />
              <div className="flex items-center justify-between">
                <span className="material-symbols-outlined text-2xl text-[#a33e00]">
                  {sector.icon}
                </span>
                <span className="font-mono text-[10px] text-[#747878] tracking-widest">
                  {sector.code}
                </span>
              </div>
              <h3 className="font-serif text-xl font-bold text-[#000000] group-hover:text-[#a33e00] transition-colors">
                {sector.title}
              </h3>
              <p className="text-sm text-[#444748] leading-relaxed">{sector.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Our Services Section */}
      <section className="border-b border-[#747878]/15 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mb-12 text-center max-w-2xl mx-auto"
        >
          <span className="font-mono text-xs text-[#a33e00] font-bold uppercase tracking-widest block mb-2">
            Professional Practice
          </span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#000000]">
            Our Services
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {SERVICES.map((srv, idx) => (
            <motion.div
              key={srv.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: (idx % 2) * 0.08, ease: EASE }}
              className="relative p-8 bg-white border border-[#747878]/20 space-y-4 hover:border-[#a33e00] transition-colors group"
            >
              <BlueprintCorners
                color="rgba(163,62,0,0.4)"
                size={10}
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              />
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 bg-[#f3f4f5] border border-[#747878]/20 flex items-center justify-center group-hover:bg-[#a33e00] group-hover:text-white group-hover:border-[#a33e00] transition-colors">
                  <span className="material-symbols-outlined text-2xl text-[#a33e00] group-hover:text-white transition-colors">
                    {srv.icon}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#747878] tracking-widest">
                  PRACTICE {srv.code}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#000000]">
                {srv.title}
              </h3>
              <p className="text-base text-[#444748] leading-relaxed">
                {srv.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Call to Action Banner */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: EASE }}
        className="relative bg-[#121415] arch-blueprint-grid-dark text-white p-8 md:p-14 text-center space-y-6 overflow-hidden"
      >
        <BlueprintCorners color="rgba(255,255,255,0.28)" size={14} />
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400/90 block">
          COLLABORATION · SITE &amp; STUDIO
        </span>
        <h2 className="font-serif text-2xl md:text-4xl font-bold max-w-3xl mx-auto leading-relaxed">
          Choose NWA Architects for your next project.
        </h2>
        <p className="text-sm md:text-base text-white/80 max-w-2xl mx-auto font-sans leading-relaxed">
          Experience the difference of working with a dedicated team that is passionate about bringing your vision to life.
        </p>
        <div className="pt-2">
          <button
            onClick={() => onNavigate('contact')}
            className="bg-white text-[#000000] hover:bg-[#a33e00] hover:text-white label-caps px-8 py-4 transition-colors font-bold uppercase tracking-widest text-xs inline-flex items-center gap-2.5 group cursor-pointer"
          >
            <span>Get In Touch</span>
            <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </button>
        </div>
      </motion.section>
    </main>
  );
};
