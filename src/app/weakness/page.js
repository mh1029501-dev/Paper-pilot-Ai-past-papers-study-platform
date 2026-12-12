'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Target,
  Activity,
  Video,
  Sparkles,
  RotateCcw,
  Check,
  Award,
  AlertTriangle,
  Sliders,
  BookOpen,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { EDUCATION_BOARDS } from '@/data/mockdata';
import { Card, Badge, ProgressBar } from '@/components/ui/uikit';
import GeneratedPaperView, {
  LearningLevelBadge,
} from '@/components/GeneratedPaperView';

export default function WeaknessPage() {
  const [data, setData] = useState(null);
  const [curriculum, setCurriculum] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiAdvice, setAiAdvice] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  // Inline Personalized Paper Generator state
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

  const loadWeakness = useCallback(async () => {
    try {
      const [res, curr] = await Promise.all([
        apiFetch('/weakness'),
        apiFetch('/lectures/curriculum').catch(() => ({ classes: [] })),
      ]);
      setData(res);
      setCurriculum(curr?.classes || []);
      if (curr?.activeClassName) {
        setPersForm((p) => ({ ...p, className: curr.activeClassName }));
      }
      if (res?.personalizedPapers?.length > 0) {
        setGeneratedPaper((prev) => prev || res.personalizedPapers[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeakness();
  }, [loadWeakness]);

  const handleRecalculate = async () => {
    setScanning(true);
    setError('');
    try {
      const res = await apiFetch('/weakness/recalculate', { method: 'POST' });
      if (res.aiSummary) setAiAdvice(res.aiSummary);
      else if (res.message) setAiAdvice(res.message);
      await loadWeakness();
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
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
      await loadWeakness();
    } catch (err) {
      setError(err.message || 'Failed to generate personalized paper');
    } finally {
      setGeneratingPaper(false);
    }
  };

  const activeClassObj =
    curriculum.find((c) => c.name === persForm.className) || curriculum[0];
  const subjectBooks = activeClassObj?.books || [];

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Analyzing your quiz performance, learning level &amp; weak areas...
      </div>
    );
  }

  const strongTopics = data?.strongTopics || [];
  const weakTopics = data?.weakTopics || [];
  const prepPlan = data?.targetedPreparationPlan || [];
  const overallPct = data?.overallPerformancePercentage ?? data?.overallReadiness ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-6 h-6 text-rose-600" />
            AI Performance &amp; Weak-Area Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tracks performance percentage, learning level, strong vs weak topics, and builds your targeted study &amp; paper plan.
          </p>
        </div>

        <button
          onClick={handleRecalculate}
          disabled={scanning}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm"
        >
          <RotateCcw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          {scanning ? 'AI Analyzing...' : 'Get AI Recovery Insights'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium print:hidden">
          {error}
        </div>
      )}

      {aiAdvice && (
        <Card className="p-5 bg-indigo-50 border-indigo-100 space-y-1.5 print:hidden">
          <p className="text-xs font-bold text-indigo-950">
            Gemini AI Personalized Recovery Plan:
          </p>
          <p className="text-xs text-indigo-900 whitespace-pre-line leading-relaxed">
            {aiAdvice}
          </p>
        </Card>
      )}

      {/* Top Performance & Learning Level Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Overall Performance</p>
            <LearningLevelBadge level={data?.learningLevel} />
          </div>
          <p className="text-3xl font-bold text-slate-900">{overallPct}%</p>
          <ProgressBar
            value={overallPct}
            colorClass={
              overallPct < 50
                ? 'bg-rose-500'
                : overallPct < 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
            }
          />
          <p className="text-[11px] text-slate-500">
            Based on {data?.totalQuizzes || 0} completed quizzes/tests
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-indigo-700 uppercase">
            Learning Classification
          </p>
          <p className="text-xl font-bold text-slate-900">
            {data?.learningLevel || 'Beginner'}
          </p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Beginner (&lt;50%) • Intermediate (50–79%) • Advanced (80%+)
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-emerald-700 uppercase flex items-center gap-1">
            <Award className="w-3.5 h-3.5" /> Strong Topics ({strongTopics.length})
          </p>
          {strongTopics.length === 0 ? (
            <p className="text-xs text-slate-500">
              Score 80%+ on topics to unlock mastery badges.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-24 overflow-y-auto">
              {strongTopics.slice(0, 4).map((t) => (
                <div key={t._id || t.topic} className="flex justify-between text-xs">
                  <span className="font-medium text-slate-800 truncate pr-2">
                    {t.topic}
                  </span>
                  <span className="font-bold text-emerald-600 shrink-0">
                    {t.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-rose-700 uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Weak Topics ({weakTopics.length})
          </p>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-slate-500">No weak topics flagged yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-24 overflow-y-auto">
              {weakTopics.slice(0, 4).map((t) => (
                <div key={t._id || t.topic} className="flex justify-between text-xs">
                  <span className="font-medium text-slate-800 truncate pr-2">
                    {t.topic}
                  </span>
                  <span className="font-bold text-rose-600 shrink-0">
                    {t.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Strong vs Weak Topics Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" />
            Strong Topics (80%+ Mastery)
          </h2>
          {strongTopics.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No topics at 80%+ accuracy yet. Keep practicing to build strong topic mastery!
            </p>
          ) : (
            <div className="space-y-2.5">
              {strongTopics.map((st) => (
                <div
                  key={st._id}
                  className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{st.topic}</p>
                    <p className="text-slate-600">
                      {st.subject} • {st.chapter} ({st.correctCount || 0}/{st.questionsAttempted || 0} correct)
                    </p>
                  </div>
                  <Badge variant="success">{st.accuracy}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            Weak &amp; Developing Topics (Ranked by Priority)
          </h2>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No weak topics recorded yet. Attempt an AI Quiz to evaluate your topic strengths &amp; gaps.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {weakTopics.map((wt, idx) => (
                <div
                  key={wt._id}
                  className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge variant={wt.accuracy < 50 ? 'danger' : 'warning'}>
                        #{idx + 1} {wt.priorityLabel}
                      </Badge>
                      <span className="font-bold text-slate-900 truncate">
                        {wt.topic}
                      </span>
                    </div>
                    <span className="font-bold text-rose-600 shrink-0">
                      {wt.accuracy}%
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {wt.subject} • {wt.chapter}
                    {wt.wrongCount ? ` • ${wt.wrongCount} wrong answers` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Subject-Wise Performance */}
      {data?.subjectAverages?.length > 0 && (
        <Card className="p-6 space-y-4 print:hidden">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            Subject-Wise Performance
          </h2>
          <div className="space-y-3">
            {data.subjectAverages.map((s) => (
              <div key={s.name} className="space-y-1.5">
                <div className="flex justify-between items-center text-sm font-semibold">
                  <span className="flex items-center gap-2">
                    {s.name}
                    <LearningLevelBadge level={s.learningLevel} />
                  </span>
                  <span>{s.score}%</span>
                </div>
                <ProgressBar
                  value={s.score}
                  colorClass={
                    s.score < 50
                      ? 'bg-rose-500'
                      : s.score >= 80
                        ? 'bg-emerald-600'
                        : 'bg-amber-500'
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Targeted Preparation Plan & Matched Materials */}
      {prepPlan.length > 0 && (
        <div className="space-y-4 print:hidden">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            Targeted Preparation Plan &amp; Matched Study Materials
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prepPlan.map((item) => (
              <Card key={`${item.subject}-${item.topic}`} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-1">
                      <Badge variant="primary">Step {item.step}</Badge>
                      <Badge
                        variant={item.currentAccuracy < 50 ? 'danger' : 'warning'}
                      >
                        {item.priority}
                      </Badge>
                      <Badge variant="neutral">{item.subject}</Badge>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.topic}
                    </h3>
                    <p className="text-[11px] text-slate-500">{item.chapter}</p>
                  </div>
                  <p className="text-base font-bold text-rose-600">
                    {item.currentAccuracy}% → {item.targetAccuracy}%
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <p>{item.actionPlan}</p>
                </div>

                {item.matchedLecture && (
                  <p className="text-[11px] text-indigo-800 bg-indigo-50 px-3 py-2 rounded-lg font-medium">
                    Matched Lecture: {item.matchedLecture.title} ({item.matchedLecture.duration})
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/lectures"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 text-white px-3.5 py-2 rounded-xl"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Watch Matched Lecture
                  </Link>
                  <Link
                    href={`/quiz?className=${encodeURIComponent(
                      item.practiceDrill.className,
                    )}&subject=${encodeURIComponent(
                      item.practiceDrill.subject,
                    )}&chapter=${encodeURIComponent(
                      item.practiceDrill.chapter,
                    )}&topic=${encodeURIComponent(
                      item.practiceDrill.topic,
                    )}&difficulty=${encodeURIComponent(
                      item.practiceDrill.difficulty,
                    )}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 px-3.5 py-2 rounded-xl"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Practice {item.practiceDrill.difficulty} Drill
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Personalized Question Paper Generator */}
      <Card className="p-6 space-y-5 border-indigo-200 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Generate Personalized Question Paper
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Generates a custom paper weighted 60–75% toward your weak topics and calibrated to your learning level.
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
          onAnalyticsUpdated={() => loadWeakness()}
        />
      )}
    </div>
  );
}
