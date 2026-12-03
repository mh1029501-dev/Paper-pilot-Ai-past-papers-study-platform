import Link from 'next/link';
import {
  Video,
  Bot,
  Sparkles,
  FileText,
  Target,
  ArrowRight,
  TrendingUp,
  BookOpen,
  Award,
  Layers,
  Flame,
} from 'lucide-react';

const modules = [
  {
    title: 'Recorded Lectures',
    description:
      'Topic-wise video lectures mapped directly to repeated past paper numericals and concepts.',
    href: '/lectures',
    icon: Video,
    gradient: 'from-blue-500 to-indigo-600',
    stat: '18 Lectures',
    delay: 'delay-100',
  },
  {
    title: 'AI Study Assistant',
    description:
      '24/7 AI tutor trained to format 5-mark and 10-mark answers using university marking schemes.',
    href: '/assistant',
    icon: Bot,
    gradient: 'from-indigo-500 to-violet-600',
    stat: 'AI Chat Ready',
    delay: 'delay-200',
  },
  {
    title: 'AI Quiz Generator',
    description:
      'Adaptive MCQ generator prioritizing high-weightage exam topics with instant explanations.',
    href: '/quiz',
    icon: Sparkles,
    gradient: 'from-purple-500 to-pink-600',
    stat: 'Smart MCQs',
    delay: 'delay-300',
  },
  {
    title: 'Past Paper Analysis',
    description:
      'Upload exam PDFs to extract chapter weightage charts and most frequently repeated questions.',
    href: '/past-papers',
    icon: FileText,
    gradient: 'from-emerald-500 to-teal-600',
    stat: '5 Years Data',
    delay: 'delay-400',
  },
  {
    title: 'Weakness Detection',
    description:
      'Automated diagnostic engine pinpointing conceptual gaps and building targeted recovery plans.',
    href: '/weakness',
    icon: Target,
    gradient: 'from-rose-500 to-orange-500',
    stat: '3 Alerts Found',
    delay: 'delay-500',
  },
];

const futureModules = [
  'Personalized Study Planner',
  'Full Mock Tests',
  'Performance Analytics',
  'AI Doubt Solver (OCR)',
  'Notes & Study Material',
  'Career Guidance',
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Animated Hero Banner */}
      <div className="animate-fade-in-up rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 text-white p-6 sm:p-9 shadow-xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>PaperPilot • 7th Semester FYP Portal</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Master Your Exams with AI Past Paper Intelligence
            </h1>
            <p className="text-indigo-100/90 text-sm sm:text-base leading-relaxed">
              Analyze previous papers, watch targeted lectures, generate adaptive
              quizzes, and fix weak topics before exam day.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/past-papers"
                className="inline-flex items-center gap-2 bg-white text-indigo-950 font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-indigo-50 transition-all hover:scale-[1.02] shadow-lg"
              >
                Analyze Past Papers
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/quiz"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Start AI Quiz
              </Link>
            </div>
          </div>

          {/* Floating Readiness Preview Widget */}
          <div className="animate-float-slow bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 min-w-[230px] shadow-2xl">
            <div className="flex items-center justify-between text-xs text-indigo-200 mb-2">
              <span>Exam Readiness</span>
              <Award className="w-4 h-4 text-amber-300" />
            </div>
            <p className="text-3xl font-bold text-white">68%</p>
            <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden mt-3">
              <div className="h-full w-[68%] bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full" />
            </div>
            <p className="text-[11px] text-emerald-300 mt-2.5 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +12% accuracy gain this week
            </p>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up delay-100">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Lectures Completed
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5">11 / 18</p>
          <p className="text-xs text-indigo-600 font-medium mt-1">
            61% Syllabus Covered
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Past Papers Scanned
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5">15 Exams</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            2020 – 2025 Trends Ready
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            AI Quizzes Solved
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5">14 Quizzes</p>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Average Score: 74%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Weak Topics Flagged
          </p>
          <p className="text-2xl font-bold text-rose-600 mt-1.5">3 Topics</p>
          <p className="text-xs text-rose-500 font-medium mt-1">
            Action Plan Generated
          </p>
        </div>
      </div>

      {/* 5 Active 7th Semester Modules */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            Core Study Modules (7th Semester)
          </h2>
          <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
            5 Active Modules
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className={`animate-fade-in-up ${mod.delay} group bg-white rounded-2xl border border-slate-200/90 p-6 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${mod.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                      {mod.stat}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg group-hover:text-indigo-600 transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-indigo-600">
                  <span>Launch Module</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 8th Semester FYP-2 Roadmap Preview */}
      <div className="animate-fade-in-up delay-500 bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-violet-600" />
            8th Semester Roadmap (FYP-2 Expansion Modules)
          </h2>
          <span className="text-xs font-medium bg-slate-100 text-slate-600 px-3 py-1 rounded-full self-start sm:self-auto">
            Planned for Phase 2
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {futureModules.map((item) => (
            <span
              key={item}
              className="text-xs font-medium bg-slate-50 border border-slate-200 text-slate-600 px-3.5 py-2 rounded-xl"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}