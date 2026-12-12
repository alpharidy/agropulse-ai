import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AgroPulseLogo } from './AgroPulseLogo';
import { useAuth } from '../context/AuthContext';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'Diagnose', to: '/diagnose' },
    { label: 'Crops', to: '/crops' },
    { label: 'Weather', to: '/weather' },
    { label: 'Community', to: '/community' },
    { label: 'About', to: '/about' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF8] text-[#111C15]">
      <header className="sticky top-0 z-40 bg-[#FAFBF8]/95 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand mark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#111C15] whitespace-nowrap shrink-0"
          >
            <AgroPulseLogo className="w-8 h-8 shrink-0" />
            <span className="font-display">AgroPulse</span>
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] ${
                    active ? 'text-[#14532D] underline underline-offset-8 decoration-2' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/dashboard' : '/diagnose'}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {user ? 'Open Dashboard' : 'Start Free Diagnosis'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 bg-white text-[#111C15] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-1">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center px-3 py-3 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-50 hover:text-[#14532D]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center justify-center px-4 py-3 rounded-lg bg-[#14532D] text-white text-sm font-semibold"
            >
              {user ? 'Open Farmer Dashboard' : 'Open Dashboard & Tools'}
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="inline-flex items-center gap-2.5">
                <AgroPulseLogo className="w-7 h-7" />
                <span className="font-display text-lg font-bold text-[#111C15]">AgroPulse</span>
              </div>
              <p className="mt-3 text-sm text-stone-600 max-w-md leading-relaxed">
                Smarter Farming. Healthier Crops. Stronger Communities. An offline-first AI crop doctor, agricultural intelligence, and climate advisory platform built for smallholder farmers in Nigeria, West Africa, and beyond.
              </p>
              <p className="mt-3 text-xs text-stone-500">
                Contact: <a href="mailto:yusufridwanulahiadeleke@gmail.com" className="underline hover:text-[#14532D]">yusufridwanulahiadeleke@gmail.com</a>
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#111C15] tracking-wide mb-3">Platform</h3>
              <ul className="space-y-2 text-sm text-stone-600">
                <li><Link to="/diagnose" className="hover:text-[#14532D]">AI Leaf Diagnosis</Link></li>
                <li><Link to="/dashboard" className="hover:text-[#14532D]">Farmer Dashboard</Link></li>
                <li><Link to="/weather" className="hover:text-[#14532D]">Weather Advisory</Link></li>
                <li><Link to="/crops" className="hover:text-[#14532D]">Crop Library</Link></li>
                <li><Link to="/guides" className="hover:text-[#14532D]">Farming Guides</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#111C15] tracking-wide mb-3">Project &amp; Governance</h3>
              <ul className="space-y-2 text-sm text-stone-600">
                <li><Link to="/about" className="hover:text-[#14532D]">About &amp; Creator</Link></li>
                <li><Link to="/outbreaks" className="hover:text-[#14532D]">Disease Monitoring Map</Link></li>
                <li><Link to="/market-prices" className="hover:text-[#14532D]">Market Information</Link></li>
                <li><Link to="/privacy" className="hover:text-[#14532D]">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-[#14532D]">Terms of Use</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
            <p>© {new Date().getFullYear()} AgroPulse. Created by Yusuf Ridwanulahi Adeleke.</p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://yusuf-ridwanulahi-adeleke.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#14532D]"
              >
                Portfolio
              </a>
              <a
                href="https://github.com/alpharidy/Yusuf-Ridwanulahi-Adeleke"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#14532D]"
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/yusuf-ridwanulahi-adeleke-ab1465373/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#14532D]"
              >
                LinkedIn
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61580658540"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#14532D]"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
