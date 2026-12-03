'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap,
  LayoutDashboard,
  Layers,
  BookOpen,
  Video,
  Bot,
  Sparkles,
  FileText,
  Award,
  Calendar,
  TrendingUp,
  Target,
  BookMarked,
  Settings,
  LogOut,
  Shield,
  X,
} from 'lucide-react';

const studentNav = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'My Classes', href: '/classes', icon: Layers },
  { name: 'Subjects', href: '/subjects', icon: BookOpen },
  { name: 'Recorded Lectures', href: '/lectures', icon: Video },
  { name: 'AI Study Assistant', href: '/assistant', icon: Bot },
  { name: 'AI Quiz Generator', href: '/quiz', icon: Sparkles },
  { name: 'Past Papers', href: '/past-papers', icon: FileText },
  { name: 'Mock Tests', href: '/mock-tests', icon: Award },
  { name: 'Study Planner', href: '/planner', icon: Calendar },
  { name: 'My Performance', href: '/performance', icon: TrendingUp },
  { name: 'Weakness Analysis', href: '/weakness', icon: Target },
  { name: 'Notes', href: '/notes', icon: BookMarked },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, setMobileOpen }) {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 text-base block leading-tight">
              PaperPilot AI
            </span>
            <span className="text-[11px] text-slate-500">Student Portal</span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
        {studentNav.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-slate-100 space-y-1.5">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
        >
          <Shield className="w-4 h-4 text-indigo-400" />
          Switch to Admin Panel
        </Link>
        <Link
          href="/login"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Link>
      </div>
    </aside>
  );
}