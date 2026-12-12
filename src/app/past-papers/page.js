'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Video,
  Bot,
  Sparkles,
  FileText,
  Target,
  ArrowRight,
  User,
  Award,
  Printer,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge, ProgressBar, Modal } from '@/components/ui/uikit';

const quickModules = [
  { title: 'Recorded Lectures', href: '/lectures', icon: Video, note: 'Books, chapters & videos' },
  { title: 'AI Study Assistant', href: '/assistant', icon: Bot, note: 'Ask syllabus questions' },
  { title: 'AI Quiz Generator', href: '/quiz', icon: Sparkles, note: 'Practice AI quizzes' },
  { title: 'Past Paper Analysis', href: '/past-papers', icon: FileText, note: '3-year trends & papers' },
  { title: 'Weakness Detection', href: '/weakness', icon: Target, note: 'Review weak topics' },
];

export default function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGenPaper, setActiveGenPaper] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const json = await apiFetch('/dashboard');
        if (active) setData(json);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading your personalized dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-center text-sm text-rose-600">
        {error || 'Unable to load dashboard data.'}
      </Card>
    );
  }

  const {
    user,
    profile,
    stats,
    recentQuizzes,
    recentLectures,
    weakTopics,
    publishedPapers = [],
  } = data;

  return (
    <div className="space-y-6">
      <Card className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={user.fullName}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
              {user.fullName?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="primary">{profile?.className || 'Class 9'}</Badge>
              <Badge variant="neutral">{profile?.boardName || 'FBISE'}</Badge>
              <Badge variant="success">
                {profile?.educationLevel || 'Matric (SSC)'}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {user.fullName}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {profile?.institution ? `${profile.institution} • ` : ''}
              Subjects: {(profile?.subjects || []).join(', ') || 'Not selected yet'}
            </p>
          </div>
        </div>

        <Link
          href="/profile"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start md:self-auto"
        >
          <User className="w-4 h-4" />
          Edit Student Profile
        </Link>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Lectures Watched</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stats.lecturesWatched} / {stats.totalPublishedLectures}
          </p>
          <p className="text-xs text-indigo-600 mt-1">Recorded Lectures</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Completed Quizzes</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stats.completedQuizzes}
          </p>
          <p className="text-xs text-slate-500 mt-1">AI Quizzes Taken</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Published Papers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {publishedPapers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Teacher AI Papers</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {stats.avgQuizScore}%
          </p>
          <p className="text-xs text-slate-500 mt-1">Overall Performance</p>
        </Card>
        <Card className="p-4 space-y-2">
          <div className="flex justify-between text-xs font-medium text-slate-500">
            <span>Learning Progress</span>
            <span className="font-bold text-indigo-600">
              {stats.overallProgress}%
            </span>
          </div>
          <ProgressBar value={stats.overallProgress} />
          <p className="text-[11px] text-rose-600 font-medium">
            {stats.weakTopicsCount} Weak Topics Detected
          </p>
        </Card>
      </div>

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

      {/* NEW: Published AI Practice Papers by Teachers */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            Published AI Practice Papers (From Teachers)
          </h2>
          <Badge variant="primary">{publishedPapers.length} Available</Badge>
        </div>

        {publishedPapers.length === 0 ? (
          <p className="text-xs text-slate-500">
            No AI practice papers published yet. When your teacher generates and publishes a paper from Admin Panel, it will appear right here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publishedPapers.map((gp) => (
              <div
                key={gp._id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    <Badge variant="primary">{gp.className}</Badge>
                    <Badge variant="neutral">{gp.boardName}</Badge>
                    <Badge variant="success">{gp.totalMarks} Marks</Badge>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{gp.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {gp.subjectName} • {gp.chapters} • {gp.timeAllowed}
                  </p>
                </div>
                <button
                  onClick={() => setActiveGenPaper(gp)}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  Open Question Paper
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Recent AI Quizzes</h3>
            <Link href="/quiz" className="text-xs text-indigo-600 font-semibold">
              Take Quiz
            </Link>
          </div>
          {recentQuizzes.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No quizzes attempted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentQuizzes.map((q) => (
                <div
                  key={q._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{q.subject}</p>
                    <p className="text-[11px] text-slate-500">{q.chapter}</p>
                  </div>
                  <Badge variant={q.percentage < 50 ? 'danger' : 'success'}>
                    {q.percentage}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Recently Watched Lectures</h3>
            <Link href="/lectures" className="text-xs text-indigo-600 font-semibold">
              Browse
            </Link>
          </div>
          {recentLectures.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No lectures watched yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentLectures.map((lp) => (
                <Link
                  key={lp._id}
                  href="/lectures"
                  className="block p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200"
                >
                  <p className="text-xs font-bold text-slate-900 line-clamp-1">
                    {lp.lectureId?.title || 'Recorded Lecture'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Progress: {lp.progressPercent}% {lp.completed ? '• Completed' : ''}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Weakness Summary</h3>
            <Link href="/weakness" className="text-xs text-indigo-600 font-semibold">
              View All
            </Link>
          </div>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Complete an AI quiz to unlock personalized weakness detection.
            </p>
          ) : (
            <div className="space-y-2.5">
              {weakTopics.map((wt) => (
                <div
                  key={wt._id}
                  className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {wt.topic}
                    </p>
                    <p className="text-[11px] text-slate-600">{wt.subject}</p>
                  </div>
                  <span className="text-xs font-bold text-rose-600 shrink-0">
                    {wt.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
          <Link
            href="/weakness"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 pt-1"
          >
            Open Weakness Analysis <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>

      {/* Generated Paper Reader Modal */}
      <Modal
        open={Boolean(activeGenPaper)}
        onClose={() => setActiveGenPaper(null)}
        title={activeGenPaper ? activeGenPaper.title : ''}
      >
        {activeGenPaper && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span className="font-semibold text-slate-700">
                {activeGenPaper.className} • {activeGenPaper.boardName} •{' '}
                {activeGenPaper.subjectName}
              </span>
              <div className="flex items-center gap-2">
                <Badge variant="primary">{activeGenPaper.totalMarks} Marks</Badge>
                <Badge variant="neutral">{activeGenPaper.timeAllowed}</Badge>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
              </div>
            </div>

            {activeGenPaper.paperContent?.instructions && (
              <p className="text-slate-600 italic">
                {activeGenPaper.paperContent.instructions}
              </p>
            )}

            <div className="space-y-3">
              <h4 className="font-bold text-indigo-700 text-sm">
                Section A: Multiple Choice Questions
              </h4>
              {(activeGenPaper.paperContent?.sectionA_mcqs || []).map((m, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-semibold text-slate-900">
                    {i + 1}. {m.question}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 mt-1.5 text-slate-700">
                    {(m.options || []).map((opt, idx) => (
                      <span key={idx}>
                        {String.fromCharCode(65 + idx)}) {opt}
                      </span>
                    ))}
                  </div>
                </div>
              ))}

              <h4 className="font-bold text-indigo-700 text-sm pt-2">
                Section B: Short Questions
              </h4>
              {(activeGenPaper.paperContent?.sectionB_short || []).map((q, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-2">
                  <span>
                    {i + 1}. {q.question}
                  </span>
                  <span className="font-semibold shrink-0">({q.marks} Marks)</span>
                </div>
              ))}

              <h4 className="font-bold text-indigo-700 text-sm pt-2">
                Section C: Long Questions
              </h4>
              {(activeGenPaper.paperContent?.sectionC_long || []).map((q, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-2">
                  <span>
                    {i + 1}. {q.question}
                  </span>
                  <span className="font-semibold shrink-0">({q.marks} Marks)</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}