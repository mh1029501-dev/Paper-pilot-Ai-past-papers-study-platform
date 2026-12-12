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
  Lock,
  Shield,
} from 'lucide-react';
import Sidebar from './Sidebar';
import { useAuth } from '@/context/authcontext';

const publicRoutes = ['/', '/login', '/register'];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { user, profile, loading, logout, openAuthModal, navigateProtected } =
    useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isPublic = publicRoutes.includes(pathname);
  const isAdminRoute = pathname.startsWith('/admin');

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'PP';

  // 1. PUBLIC WEBSITE SHELL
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
                Five Core Features
              </Link>
              <Link href="/#classes" className="hover:text-indigo-600 transition-colors">
                Classes 9th–12th
              </Link>
              <Link href="/#how-it-works" className="hover:text-indigo-600 transition-colors">
                How It Works
              </Link>
              <button
                onClick={() => navigateProtected('/dashboard')}
                className="hover:text-indigo-600 transition-colors"
              >
                Dashboard
              </button>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              {loading ? (
                <span className="text-xs text-slate-400 px-3">Loading...</span>
              ) : user ? (
                <>
                  <Link
                    href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
                  >
                    {user.role === 'ADMIN' ? 'Admin Panel' : 'Go to Dashboard'}
                  </Link>
                  <button
                    onClick={logout}
                    className="text-sm font-semibold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => openAuthModal('/dashboard', 'login')}
                    className="text-sm font-semibold text-slate-700 hover:text-indigo-600 px-3 py-2"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => openAuthModal('/dashboard', 'signup')}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
                  >
                    Get Started
                  </button>
                </>
              )}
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
              <Link href="/#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Five Core Features</Link>
              <Link href="/#classes" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Classes 9th–12th</Link>
              <div className="pt-3 flex gap-2">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                    >
                      Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                      className="flex-1 text-center py-2.5 rounded-xl border border-rose-200 text-rose-600 text-sm font-semibold"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal('/dashboard', 'login');
                      }}
                      className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal('/dashboard', 'signup');
                      }}
                      className="flex-1 text-center py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                    >
                      Get Started
                    </button>
                  </>
                )}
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
              <h4 className="text-white font-semibold text-sm mb-2">Five Core Features</h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><button onClick={() => navigateProtected('/lectures')} className="hover:text-white">Recorded Lectures</button></li>
                <li><button onClick={() => navigateProtected('/assistant')} className="hover:text-white">AI Study Assistant</button></li>
                <li><button onClick={() => navigateProtected('/quiz')} className="hover:text-white">AI Quiz Generator</button></li>
                <li><button onClick={() => navigateProtected('/past-papers')} className="hover:text-white">Past Paper Analysis</button></li>
                <li><button onClick={() => navigateProtected('/weakness')} className="hover:text-white">Weakness Detection</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-2">Account</h4>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li><button onClick={() => navigateProtected('/dashboard')} className="hover:text-white">Student Dashboard</button></li>
                <li><button onClick={() => navigateProtected('/profile')} className="hover:text-white">Student Profile</button></li>
                <li><Link href="/login" className="hover:text-white">Login</Link></li>
                <li><Link href="/register" className="hover:text-white">Create Account</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
            PaperPilot AI • Full-Stack Learning Platform
          </div>
        </footer>
      </div>
    );
  }

  // 2. LOADING CHECK FOR PROTECTED ROUTES
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Verifying your session...
          </p>
        </div>
      </div>
    );
  }

  // 3. BLOCK UNAUTHENTICATED GUESTS FROM PROTECTED PAGES
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Authentication Required
          </h1>
          <p className="text-sm text-slate-600">
            Please login or create a student account to access this section of PaperPilot AI.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => openAuthModal(pathname, 'login')}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm"
            >
              Login / Sign Up
            </button>
            <Link
              href="/"
              className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2.5 rounded-xl text-sm"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. ROLE-BASED GUARD FOR ADMIN ROUTES
  if (isAdminRoute && user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Access Denied (403)
          </h1>
          <p className="text-sm text-slate-600">
            Students cannot access the Administrator Panel. Please return to your Student Dashboard.
          </p>
          <Link
            href="/dashboard"
            className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm"
          >
            Go to Student Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // 5. ADMIN ROUTE SHELL (Rendered directly by /admin page in Phase 3)
  if (isAdminRoute) {
    return <>{children}</>;
  }

  // 6. AUTHENTICATED STUDENT PORTAL SHELL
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
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-lg p-4 space-y-2 z-50">
                  <p className="text-xs font-bold text-slate-900">Notifications</p>
                  <p className="text-xs text-slate-500">
                    Logged in as {user.fullName}. Keep practicing quizzes and past papers!
                  </p>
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
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={user.fullName}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </div>
                )}
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-900 leading-none">
                    {user.fullName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {profile?.className || 'Student'} • {profile?.boardName || 'Board'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                  <Link
                    href="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-4 h-4" /> My Profile
                  </Link>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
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