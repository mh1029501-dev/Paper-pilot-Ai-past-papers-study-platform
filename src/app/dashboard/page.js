'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Video,
  Bot,
  Sparkles,
  Flame,
  FileText,
  Target,
  ArrowRight,
  User,
  Award,
  TrendingUp,
  Play,
  BookOpen,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge, ProgressBar, Modal } from '@/components/ui/uikit';
import GeneratedPaperView, {
  LearningLevelBadge,
} from '@/components/GeneratedPaperView';

const quickModules = [
  { title: 'Recorded Lectures', href: '/lectures', icon: Video, note: 'Books, chapters & videos' },
  { title: 'AI Study Assistant', href: '/assistant', icon: Bot, note: 'Ask syllabus questions' },
  { title: 'AI Quiz Generator', href: '/quiz', icon: Sparkles, note: 'Read textbook & take quiz' },
  { title: 'Important Topics', href: '/important-topics', icon: Flame, note: 'Exam key topics & formulas' },
  { title: 'Past Paper Analysis', href: '/past-papers', icon: FileText, note: 'Upload & analyze papers' },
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
    recentQuizzes = [],
    recentLectures = [],
    weakTopics = [],
    strongTopics = [],
    chapterPerformance = [],
    recommendedLectures = [],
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
              <LearningLevelBadge level={stats.learningLevel} />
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

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <Link
            href="/quiz"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white"
          >
            <BookOpen className="w-4 h-4" />
            Textbook Quiz
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <User className="w-4 h-4" />
            Edit Profile
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-2xl font-bold text-emerald-600">
              {stats.avgQuizScore}%
            </p>
            <LearningLevelBadge level={stats.learningLevel} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {stats.completedQuizzes} Quizzes Attempted
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Lectures Watched</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stats.lecturesWatched} / {stats.totalPublishedLectures}
          </p>
          <p className="text-xs text-indigo-600 mt-1">Recorded Lectures</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Strong vs Weak Topics</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            <span className="text-emerald-600">{stats.strongTopicsCount || 0}</span>
            {' / '}
            <span className="text-rose-600">{stats.weakTopicsCount || 0}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Strong / Needs Focus</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Teacher Papers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {publishedPapers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.personalizedPapersCount || 0} Personalized Created
          </p>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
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

      {/* Chapter-Wise Performance & Improvement + Recommended Lectures */}
      {(chapterPerformance.length > 0 || recommendedLectures.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Chapter-Wise Performance & Improvement
              </h3>
              <Link href="/quiz" className="text-xs text-indigo-600 font-semibold">
                Practice Chapter
              </Link>
            </div>
            {chapterPerformance.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Take textbook quizzes to track chapter-wise scores and improvement.
              </p>
            ) : (
              <div className="space-y-2.5">
                {chapterPerformance.map((ch, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {ch.chapter}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {ch.className} • {ch.subject} • {ch.attempts} attempt
                        {ch.attempts === 1 ? '' : 's'} • Best: {ch.bestScore}%
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-indigo-700">
                        {ch.latestScore}%
                      </p>
                      {ch.attempts > 1 && (
                        <p
                          className={`text-[10px] font-bold ${ch.improvement > 0
                              ? 'text-emerald-600'
                              : ch.improvement < 0
                                ? 'text-rose-600'
                                : 'text-slate-400'
                            }`}
                        >
                          {ch.improvement > 0
                            ? `+${ch.improvement}% improved`
                            : ch.improvement < 0
                              ? `${ch.improvement}%`
                              : 'Steady'}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Play className="w-4 h-4 text-rose-600" />
                Recommended Lectures For Your Weak Topics
              </h3>
              <Link href="/lectures" className="text-xs text-indigo-600 font-semibold">
                All Lectures
              </Link>
            </div>
            {recommendedLectures.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Complete a textbook quiz and matching lectures from Admin Panel will appear here automatically.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recommendedLectures.map((lec, idx) => (
                  <a
                    key={idx}
                    href={lec.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 hover:border-rose-300 flex items-center justify-between gap-3 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {lec.title}
                      </p>
                      <p className="text-[11px] text-rose-700 truncate">
                        {lec.subject} • {lec.matchedTopic || lec.chapter}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold shrink-0">
                      Watch
                    </span>
                  </a>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Recent AI Quizzes</h3>
            <Link href="/quiz" className="text-xs text-indigo-600 font-semibold">
              Take Quiz
            </Link>
          </div>
          {recentQuizzes.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No quizzes attempted yet. Generate your first textbook quiz to see scores here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentQuizzes.map((q) => (
                <div
                  key={q._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {q.subject}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {q.chapter}
                    </p>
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
            <p className="text-xs text-slate-500 py-4">
              You have not watched any lectures yet. Open Recorded Lectures to start.
            </p>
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
            <h3 className="font-bold text-sm text-slate-900">Strong vs Weak Topics</h3>
            <Link href="/weakness" className="text-xs text-indigo-600 font-semibold">
              Full Report
            </Link>
          </div>
          {weakTopics.length === 0 && strongTopics.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Complete an AI quiz to unlock personalized strong/weak topic diagnostics.
            </p>
          ) : (
            <div className="space-y-2">
              {strongTopics.slice(0, 2).map((st) => (
                <div
                  key={st._id}
                  className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {st.topic}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Strong • {st.subject}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 shrink-0">
                    {st.accuracy}%
                  </span>
                </div>
              ))}
              {weakTopics.slice(0, 3).map((wt) => (
                <div
                  key={wt._id}
                  className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {wt.topic}
                    </p>
                    <p className="text-[11px] text-rose-700">
                      Needs Focus • {wt.subject}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-rose-600 shrink-0">
                    {wt.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/weakness"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
            >
              Weakness Analysis <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/past-papers?tab=personalized"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Personalized Paper →
            </Link>
          </div>
        </Card>
      </div>

      {/* Published AI Practice Papers by Teachers */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            Published AI Practice Papers (From Teachers)
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/past-papers?tab=case"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Open Case-Based Studio →
            </Link>
            <Badge variant="primary">{publishedPapers.length} Available</Badge>
          </div>
        </div>

        {publishedPapers.length === 0 ? (
          <p className="text-xs text-slate-500">
            No teacher AI practice papers published yet. You can generate your own syllabus-grounded papers anytime in AI Paper Studio!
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
                    <Badge variant="warning">{gp.category || 'BOARD_PATTERN'}</Badge>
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

      <Modal
        open={Boolean(activeGenPaper)}
        onClose={() => setActiveGenPaper(null)}
        title={activeGenPaper ? activeGenPaper.title : ''}
      >
        {activeGenPaper && <GeneratedPaperView paper={activeGenPaper} compact />}
      </Modal>
    </div>
  );
}