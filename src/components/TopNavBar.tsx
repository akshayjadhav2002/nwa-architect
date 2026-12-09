import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface TopNavBarProps {
  activeTab: 'portfolio' | 'about' | 'studio' | 'careers' | 'contact' | 'admin';
  onNavigate: (tab: 'portfolio' | 'about' | 'careers' | 'contact' | 'admin') => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ activeTab, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    key: 'portfolio' | 'about' | 'careers' | 'contact';
    label: string;
    isActive: boolean;
  }> = [
    { key: 'portfolio', label: 'Portfolio', isActive: activeTab === 'portfolio' },
    { key: 'about', label: 'About Us', isActive: activeTab === 'about' || activeTab === 'studio' },
    { key: 'careers', label: 'Careers', isActive: activeTab === 'careers' },
    { key: 'contact', label: 'Contact', isActive: activeTab === 'contact' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#f8f9fa]/95 backdrop-blur-md border-b border-[#747878]/15 transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto px-6 md:px-20 py-4 flex justify-between items-center gap-8 w-full">
        {/* Logo / Brand Name */}
        <button
          onClick={() => onNavigate('portfolio')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a33e00] flex items-center gap-3 group shrink-0 cursor-pointer"
        >
          <img
            src="/assets/nwaaritects_logo.jpg"
            alt="NWA Architects Logo"
            className="h-9 w-auto object-contain bg-white border border-[#747878]/20 p-0.5 shadow-xs transition-transform duration-300 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
          <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#000000] group-hover:text-[#a33e00] transition-colors whitespace-nowrap shrink-0">
            NWA Architects
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-8 items-center">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`relative label-caps transition-colors duration-200 pb-1.5 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a33e00] ${
                item.isActive
                  ? 'text-[#a33e00] font-semibold'
                  : 'text-[#444748] hover:text-[#000000]'
              }`}
            >
              <span>{item.label}</span>
              {item.isActive && (
                <motion.span
                  layoutId="nav-active-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#a33e00]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden text-[#000000] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a33e00] p-1 cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          <span className="material-symbols-outlined text-2xl">
            {mobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden bg-[#f8f9fa] border-b border-[#747878]/20 px-6 py-5 flex flex-col gap-3"
          >
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  onNavigate(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`text-left label-caps py-2.5 flex items-center justify-between border-b border-[#747878]/10 last:border-b-0 ${
                  item.isActive ? 'text-[#a33e00] font-semibold' : 'text-[#191c1d]'
                }`}
              >
                <span>{item.label}</span>
                {item.isActive && (
                  <span className="material-symbols-outlined text-sm text-[#a33e00]">arrow_forward</span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
