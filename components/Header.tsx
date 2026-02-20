import React from 'react';

const MailIcon = ({ className }: { className: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);


const Header = () => {
  return (
    <header className="bg-mars-blue text-white shadow-lg w-full sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between p-4 relative h-20">
        {/* Left Side: MARS Branding */}
        <div className="flex flex-col items-start leading-none">
            <span className="text-2xl font-extrabold tracking-tighter">MARS</span>
            <span className="text-lg font-semibold text-mars-orange -mt-1 tracking-tight">Snacking</span>
        </div>
        
        {/* Center: App Name */}
        <h1 className="text-3xl font-bold tracking-wide absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          ShelfSight
        </h1>

        {/* Right Side: Contact Icon with Tooltip */}
        <div className="relative group flex items-center">
          <a 
            href="mailto:shubham.jha@effem.com" 
            aria-label="Contact Developer"
            className="text-white hover:text-mars-orange transition-colors duration-300 p-2"
          >
            <MailIcon className="h-8 w-8" />
          </a>
          {/* Tooltip */}
          <div 
            className="absolute top-1/2 -translate-y-1/2 right-full mr-4 w-max bg-slate-900 text-white text-sm rounded-lg shadow-xl p-3
                       opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 ease-in-out z-10"
            role="tooltip"
          >
            <p className="font-bold">Built with passion and AI</p>
            <p className="font-normal text-slate-300">Shubham Jha</p>
            <p className="text-xs text-mars-orange">shubham.jha@effem.com</p>
            {/* Arrow */}
            <div className="absolute top-1/2 -translate-y-1/2 left-full w-0 h-0
                          border-t-8 border-t-transparent
                          border-b-8 border-b-transparent
                          border-l-8 border-l-slate-900"></div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;