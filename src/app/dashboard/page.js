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
  TrendingUp,
  Activity,
} from 'lucide-react';
import {
  CLASSES_LIST,
  EDUCATION_BOARDS,
  SUBJECTS_BY_CLASS,
  LECTURES_DATA,
  WEAKNESS_REPORT_DATA,
} from '../../data/mockdata';
import { Card, Badge, ProgressBar } from '../../components/ui/uikit';

const weeklyActivity = [
  { day: 'Mon', minutes: 45 },
  { day: 'Tue', minutes: 70 },
  { day: 'Wed', minutes: 55 },
  { day: 'Thu', minutes: 90 },
  { day: 'Fri', minutes: 65 },
  { day: 'Sat', minutes: 110 },
  { day: 'Sun', minutes: 80 },
];

const recentQuizzes = [
  { id: 'rq1', subject: 'Physics', topic: 'Ch 2: Kinematics', score: '80%', date: 'Today' },
  { id: 'rq2', subject: 'Mathematics', topic: 'Ch 1: Matrices', score: '88%', date: 'Yesterday' },
  { id: 'rq3', subject: 'Physics', topic: 'Ch 3: Dynamics', score: '42%', date: '2 days ago' },
];

const quickModules = [
  { title: 'Recorded Lectures', href: '/lectures', icon: Video, note: 'Watch & track chapters' },
  { title: 'AI Study Assistant', href: '/assistant', icon: Bot, note: 'Ask syllabus doubts' },
  { title: 'AI Quiz Generator', href: '/quiz', icon: Sparkles, note: 'MCQs, Short & Long' },
  { title: 'Past Paper Analysis', href: '/past-papers', icon: FileText, note: 'Trends & PDF viewer' },
  { title: 'Weakness Detection', href: '/weakness', icon: Target, note: 'Fix low-score chapters' },
];

export default function StudentDashboardPage() {
  const [selectedClass, setSelectedClass] = useState('9th');
  const [selectedBoard, setSelectedBoard] = useState('fbise');

  const subjects = SUBJECTS_BY_CLASS[selectedClass] || [];
  const boardObj = EDUCATION_BOARDS.find((b) => b.id === selectedBoard);
  const recentLectures = LECTURES_DATA.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Top Welcome + Class & Board Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="primary">Class {selectedClass}</Badge>
            <Badge variant="neutral">{boardObj?.name}</Badge>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, Ahmed Raza
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your board exam preparation overview across all 5 core PaperPilot AI modules.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
          >
            {CLASSES_LIST.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={selectedBoard}
            onChange={(e) => setSelectedBoard(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
          >
            {EDUCATION_BOARDS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.short}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Subjects</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{subjects.length}</p>
          <p className="text-xs text-slate-500 mt-1">Class {selectedClass} Syllabus</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Completed Lectures</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">18 / 32</p>
          <p className="text-xs text-indigo-600 mt-1">56% Watched</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Quiz Attempts</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">16</p>
          <p className="text-xs text-slate-500 mt-1">MCQs &amp; Short Qs</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">74%</p>
          <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +6% this week
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Overall Readiness</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {WEAKNESS_REPORT_DATA.overallReadiness}%
          </p>
          <p className="text-xs text-rose-600 mt-1">3 Weak Topics</p>
        </Card>
      </div>

      {/* 5 Quick Module Launchers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {quickModules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-sm transition-all flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{m.title}</p>
                <p className="text-[11px] text-slate-500 truncate">{m.note}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Study Activity */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              Weekly Study Activity (Minutes)
            </h2>
            <Badge variant="primary">This Week</Badge>
          </div>

          <div className="h-44 flex items-end justify-between gap-3 pt-4">
            {weeklyActivity.map((item) => (
              <div key={item.day} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600">
                  {item.minutes}m
                </span>
                <div className="w-full bg-slate-100 rounded-t-xl h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-indigo-600 rounded-t-xl transition-all duration-500"
                    style={{ height: `${Math.round((item.minutes / 120) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-600">{item.day}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Subject-Wise Performance */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">
              Subject-Wise Performance (Class {selectedClass})
            </h2>
            <Link href="/weakness" className="text-xs font-semibold text-indigo-600">
              Full Analysis
            </Link>
          </div>
          <div className="space-y-3.5">
            {[
              { name: 'Physics', pct: 63, bar: 'bg-amber-500' },
              { name: 'Mathematics', pct: 79, bar: 'bg-indigo-600' },
              { name: 'Chemistry', pct: 58, bar: 'bg-rose-500' },
              { name: 'Computer Science', pct: 86, bar: 'bg-emerald-600' },
            ].map((s) => (
              <div key={s.name} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-800">{s.name}</span>
                  <span className="text-slate-600">{s.pct}%</span>
                </div>
                <ProgressBar value={s.pct} colorClass={s.bar} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Activity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Quiz Attempts */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Recent Quiz Attempts</h3>
            <Link href="/quiz" className="text-xs text-indigo-600 font-semibold">
              New Quiz
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentQuizzes.map((q) => (
              <div
                key={q.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{q.subject}</p>
                  <p className="text-[11px] text-slate-500">
                    {q.topic} • {q.date}
                  </p>
                </div>
                <Badge variant={parseInt(q.score, 10) < 50 ? 'danger' : 'success'}>
                  {q.score}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Recently Watched Lectures */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Recently Watched Lectures</h3>
            <Link href="/lectures" className="text-xs text-indigo-600 font-semibold">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentLectures.map((lec) => (
              <Link
                key={lec.id}
                href="/lectures"
                className="block p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-colors"
              >
                <p className="text-xs font-bold text-slate-900 line-clamp-1">{lec.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Class {lec.classId} • {lec.subject} • {lec.duration}
                </p>
              </Link>
            ))}
          </div>
        </Card>

        {/* Weak Topics Attention */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Weak Topics Needing Attention</h3>
            <Link href="/weakness" className="text-xs text-indigo-600 font-semibold">
              Fix Now
            </Link>
          </div>
          <div className="space-y-2.5">
            {WEAKNESS_REPORT_DATA.weakTopics.map((wt) => (
              <div
                key={wt.id}
                className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{wt.topic}</p>
                  <p className="text-[11px] text-slate-600">{wt.subject} • {wt.chapter}</p>
                </div>
                <span className="text-xs font-bold text-rose-600 shrink-0">
                  {wt.accuracy}%
                </span>
              </div>
            ))}
          </div>
          <Link
            href="/weakness"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 pt-1"
          >
            Open Weakness Analysis <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>
    </div>
  );
}