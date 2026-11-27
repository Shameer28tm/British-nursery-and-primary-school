import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BookOpen, MapPin, Menu, Shield, X } from 'lucide-react';
import { IS_DEMO_MODE } from '../lib/api';
import { FloatingAiWidget } from '../components/FloatingAiWidget';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/classes', label: 'Classes' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/visit', label: 'Campus Visit' },
  { to: '/assistant', label: 'Parent Helper' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-cream-50 text-slate-900">
      {IS_DEMO_MODE && (
        <div className="bg-amber-50 border-b border-amber-200/80 px-4 py-1.5 text-center text-xs text-amber-950">
          <span className="font-semibold">Demo Showcase:</span> Directory-reported school profile
          with synthetic enquiry data. Unverified policies await school confirmation.
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-cream-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-cream-50">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block truncate font-serif text-base font-semibold text-navy-900 leading-tight">
                British Nursery &amp; Primary School
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                Edalakudy, Kottar · Nagercoil 629002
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
                      ? 'bg-cream-100 text-navy-900 underline decoration-amber-600 decoration-2 underline-offset-8'
                      : 'text-slate-600 hover:bg-cream-50 hover:text-navy-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/admin/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-cream-50"
            >
              <Shield className="h-3.5 w-3.5 text-navy-900" />
              Staff Login
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-md p-2 text-slate-700 hover:bg-cream-100"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-cream-200 bg-white px-4 py-3 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-cream-100 text-navy-900' : 'text-slate-700 hover:bg-cream-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-navy-900"
            >
              <Shield className="h-4 w-4" />
              Staff Login
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-2">
              <h3 className="font-serif text-base font-semibold text-white">
                British Nursery &amp; Primary School
              </h3>
              <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-400">
                <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-400" />
                <span>
                  53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Kanniyakumari District,
                  Tamil Nadu - 629002
                </span>
              </p>
              <p className="text-xs text-slate-400">
                UDISE Code: 33300202904 · Directory Code: 1018 (Directory-reported)
              </p>
            </div>
            <div className="md:col-span-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Explore School
              </h3>
              <ul className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <li><Link to="/about" className="hover:text-white">About School</Link></li>
                <li><Link to="/classes" className="hover:text-white">Classes (LKG–Class 5)</Link></li>
                <li><Link to="/admissions" className="hover:text-white">Admissions Enquiry</Link></li>
                <li><Link to="/facilities" className="hover:text-white">Campus &amp; Facilities</Link></li>
                <li><Link to="/visit" className="hover:text-white">Book a Campus Visit</Link></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy Notice</Link></li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                School Office
              </h3>
              <p className="text-xs text-slate-400">
                Phone &amp; Email: To be confirmed by school administration.
              </p>
              <Link
                to="/admin/login"
                className="inline-block pt-1 text-xs font-medium text-amber-300 hover:text-white underline underline-offset-4"
              >
                Staff &amp; Admissions Dashboard
              </Link>
            </div>
          </div>

          <div className="mt-10 border-t border-navy-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <p>Independent AI admissions demonstration — pending school authorization.</p>
            <p>Timezone: Asia/Kolkata (IST)</p>
          </div>
        </div>
      </footer>

      <FloatingAiWidget />
    </div>
  );
}
