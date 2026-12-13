'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Target,
  Activity,
  Sparkles,
  RotateCcw,
  Award,
  AlertTriangle,
  Sliders,
  BookOpen,
  Brain,
  Compass,
  CheckCircle2,
  Circle,
  ExternalLink,
  ArrowRight,
  BarChart3,
  History,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { EDUCATION_BOARDS } from '@/data/mockdata';
import { Card, Badge, ProgressBar } from '@/components/ui/uikit';
import GeneratedPaperView from '@/components/GeneratedPaperView';
import {
  MasteryBadge,
  TrendBadge,
  AttemptProgressionChart,
  SkillBreakdownChart,
} from '@/components/PerformanceCharts';

export default function WeaknessPage() {
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'roadmap' | 'papers'
  const [adaptiveData, setAdaptiveData] = useState(null);
  const [weaknessData, setWeaknessData] = useState(null);
  const [curriculum, setCurriculum] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Analytics Filters & Selection
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [chartSelection, setChartSelection] = useState('ALL');
  const [selectedChapterKey, setSelectedChapterKey] = useState('');

  // AI Tutor Coaching Note
  const [aiAdvice, setAiAdvice] = useState('');
  const [scanning, setScanning] = useState(false);
  const [refreshingRoadmap, setRefreshingRoadmap] = useState(false);

  // Personalized Paper Studio state (preserved from existing app)
  const [persForm, setPersForm] = useState({
    className: 'Class 9',
    boardName: 'FBISE',
    subjectName: 'Physics',
    category: 'WEAK_TOPICS_FOCUS',
    weakTopicWeightage: 70,
    useManualOverride: false,
    manualPerformancePercentage: 45,
    manualLearningLevel: 'Beginner',
    manualWeakTopics: '',
  });
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [generatedPaper, setGeneratedPaper] = useState(null);

  const loadAllAnalytics = useCallback(
    async (subj = subjectFilter) => {
      try {
        const query =
          subj && subj !== 'All'
            ? `?subject=${encodeURIComponent(subj)}`
            : '';
        const [adaptiveRes, weakRes, currRes] = await Promise.all([
          apiFetch(`/adaptive/dashboard${query}`),
          apiFetch('/weakness'),
          apiFetch('/lectures/curriculum').catch(() => ({ classes: [] })),
        ]);

        setAdaptiveData(adaptiveRes);
        setWeaknessData(weakRes);
        setCurriculum(currRes?.classes || []);

        if (currRes?.activeClassName) {
          setPersForm((p) => ({ ...p, className: currRes.activeClassName }));
        }
        if (weakRes?.personalizedPapers?.length > 0) {
          setGeneratedPaper((prev) => prev || weakRes.personalizedPapers[0]);
        }
        const cps = adaptiveRes?.chapterProfiles || [];
        if (cps.length > 0) {
          setSelectedChapterKey((prev) => prev || cps[0].uniqueKey);
        }
      } catch (err) {
        setError(err.message || 'Failed to load learning analytics');
      } finally {
        setLoading(false);
      }
    },
    [subjectFilter],
  );

  useEffect(() => {
    loadAllAnalytics(subjectFilter);
  }, [loadAllAnalytics, subjectFilter]);

  const handleRecalculate = async () => {
    setScanning(true);
    setError('');
    try {
      const res = await apiFetch('/weakness/recalculate', { method: 'POST' });
      if (res.aiSummary) setAiAdvice(res.aiSummary);
      else if (res.message) setAiAdvice(res.message);
      await loadAllAnalytics(subjectFilter);
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  const handleRefreshChapterRoadmap = async (cp) => {
    if (!cp) return;
    setRefreshingRoadmap(true);
    setError('');
    try {
      await apiFetch('/adaptive/roadmap/refresh', {
        method: 'POST',
        body: JSON.stringify({
          className: cp.className,
          subject: cp.subject,
          chapter: cp.chapter,
        }),
      });
      await loadAllAnalytics(subjectFilter);
    } catch (err) {
      setError(err.message || 'Could not refresh AI roadmap');
    } finally {
      setRefreshingRoadmap(false);
    }
  };

  const handleGeneratePersonalized = async (e) => {
    e.preventDefault();
    setGeneratingPaper(true);
    setError('');
    try {
      const res = await apiFetch('/papers/personalized/generate', {
        method: 'POST',
        body: JSON.stringify(persForm),
      });
      setGeneratedPaper(res.paper);
      await loadAllAnalytics(subjectFilter);
    } catch (err) {
      setError(err.message || 'Failed to generate personalized paper');
    } finally {
      setGeneratingPaper(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading your AI Adaptive Learning &amp; Mastery Dashboard...
      </div>
    );
  }

  const summary = adaptiveData?.summary || {
    overallScore: 0,
    totalQuizzes: 0,
    chaptersTracked: 0,
    chaptersMastered: 0,
    improvingChaptersCount: 0,
    weakTopicsCount: 0,
    strongTopicsCount: 0,
  };
  const chapterProfiles = adaptiveData?.chapterProfiles || [];
  const subjectPerformance = adaptiveData?.subjectPerformance || [];
  const overallSkillBreakdown = adaptiveData?.overallSkillBreakdown || [];
  const weakestTopics = adaptiveData?.weakestTopics || [];
  const strongestTopics = adaptiveData?.strongestTopics || [];
  const quizHistory = adaptiveData?.quizHistory || [];
  const recommendedNextActivities =
    adaptiveData?.recommendedNextActivities || [];

  const availableSubjects = Array.from(
    new Set([
      ...subjectPerformance.map((s) => s.subject),
      ...(weaknessData?.subjectAverages || []).map((s) => s.name),
    ]),
  );

  // Chart data: either Overall Trend or a selected Chapter's Attempt 1 -> 2 -> 3 progression
  const selectedChartChapter =
    chartSelection !== 'ALL'
      ? chapterProfiles.find((cp) => cp.uniqueKey === chartSelection)
      : null;

  const chartSeries = selectedChartChapter
    ? (selectedChartChapter.attemptHistory || []).map((a) => ({
        ...a,
        label: `Attempt ${a.attemptNumber}`,
        subject: selectedChartChapter.subject,
        chapter: selectedChartChapter.chapter,
      }))
    : adaptiveData?.overallTrendChart || [];

  const activeRoadmapChapter =
    chapterProfiles.find((cp) => cp.uniqueKey === selectedChapterKey) ||
    chapterProfiles[0] ||
    null;

  const activeClassObj =
    curriculum.find((c) => c.name === persForm.className) || curriculum[0];
  const subjectBooks = activeClassObj?.books || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Brain className="w-6 h-6 text-indigo-600" />
            AI Weakness Detection &amp; Adaptive Learning Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Personal AI tutor tracking your attempt-by-attempt growth, chapter mastery levels, skill gaps, and study roadmap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {availableSubjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setChartSelection('ALL');
              }}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="All">All Subjects</option>
              {availableSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleRecalculate}
            disabled={scanning}
            className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-semibold px-3.5 py-2 rounded-xl text-xs"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'AI Scanning...' : 'AI Recovery Summary'}
          </button>

          <Link
            href="/quiz?mode=adaptive"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Take Adaptive Quiz
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium print:hidden">
          {error}
        </div>
      )}

      {aiAdvice && (
        <Card className="p-5 bg-indigo-50 border-indigo-200 space-y-1.5 print:hidden">
          <p className="text-xs font-bold text-indigo-950">
            AI Personal Tutor Recovery Plan:
          </p>
          <p className="text-xs text-indigo-900 whitespace-pre-line leading-relaxed">
            {aiAdvice}
          </p>
        </Card>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 print:hidden">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'analytics'
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Learning Analytics &amp; Mastery
        </button>

        <button
          onClick={() => setActiveTab('roadmap')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'roadmap'
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Compass className="w-4 h-4" />
          Personalized Study Roadmap ({chapterProfiles.length})
        </button>

        <button
          onClick={() => setActiveTab('papers')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'papers'
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Personalized Paper Studio
        </button>
      </div>

      {/* ================= TAB 1: ANALYTICS & MASTERY ================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Overall Learning Progress
              </p>
              <p className="text-3xl font-extrabold text-indigo-600">
                {summary.overallScore}%
              </p>
              <ProgressBar
                value={summary.overallScore}
                colorClass={
                  summary.overallScore >= 75
                    ? 'bg-emerald-500'
                    : summary.overallScore >= 60
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                }
              />
            </Card>

            <Card className="p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Chapters Mastered
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {summary.chaptersMastered}
                <span className="text-sm font-semibold text-slate-400">
                  {' '}
                  / {summary.chaptersTracked}
                </span>
              </p>
              <p className="text-[11px] text-slate-500">
                Requires consistent 90%+
              </p>
            </Card>

            <Card className="p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Improving Chapters
              </p>
              <p className="text-3xl font-extrabold text-slate-900">
                {summary.improvingChaptersCount}
              </p>
              <p className="text-[11px] text-emerald-600 font-medium">
                Positive growth trend
              </p>
            </Card>

            <Card className="p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Quizzes Attempted
              </p>
              <p className="text-3xl font-extrabold text-slate-900">
                {summary.totalQuizzes}
              </p>
              <p className="text-[11px] text-slate-500">
                Real database records
              </p>
            </Card>

            <Card className="p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Strong vs Weak Topics
              </p>
              <p className="text-3xl font-extrabold text-slate-900">
                <span className="text-emerald-600">
                  {summary.strongTopicsCount}
                </span>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-rose-600">{summary.weakTopicsCount}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Strong (75%+) / Needs Focus
              </p>
            </Card>
          </div>

          {/* Performance Improvement Graph + Skill Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    Performance Improvement Graph
                  </h2>
                  <p className="text-xs text-slate-500">
                    Compare attempt-over-attempt progress across all quizzes or any specific chapter.
                  </p>
                </div>

                <select
                  value={chartSelection}
                  onChange={(e) => setChartSelection(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                >
                  <option value="ALL">All Quizzes Over Time</option>
                  {chapterProfiles.map((cp) => (
                    <option key={cp.uniqueKey} value={cp.uniqueKey}>
                      {cp.subject} — {cp.chapter} ({cp.attemptsCount} att)
                    </option>
                  ))}
                </select>
              </div>

              <AttemptProgressionChart data={chartSeries} />
            </Card>

            <Card className="p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-rose-600" />
                  Skill-Wise Accuracy
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adaptive AI automatically increases questions in your lowest skill bands.
                </p>
              </div>
              <SkillBreakdownChart skills={overallSkillBreakdown} />
            </Card>
          </div>

          {/* Recommended Next Activities */}
          <Card className="p-6 space-y-4 border-indigo-200 bg-indigo-50/30">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-600" />
              Recommended Next Activities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommendedNextActivities.map((act, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <Badge
                      variant={
                        act.priority === 'High Priority'
                          ? 'danger'
                          : act.priority === 'Next Milestone'
                            ? 'success'
                            : 'primary'
                      }
                    >
                      {act.priority}
                    </Badge>
                    <h3 className="text-sm font-bold text-slate-900">
                      {act.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {act.reason}
                    </p>
                  </div>
                  <Link
                    href={act.href}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    {act.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </Card>

          {/* Chapter-Wise Mastery Levels & Attempt Comparisons */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  Chapter-Wise Mastery Levels &amp; Progression
                </h2>
                <p className="text-xs text-slate-500">
                  0–39% Needs Improvement • 40–59% Beginner • 60–74% Developing • 75–89% Good Understanding • 90–100% Consistent Mastery
                </p>
              </div>
              <Badge variant="neutral">{chapterProfiles.length} Chapters Tracked</Badge>
            </div>

            {chapterProfiles.length === 0 ? (
              <div className="py-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 space-y-2">
                <p className="text-sm font-semibold text-slate-700">
                  No chapter mastery records yet
                </p>
                <p className="text-xs text-slate-500">
                  Attempt your first chapter quiz to start tracking progression, mastery levels, and personalized roadmaps.
                </p>
                <Link
                  href="/quiz?mode=adaptive"
                  className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  Start First Adaptive Quiz
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {chapterProfiles.map((cp) => (
                  <div
                    key={cp.uniqueKey}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-indigo-600 uppercase">
                          {cp.className} • {cp.subject}
                          {cp.chapterNumber ? ` • Ch ${cp.chapterNumber}` : ''}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900">
                          {cp.chapter}
                        </h3>
                      </div>
                      <MasteryBadge level={cp.masteryLevel} />
                    </div>

                    {/* Attempt Progression Trail */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(cp.attemptHistory || []).slice(-4).map((att, idx, arr) => (
                        <div key={idx} className="flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-slate-800">
                            Att {att.attemptNumber}: {att.percentage}%
                          </span>
                          {idx < arr.length - 1 && (
                            <ArrowRight className="w-3 h-3 text-slate-400" />
                          )}
                        </div>
                      ))}
                      <TrendBadge trend={cp.trend} delta={cp.scoreDelta} />
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {cp.masteryNote}
                    </p>

                    {cp.stillWeakTopics?.length > 0 && (
                      <p className="text-[11px] text-rose-700 font-medium">
                        Still Weak: {cp.stillWeakTopics.slice(0, 3).join(', ')}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href={`/quiz?mode=adaptive&className=${encodeURIComponent(
                          cp.className,
                        )}&subject=${encodeURIComponent(
                          cp.subject,
                        )}&chapter=${encodeURIComponent(cp.chapter)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        <Brain className="w-3.5 h-3.5" />
                        Adaptive Quiz
                      </Link>
                      <button
                        onClick={() => {
                          setSelectedChapterKey(cp.uniqueKey);
                          setActiveTab('roadmap');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        View Study Roadmap
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Subject-Wise Performance */}
          {subjectPerformance.length > 0 && (
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-600" />
                Subject-Wise Performance
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectPerformance.map((s) => (
                  <div
                    key={s.subject}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {s.subject}
                      </span>
                      <MasteryBadge level={s.masteryBand} />
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>
                        {s.attempts} Quizzes • {s.chaptersMastered}/
                        {s.chaptersTracked} Chapters Mastered
                      </span>
                      <span className="font-bold text-slate-900">
                        {s.averageScore}%
                      </span>
                    </div>
                    <ProgressBar
                      value={s.averageScore}
                      colorClass={
                        s.averageScore >= 75
                          ? 'bg-emerald-500'
                          : s.averageScore >= 60
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Weakest Topics vs Strongest Topics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Weakest Topics (Priority Focus)
              </h2>
              {weakestTopics.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No weak topics below 75% right now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {weakestTopics.map((wt) => (
                    <div
                      key={wt._id}
                      className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {wt.topic}
                        </p>
                        <p className="text-slate-600 truncate">
                          {wt.subject} • {wt.chapter} ({wt.wrongCount || 0} wrong)
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="danger">{wt.accuracy}%</Badge>
                        <Link
                          href={`/quiz?mode=adaptive&className=${encodeURIComponent(
                            wt.className || 'Class 9',
                          )}&subject=${encodeURIComponent(
                            wt.subject,
                          )}&chapter=${encodeURIComponent(
                            wt.chapter || '',
                          )}&topic=${encodeURIComponent(wt.topic)}`}
                          className="text-[11px] font-bold text-indigo-700 hover:underline"
                        >
                          Practice →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                Strongest Topics (75%+ Accuracy)
              </h2>
              {strongestTopics.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Keep practicing quizzes to build strong topics above 75%.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {strongestTopics.map((st) => (
                    <div
                      key={st._id}
                      className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {st.topic}
                        </p>
                        <p className="text-slate-600 truncate">
                          {st.subject} • {st.chapter} ({st.correctCount || 0}/
                          {st.questionsAttempted || 0} correct)
                        </p>
                      </div>
                      <Badge variant="success">{st.accuracy}%</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Quiz Attempt History */}
          <Card className="p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" />
              Quiz Attempt History ({quizHistory.length})
            </h2>
            {quizHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No quiz attempts recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Date</th>
                      <th className="py-2 pr-3 font-semibold">Subject &amp; Chapter</th>
                      <th className="py-2 pr-3 font-semibold">Mode</th>
                      <th className="py-2 pr-3 font-semibold">Score</th>
                      <th className="py-2 pr-3 font-semibold">Change</th>
                      <th className="py-2 font-semibold">Mastery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quizHistory.map((q) => (
                      <tr key={q.id}>
                        <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                          {new Date(q.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="font-bold text-slate-900">
                            {q.subject} ({q.className})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {q.chapter}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge variant={q.isAdaptive ? 'primary' : 'neutral'}>
                            {q.isAdaptive ? 'Adaptive AI' : 'Standard'}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-slate-900 whitespace-nowrap">
                          {q.percentage}% ({q.correctCount}/{q.totalQuestions})
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          {q.comparisonMeta &&
                          q.comparisonMeta.attemptNumber > 1 ? (
                            <TrendBadge
                              trend={q.comparisonMeta.trend}
                              delta={q.comparisonMeta.scoreDelta}
                            />
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Baseline
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 whitespace-nowrap">
                          {q.comparisonMeta?.masteryLevel ? (
                            <MasteryBadge level={q.comparisonMeta.masteryLevel} />
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ================= TAB 2: PERSONALIZED STUDY ROADMAP ================= */}
      {activeTab === 'roadmap' && (
        <div className="space-y-6">
          {chapterProfiles.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <Compass className="w-10 h-10 text-indigo-500 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                Your Personalized Study Roadmap Will Appear Here
              </h2>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Take your first chapter quiz so Paper Pilot AI can diagnose your weak formulas, numericals, and concepts and build a step-by-step study plan.
              </p>
              <Link
                href="/quiz?mode=adaptive"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Start First Adaptive Quiz
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chapter List Sidebar */}
              <Card className="p-4 space-y-2 h-fit">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2">
                  Select Tracked Chapter
                </p>
                {chapterProfiles.map((cp) => {
                  const isSelected =
                    activeRoadmapChapter?.uniqueKey === cp.uniqueKey;
                  return (
                    <button
                      key={cp.uniqueKey}
                      onClick={() => setSelectedChapterKey(cp.uniqueKey)}
                      className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-500'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-indigo-600">
                          {cp.subject} • {cp.className}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {cp.latestScore}%
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {cp.chapter}
                      </p>
                      <MasteryBadge level={cp.masteryLevel} />
                    </button>
                  );
                })}
              </Card>

              {/* Selected Chapter Roadmap & Progression Detail */}
              {activeRoadmapChapter && (
                <div className="lg:col-span-2 space-y-5">
                  <Card className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <Badge variant="primary">
                            {activeRoadmapChapter.className} •{' '}
                            {activeRoadmapChapter.subject}
                          </Badge>
                          <MasteryBadge
                            level={activeRoadmapChapter.masteryLevel}
                            size="md"
                          />
                          <TrendBadge
                            trend={activeRoadmapChapter.trend}
                            delta={activeRoadmapChapter.scoreDelta}
                          />
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">
                          {activeRoadmapChapter.chapter}
                        </h2>
                        <p className="text-xs text-slate-600 mt-1">
                          {activeRoadmapChapter.masteryNote}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          handleRefreshChapterRoadmap(activeRoadmapChapter)
                        }
                        disabled={refreshingRoadmap}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            refreshingRoadmap ? 'animate-spin' : ''
                          }`}
                        />
                        {refreshingRoadmap
                          ? 'AI Coaching...'
                          : 'AI Tutor Coaching Note'}
                      </button>
                    </div>

                    {activeRoadmapChapter.aiTutorSummary && (
                      <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1">
                        <p className="text-xs font-bold text-indigo-950">
                          Personal AI Tutor Coaching Note:
                        </p>
                        <p className="text-xs text-indigo-900 whitespace-pre-line leading-relaxed">
                          {activeRoadmapChapter.aiTutorSummary}
                        </p>
                      </div>
                    )}

                    {/* Smart Chapter Progression Box */}
                    {activeRoadmapChapter.nextChapterRecommendation && (
                      <div
                        className={`p-4 rounded-xl border ${
                          activeRoadmapChapter.nextChapterRecommendation.ready
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900">
                          Smart Progression:{' '}
                          {
                            activeRoadmapChapter.nextChapterRecommendation
                              .headline
                          }
                        </p>
                        <p className="text-xs text-slate-700 mt-1">
                          {
                            activeRoadmapChapter.nextChapterRecommendation
                              .reason
                          }
                        </p>
                      </div>
                    )}

                    {/* 5-Step Personalized Study Roadmap */}
                    <div className="space-y-3 pt-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        Personalized Step-by-Step Study Roadmap
                      </h3>
                      {(activeRoadmapChapter.studyRoadmap || []).map((rm) => (
                        <div
                          key={rm.step}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            {rm.status === 'completed' ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                {rm.step}. {rm.title}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {rm.description}
                              </p>
                            </div>
                          </div>

                          {rm.lectureUrl ? (
                            <a
                              href={rm.lectureUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0"
                            >
                              {rm.actionLabel}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : rm.targetUrl ? (
                            <Link
                              href={rm.targetUrl}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
                            >
                              {rm.actionLabel}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </Card>

                  {/* Chapter Attempt Progression + Skill Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Attempt Growth Graph
                      </h3>
                      <AttemptProgressionChart
                        data={(activeRoadmapChapter.attemptHistory || []).map(
                          (a) => ({
                            ...a,
                            label: `Att ${a.attemptNumber}`,
                            subject: activeRoadmapChapter.subject,
                            chapter: activeRoadmapChapter.chapter,
                          }),
                        )}
                      />
                    </Card>

                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Chapter Skill Accuracy
                      </h3>
                      <SkillBreakdownChart
                        skills={activeRoadmapChapter.skillStats || []}
                      />
                    </Card>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: PERSONALIZED PAPER STUDIO (PRESERVED) ================= */}
      {activeTab === 'papers' && (
        <div className="space-y-6">
          <Card className="p-6 space-y-5 border-indigo-200 print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  Generate Personalized Question Paper
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Generates a custom board-style paper weighted 60–75% toward your weak topics and calibrated to your learning level.
                </p>
              </div>
              <Link
                href="/past-papers?tab=personalized"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Open Full Paper Studio →
              </Link>
            </div>

            <form onSubmit={handleGeneratePersonalized} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={persForm.className}
                  onChange={(e) => {
                    const nextCls = e.target.value;
                    const nextBooks =
                      curriculum.find((c) => c.name === nextCls)?.books || [];
                    setPersForm({
                      ...persForm,
                      className: nextCls,
                      subjectName: nextBooks[0]?.name || 'Physics',
                    });
                  }}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  {curriculum.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={persForm.boardName}
                  onChange={(e) =>
                    setPersForm({ ...persForm, boardName: e.target.value })
                  }
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  {EDUCATION_BOARDS.map((b) => (
                    <option key={b.id} value={b.short}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={persForm.subjectName}
                  onChange={(e) =>
                    setPersForm({ ...persForm, subjectName: e.target.value })
                  }
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  {subjectBooks.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={persForm.category}
                  onChange={(e) =>
                    setPersForm({ ...persForm, category: e.target.value })
                  }
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  <option value="WEAK_TOPICS_FOCUS">Weak Topics Focus</option>
                  <option value="BOARD_PATTERN">Board Pattern</option>
                  <option value="SHORT_SYLLABUS">Short Syllabus</option>
                  <option value="FULL_BOOK_MOCK">Full Book Mock</option>
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                <label className="flex items-center justify-between text-xs font-bold text-amber-950 cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-amber-700" />
                    Demo / Testing Override (Manually set Score %, Level &amp; Weak Topics)
                  </span>
                  <input
                    type="checkbox"
                    checked={persForm.useManualOverride}
                    onChange={(e) =>
                      setPersForm({
                        ...persForm,
                        useManualOverride: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                {persForm.useManualOverride && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={persForm.manualPerformancePercentage}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setPersForm({
                          ...persForm,
                          manualPerformancePercentage: val,
                          manualLearningLevel:
                            val < 50
                              ? 'Beginner'
                              : val < 80
                                ? 'Intermediate'
                                : 'Advanced',
                        });
                      }}
                      placeholder="Performance %"
                      className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                    />
                    <select
                      value={persForm.manualLearningLevel}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          manualLearningLevel: e.target.value,
                        })
                      }
                      className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                    >
                      <option value="Beginner">Beginner (&lt;50%)</option>
                      <option value="Intermediate">Intermediate (50–79%)</option>
                      <option value="Advanced">Advanced (80%+)</option>
                    </select>
                    <input
                      type="text"
                      value={persForm.manualWeakTopics}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          manualWeakTopics: e.target.value,
                        })
                      }
                      placeholder="Weak topics (comma separated)"
                      className="px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={generatingPaper}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm"
              >
                <Sparkles className="w-4 h-4" />
                {generatingPaper
                  ? 'Generating Personalized Paper...'
                  : 'Generate Personalized Paper Now'}
              </button>
            </form>
          </Card>

          {generatedPaper && (
            <GeneratedPaperView
              paper={generatedPaper}
              onAnalyticsUpdated={() => loadAllAnalytics(subjectFilter)}
            />
          )}
        </div>
      )}
    </div>
  );
}