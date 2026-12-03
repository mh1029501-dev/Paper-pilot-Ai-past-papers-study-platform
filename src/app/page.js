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
import { CLASSES_LIST } from '../data/mockdata';

const coreFeatures = [
  {
    title: 'Recorded Lectures',
    href: '/lectures',
    icon: Video,
    desc: 'Filter lectures by Class 9th–12th, subject, and chapter with notes and completion tracking.',
  },
  {
    title: 'AI Study Assistant',
    href: '/assistant',
    icon: Bot,
    desc: 'Interactive AI chat with history sidebar, topic selectors, and board-style explanations.',
  },
  {
    title: 'AI Quiz Generator',
    href: '/quiz',
    icon: Sparkles,
    desc: 'Generate MCQs, Short & Long quizzes by board, chapter, and difficulty with live timer.',
  },
  {
    title: 'Past Paper Analysis',
    href: '/past-papers',
    icon: FileText,
    desc: 'Explore 2020–2025 board papers, PDF preview modal, topic weightage, and repeated trends.',
  },
  {
    title: 'Weakness Detection',
    href: '/weakness',
    icon: Target,
    desc: 'Chapter-by-chapter accuracy diagnostics and personalized study recovery actions.',
  },
];

const steps = [
  { step: '01', title: 'Select Your Class', desc: 'Choose Class 9th, 10th, 11th, or 12th and your Education Board.' },
  { step: '02', title: 'Watch Lectures', desc: 'Learn chapters with board numericals and built-in lecture notes.' },
  { step: '03', title: 'Ask AI Assistant', desc: 'Clear topic doubts instantly with step-by-step explanations.' },
  { step: '04', title: 'Practice Past Papers & Quizzes', desc: 'Attempt timed AI quizzes aligned with repeated board questions.' },
  { step: '05', title: 'Fix Weak Topics', desc: 'Review Weakness Detection insights to raise your board exam score.' },
];

const faqs = [
  {
    q: 'Which classes and education boards are covered?',
    a: 'PaperPilot AI supports Class 9th, 10th, 11th, and 12th students across FBISE, BISE Lahore, Karachi Board, and BISE Rawalpindi.',
  },
  {
    q: 'Which features are active in 7th Semester (FYP-1)?',
    a: 'Recorded Lectures, AI Study Assistant, AI Quiz Generator, Past Paper Analysis, and Weakness Detection are live in the frontend portal.',
  },
  {
    q: 'What will be added in 8th Semester (FYP-2)?',
    a: 'Personalized Study Planner, Mock Tests, Performance Analytics, Notes/Study Material, and Career Guidance along with full backend integration.',
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div>
      {/* Hero */}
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
              Prepare for Matric and Intermediate exams with Recorded Lectures, AI
              Study Assistant, AI Quiz Generator, Past Paper Analysis, and
              Weakness Detection.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/#features"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                Explore 5 Features
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-semibold px-4 py-3 text-sm"
              >
                Student Login
              </Link>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-indigo-600 uppercase">
                  Student Portal Preview
                </p>
                <h3 className="font-bold text-slate-900 text-lg">
                  Class 9th • FBISE Board Prep
                </h3>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
                71% Ready
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Lectures</p>
                <p className="text-lg font-bold text-slate-900">24 Videos</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Avg Quiz</p>
                <p className="text-lg font-bold text-indigo-600">78%</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Weak Topics</p>
                <p className="text-lg font-bold text-rose-600">3 Alerts</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Physics • Ch 1: Physical Quantities</span>
                <span>85%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full w-[85%] bg-indigo-600 rounded-full" />
              </div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 pt-1">
                <span>Physics • Ch 3: Dynamics (Weak Area)</span>
                <span className="text-rose-600">42%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full w-[42%] bg-rose-500 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Classes */}
      <section id="classes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Built for Class 9th, 10th, 11th &amp; 12th
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Choose your class and education board inside the portal to unlock targeted lectures, quizzes, and past papers.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CLASSES_LIST.map((cls) => (
            <Link
              key={cls.id}
              href="/dashboard"
              className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                {cls.subtitle}
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-3">{cls.name}</h3>
              <p className="text-xs text-slate-500 mt-1">
                FBISE • Lahore • Karachi • RWP
              </p>
              <p className="text-xs font-semibold text-indigo-600 mt-4 inline-flex items-center gap-1">
                Open Class Portal <ArrowRight className="w-3.5 h-3.5" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5 Core Features */}
      <section id="features" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              5 Core Features (7th Semester FYP-1)
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Every module works together to turn board past papers into actionable study insights.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coreFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <Link
                  key={f.title}
                  href={f.href}
                  className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg">{f.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
                  </div>
                  <span className="mt-5 text-xs font-semibold text-indigo-600 inline-flex items-center gap-1">
                    Open Feature <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}

            {/* 8th Semester Roadmap Card */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-white/10 text-indigo-300 flex items-center justify-center mb-4">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Coming in 8th Semester
                </span>
                <h3 className="font-bold text-lg mt-1">FYP-2 Expansion</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Study Planner, Mock Tests, Performance Analytics, Notes/Study Material &amp; Career Guidance will be added in Phase 2.
                </p>
              </div>
              <span className="mt-5 text-xs font-medium text-slate-400">
                Planned Next Semester
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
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

      {/* FAQ */}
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