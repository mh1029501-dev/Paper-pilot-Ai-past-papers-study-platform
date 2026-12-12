'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Video,
  Bot,
  Sparkles,
  FileText,
  Target,
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Layers,
} from 'lucide-react';
import { CLASSES_LIST } from '@/data/mockdata';
import { useAuth } from '@/context/authcontext';

const coreFeatures = [
  {
    title: 'Recorded Lectures',
    href: '/lectures',
    icon: Video,
    desc: 'Watch board-aligned video lectures organized by class, subject, and chapter.',
  },
  {
    title: 'AI Study Assistant',
    href: '/assistant',
    icon: Bot,
    desc: 'Ask educational questions and get clear explanations with persistent chat history.',
  },
  {
    title: 'AI Quiz Generator',
    href: '/quiz',
    icon: Sparkles,
    desc: 'Generate AI-based quizzes by subject and topic with instant scoring and history.',
  },
  {
    title: 'Past Paper Analysis',
    href: '/past-papers',
    icon: FileText,
    desc: 'Upload PDFs or paper images to identify repeated questions and key topics.',
  },
  {
    title: 'Weakness Detection',
    href: '/weakness',
    icon: Target,
    desc: 'Analyze your quiz performance to spot weak topics and get personalized advice.',
  },
];

const steps = [
  { step: '01', title: 'Create Your Account', desc: 'Register with your name, class, and board to personalize your portal.' },
  { step: '02', title: 'Watch Lectures', desc: 'Learn chapters with embedded video lessons and track progress.' },
  { step: '03', title: 'Ask AI Assistant', desc: 'Clear topic doubts anytime with your personal AI tutor.' },
  { step: '04', title: 'Practice Past Papers & Quizzes', desc: 'Upload papers for AI analysis and attempt AI quizzes.' },
  { step: '05', title: 'Fix Weak Topics', desc: 'Use Weakness Detection insights to improve exam scores.' },
];

const faqs = [
  {
    q: 'How do I access the five core AI learning features?',
    a: 'Click Get Started or any feature card to login or create a free student account. Once logged in, all five features and your personalized dashboard unlock.',
  },
  {
    q: 'Which classes are supported?',
    a: 'PaperPilot AI supports Class 9th, 10th, 11th, and 12th board exam preparation across major Pakistani boards.',
  },
  {
    q: 'What is included in the next semester roadmap?',
    a: 'Personalized Study Planner, Full Mock Tests, Performance Analytics, Notes Library, and Career Guidance.',
  },
];

export default function HomePage() {
  const { user, openAuthModal, navigateProtected } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);

  const handleGetStarted = () => {
    if (user) {
      navigateProtected(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } else {
      openAuthModal('/dashboard', 'login');
    }
  };

  return (
    <div>
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 text-xs font-semibold bg-indigo-50 text-indigo-700 px-3.5 py-1.5 rounded-full">
              <GraduationCap className="w-4 h-4" />
              Class 9th, 10th, 11th &amp; 12th Board Exam Platform
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
              Your Smarter Way to Study, Practice &amp; Prepare
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Learn smarter with Recorded Lectures, AI Study Assistant, AI Quiz
              Generator, Past Paper Analysis, and Weakness Detection.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={handleGetStarted}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                {user
                  ? user.role === 'ADMIN'
                    ? 'Open Admin Panel'
                    : 'Go to Dashboard'
                  : 'Get Started'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/#features"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                Explore Features
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-indigo-600 uppercase">
                  Interactive Platform Preview
                </p>
                <h3 className="font-bold text-slate-900 text-lg">
                  Personalized Student Workspace
                </h3>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
                AI Powered
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Lectures</p>
                <p className="text-base font-bold text-slate-900">9th–12th Books</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">AI Quizzes</p>
                <p className="text-base font-bold text-indigo-600">Live Scoring</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Past Papers</p>
                <p className="text-base font-bold text-rose-600">PDF + OCR AI</p>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Sign in or create an account to track your personal lecture progress, quiz scores, uploaded past paper analyses, and weak topics.
            </p>
          </div>
        </div>
      </section>

      <section id="classes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Supported Academic Classes
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Login to browse classes, books, recorded lectures, and board past papers.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CLASSES_LIST.map((cls) => (
            <button
              key={cls.id}
              onClick={() => navigateProtected('/lectures')}
              className="text-left bg-white rounded-2xl border border-slate-200 p-6 hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                {cls.subtitle}
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-3">{cls.name}</h3>
              <p className="text-xs text-slate-500 mt-1">
                FBISE • Lahore • Karachi • RWP
              </p>
              <p className="text-xs font-semibold text-indigo-600 mt-4 inline-flex items-center gap-1">
                Start Learning <ArrowRight className="w-3.5 h-3.5" />
              </p>
            </button>
          ))}
        </div>
      </section>

      <section id="features" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Five Core AI Learning Features
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Click any module below to log in and open that feature inside your student portal.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coreFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.title}
                  onClick={() => navigateProtected(f.href)}
                  className="text-left bg-white rounded-2xl border border-slate-200 p-6 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg">{f.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
                  </div>
                  <span className="mt-5 text-xs font-semibold text-indigo-600 inline-flex items-center gap-1">
                    Open Module <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}

            <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-white/10 text-indigo-300 flex items-center justify-center mb-4">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Next Semester Roadmap
                </span>
                <h3 className="font-bold text-lg mt-1">Upcoming Expansion</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Study Planner, Mock Tests, Performance Analytics, Notes Library &amp; Career Guidance.
                </p>
              </div>
              <span className="mt-5 text-xs font-medium text-slate-400">
                Phase 2 Modules
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            How PaperPilot AI Works
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {steps.map((s) => (
            <div key={s.step} className="bg-white rounded-2xl border border-slate-200 p-5">
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                Step {s.step}
              </span>
              <h3 className="font-bold text-slate-900 text-sm mt-3">{s.title}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div key={item.q} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-sm text-slate-900"
              >
                {item.q}
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}