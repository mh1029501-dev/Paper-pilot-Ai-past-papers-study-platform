'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap,
  Menu,
  X,
  Search,
  Bell,
  ChevronDown,
  User,
  LogOut,
} from 'lucide-react';
import Sidebar from './Sidebar';

const publicRoutes = ['/', '/login', '/register'];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isPublic = publicRoutes.includes(pathname);

  if (isPublic) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-slate-900">
                PaperPilot <span className="text-indigo-600">AI</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-indigo-600 transition-colors">
                Home
              </Link>
              <Link href="/#features" className="hover:text-indigo-600 transition-colors">
                5 Core Features
              </Link>
              <Link href="/#classes" className="hover:text-indigo-600 transition-colors">
                Classes 9th–12th
              </Link>
              <Link href="/#how-it-works" className="hover:text-indigo-600 transition-colors">
                How It Works
              </Link>
              <Link href="/#faq" className="hover:text-indigo-600 transition-colors">
                FAQ
              </Link>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm font-semibold text-slate-700 hover:text-indigo-600 px-3 py-2"
              >
                Login
              </Link>
              <Link
                href="/dashboard"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                Open Student Portal
              </Link>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Home</Link>
              <Link href="/#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">5 Core Features</Link>
              <Link href="/#classes" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Classes 9th–12th</Link>
              <div className="pt-3 flex gap-2">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Login</Link>
                <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Portal</Link>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                <GraduationCap className="w-5 h-5 text-indigo-400" />
                PaperPilot AI
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                AI Past Paper Study Platform for Class 9th, 10th, 11th &amp; 12th Board Exam Preparation.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-2">7th Semester Modules</h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><Link href="/lectures" className="hover:text-white">Recorded Lectures</Link></li>
                <li><Link href="/assistant" className="hover:text-white">AI Study Assistant</Link></li>
                <li><Link href="/quiz" className="hover:text-white">AI Quiz Generator</Link></li>
                <li><Link href="/past-papers" className="hover:text-white">Past Paper Analysis</Link></li>
                <li><Link href="/weakness" className="hover:text-white">Weakness Detection</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-2">Quick Access</h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><Link href="/dashboard" className="hover:text-white">Student Dashboard</Link></li>
                <li><Link href="/login" className="hover:text-white">Student Login</Link></li>
                <li><Link href="/register" className="hover:text-white">Create Account</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
            PaperPilot AI • 7th Semester FYP-1 Web Portal
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden fixed inset-0 z-30 bg-slate-900/40"
        />
      )}
      <Sidebar mobileOpen={mobileMenuOpen} setMobileOpen={setMobileMenuOpen} />

      <div className="lg:pl-64 min-h-screen flex flex-col">
        {/* Student Topbar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search lectures, past papers, topics..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative">
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="w-2 h-2 bg-rose-500 rounded-full absolute top-2 right-2" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-lg p-4 space-y-2.5 z-50">
                  <p className="text-xs font-bold text-slate-900">Notifications</p>
                  <div className="text-xs p-2.5 rounded-xl bg-indigo-50 text-indigo-900">
                    FBISE 2024 Physics Past Paper added!
                  </div>
                  <div className="text-xs p-2.5 rounded-xl bg-amber-50 text-amber-900">
                    Weakness Alert: Revise Physics Ch 3 Dynamics.
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  AR
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-900 leading-none">
                    Ahmed Raza
                  </p>
                  <p className="text-[10px] text-slate-500">Class 9th • FBISE</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                  <Link
                    href="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-4 h-4" /> Student Dashboard
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}