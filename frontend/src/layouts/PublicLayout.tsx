import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { GraduationCap, Menu, Shield, X } from 'lucide-react';
import { IS_DEMO_MODE } from '../lib/api';
import { FloatingAiWidget } from '../components/FloatingAiWidget';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/classes', label: 'Classes' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/visit', label: 'Campus Visit' },
  { to: '/assistant', label: 'AI Assistant' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {IS_DEMO_MODE && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs text-amber-900">
          <span className="font-semibold">DEMO MODE:</span> Interactive admissions showcase with
          directory-reported school identity and synthetic sample data. No external messages are sent.
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold text-navy-900 leading-tight">
                British Nursery &amp; Primary School
              </span>
              <span className="block text-[11px] text-slate-500">
                Kottar, Nagercoil · AI Admissions Demo
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/admin/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Shield className="h-3.5 w-3.5 text-navy-900" />
              Admin Portal
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy-900"
            >
              <Shield className="h-4 w-4" />
              Admin Portal
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-white">
                British Nursery &amp; Primary School
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Directory Code: 1018 · Nursery &amp; Primary School (Directory-reported)
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Public Pages</h3>
              <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                <li><Link to="/about" className="hover:text-white">About</Link></li>
                <li><Link to="/classes" className="hover:text-white">Classes</Link></li>
                <li><Link to="/admissions" className="hover:text-white">Admissions</Link></li>
                <li><Link to="/visit" className="hover:text-white">Book a Campus Visit</Link></li>
                <li><Link to="/assistant" className="hover:text-white">AI Admission Assistant</Link></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy Notice</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Administration &amp; Verification</h3>
              <p className="mt-2 text-xs text-slate-400">
                Phone &amp; Email: To be confirmed by school administration.
              </p>
              <Link
                to="/admin/login"
                className="mt-3 inline-block text-xs font-medium text-brand-200 hover:text-white underline"
              >
                Staff &amp; Administration Dashboard
              </Link>
            </div>
          </div>

          <div className="mt-8 border-t border-navy-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <p>Independent AI admissions demonstration — pending school authorization.</p>
            <p>Timezone: Asia/Kolkata (IST)</p>
          </div>
        </div>
      </footer>

      <FloatingAiWidget />
    </div>
  );
}
