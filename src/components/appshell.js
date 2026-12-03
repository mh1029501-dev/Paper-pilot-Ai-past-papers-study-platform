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
  Settings,
  LogOut,
  LayoutDashboard,
  Users,
  Layers,
  Globe,
  BookOpen,
  FileText,
  BookMarked,
  Sparkles,
  Syllabus,
  Video,
  Award,
  Activity,
  Shield,
} from 'lucide-react';
import Sidebar from './Sidebar';

const publicRoutes = ['/', '/about', '/features', '/pricing', '/login', '/register'];

const adminNav = [
  { name: 'Overview', href: '/admin?tab=overview', tab: 'overview', icon: LayoutDashboard },
  { name: 'Students', href: '/admin?tab=students', tab: 'students', icon: Users },
  { name: 'Classes', href: '/admin?tab=classes', tab: 'classes', icon: Layers },
  { name: 'Education Boards', href: '/admin?tab=boards', tab: 'boards', icon: Globe },
  { name: 'Subjects', href: '/admin?tab=subjects', tab: 'subjects', icon: BookOpen },
  { name: 'Textbooks', href: '/admin?tab=textbooks', tab: 'textbooks', icon: BookMarked },
  { name: 'Chapters & Topics', href: '/admin?tab=chapters', tab: 'chapters', icon: FileText },
  { name: 'Syllabus Management', href: '/admin?tab=syllabus', tab: 'syllabus', icon: BookOpen },
  { name: 'Recorded Lectures', href: '/admin?tab=lectures', tab: 'lectures', icon: Video },
  { name: 'Past Papers', href: '/admin?tab=past-papers', tab: 'past-papers', icon: FileText },
  { name: 'Question Bank', href: '/admin?tab=questions', tab: 'questions', icon: Sparkles },
  { name: 'Test Sessions', href: '/admin?tab=tests', tab: 'tests', icon: Award },
  { name: 'Study Materials', href: '/admin?tab=materials', tab: 'materials', icon: BookMarked },
  { name: 'AI Usage & Reports', href: '/admin?tab=reports', tab: 'reports', icon: Activity },
  { name: 'Settings', href: '/admin?tab=settings', tab: 'settings', icon: Settings },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isPublic = publicRoutes.includes(pathname);
  const isAdmin = pathname.startsWith('/admin');

  // 1. PUBLIC WEBSITE LAYOUT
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
              <Link href="/features" className="hover:text-indigo-600 transition-colors">
                Features
              </Link>
              <Link href="/#how-it-works" className="hover:text-indigo-600 transition-colors">
                How It Works
              </Link>
              <Link href="/classes" className="hover:text-indigo-600 transition-colors">
                Subjects
              </Link>
              <Link href="/pricing" className="hover:text-indigo-600 transition-colors">
                Pricing
              </Link>
              <Link href="/about" className="hover:text-indigo-600 transition-colors">
                About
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
                href="/register"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                Get Started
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
              <Link href="/features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Features</Link>
              <Link href="/classes" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Subjects & Classes</Link>
              <Link href="/pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Pricing</Link>
              <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">About</Link>
              <div className="pt-3 flex gap-2">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Login</Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Get Started</Link>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 text-white font-bold text-lg mb-3">
                <GraduationCap className="w-6 h-6 text-indigo-400" />
                PaperPilot AI
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                AI-powered study companion built for Class 9th, 10th, 11th, and 12th board exam preparation.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Platform</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><Link href="/features" className="hover:text-white">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
                <li><Link href="/about" className="hover:text-white">About Us</Link></li>
                <li><Link href="/dashboard" className="hover:text-white">Student Dashboard</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Academic</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><Link href="/classes" className="hover:text-white">Class 9th & 10th</Link></li>
                <li><Link href="/classes" className="hover:text-white">Class 11th & 12th</Link></li>
                <li><Link href="/past-papers" className="hover:text-white">Past Papers</Link></li>
                <li><Link href="/mock-tests" className="hover:text-white">Mock Tests</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Portals</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><Link href="/login" className="hover:text-white">Student Login</Link></li>
                <li><Link href="/register" className="hover:text-white">Student Register</Link></li>
                <li><Link href="/admin" className="hover:text-white">Admin Dashboard</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
            PaperPilot AI • Educational Platform Frontend Prototype
          </div>
        </footer>
      </div>
    );
  }

  // 2. ADMIN PANEL LAYOUT
  if (isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30 bg-slate-900/40"
          />
        )}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 text-slate-300 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2.5 text-white">
              <Shield className="w-6 h-6 text-indigo-400" />
              <div>
                <span className="font-bold text-base block leading-tight">PaperPilot</span>
                <span className="text-[11px] text-indigo-400">Admin Console</span>
              </div>
            </Link>
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-1 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {adminNav.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <Icon className="w-4 h-4 text-slate-400" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          <div className="p-3 border-t border-slate-800">
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              Back to Student Portal
            </Link>
          </div>
        </aside>

        <div className="lg:pl-64 min-h-screen flex flex-col">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-bold text-slate-900 text-sm sm:text-base">
                Admin Management Console
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
              <span className="hidden sm:inline bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
                Super Admin
              </span>
              <Link href="/" className="text-slate-600 hover:text-indigo-600">
                Public Site
              </Link>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    );
  }

  // 3. STUDENT PORTAL LAYOUT (Sidebar + Topbar)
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
        {/* Student Top Navigation */}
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
                placeholder="Search subjects, chapters, past papers..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative">
            {/* Notifications */}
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
                    New FBISE 2024 Physics Past Paper added!
                  </div>
                  <div className="text-xs p-2.5 rounded-xl bg-amber-50 text-amber-900">
                    Weakness Alert: Practice Physics Chapter 3 Dynamics.
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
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
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-4 h-4" /> My Profile
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="w-4 h-4" /> Settings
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