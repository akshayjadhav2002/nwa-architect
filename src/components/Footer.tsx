import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#000000] text-white w-full py-16 px-6 md:px-20 mt-auto">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
        <div className="md:col-span-6 flex flex-col justify-between">
          <div className="flex items-center gap-4 mb-4">
            <img
              src="/assets/nwaaritects_logo.jpg"
              alt="NWA Architects Logo"
              className="h-10 w-auto object-contain bg-white p-1 border border-white/20"
              referrerPolicy="no-referrer"
            />
            <div className="font-serif text-3xl md:text-4xl font-bold text-white">
              NWA Architects
            </div>
          </div>
          <a
            href="https://maps.google.com/?q=18.515333,73.830528"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-start gap-2 text-sm text-white/70 hover:text-white transition-colors mb-5 max-w-md leading-relaxed"
            title="Open NWA Architects on Google Maps"
          >
            <span className="material-symbols-outlined text-base text-[#a33e00] pt-0.5 shrink-0">
              location_on
            </span>
            <span>
              Nilesh Waman &amp; Associates, Flat no. 3, 76-Shrushti Prabhat,
              Kashinath Shastri Abhyankar path, lane no.-15,
              near symbiosis School, Prabhat road, pune-411004
              <span className="material-symbols-outlined text-xs align-middle ml-1 opacity-70 group-hover:opacity-100 transition-opacity">
                open_in_new
              </span>
            </span>
          </a>
          <p className="text-sm text-white/70">
            © 2024 NWA Architectural Studio. All Rights Reserved.
          </p>
        </div>

        <div className="md:col-span-6 flex flex-col md:items-end justify-between gap-6">
          <nav className="flex flex-wrap gap-6">
            <a href="https://www.instagram.com/nwa.2002?evlk=OHlxbHZ6eTBhNXht" className="label-caps text-white/70 hover:text-white transition-opacity uppercase">
              Instagram
            </a>
            <a href="#" className="label-caps text-white/70 hover:text-white transition-opacity uppercase">
              LinkedIn
            </a>
            <a href="#" className="label-caps text-white/70 hover:text-white transition-opacity uppercase">
              Press
            </a>
            <a href="#" className="label-caps text-white/70 hover:text-white transition-opacity uppercase">
              Privacy
            </a>
          </nav>

          <p className="text-xs text-white/60 label-caps tracking-wider">
            Designed and Developed by <span className="text-white font-semibold">Akshay Jadhav</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
