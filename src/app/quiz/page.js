'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Clock,
  Check,
  X,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Target,
  Award,
  Brain,
  BookOpen,
  Compass,
  CheckCircle2,
  Circle,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { EDUCATION_BOARDS } from '@/data/mockdata';
import { Card, Badge } from '@/components/ui/uikit';
import {
  MasteryBadge,
  TrendBadge,
  AttemptProgressionChart,
  SkillBreakdownChart,
} from '@/components/PerformanceCharts';

export default function QuizGeneratorPage() {
  const [curriculum, setCurriculum] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [quizMode, setQuizMode] = useState('adaptive'); // 'adaptive' | 'standard'
  const [adaptiveSubMode, setAdaptiveSubMode] = useState('ADAPTIVE'); // 'ADAPTIVE' | 'FINAL_ASSESSMENT'
  const [className, setClassName] = useState('Class 9');
  const [board, setBoard] = useState('FBISE');
  const [subject, setSubject] = useState('Physics');
  const [chapter, setChapter] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Auto');
  const [questionCount, setQuestionCount] = useState(6);
  const [questionType, setQuestionType] = useState('MCQs');

  // Live chapter adaptive preview
  const [chapterPreview, setChapterPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [step, setStep] = useState('config');
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [questions, setQuestions] = useState([]);
  const [activeBlueprint, setActiveBlueprint] = useState(null);
  const [activeIsAdaptive, setActiveIsAdaptive] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(360);
  const [initialDuration, setInitialDuration] = useState(360);
  const [resultAttempt, setResultAttempt] = useState(null);
  const [resultAdaptive, setResultAdaptive] = useState(null);

  const loadQuizSetup = useCallback(async () => {
    try {
      const [curr, hist] = await Promise.all([
        apiFetch('/lectures/curriculum'),
        apiFetch('/quiz/history'),
      ]);
      const classes = curr.classes || [];
      setCurriculum(classes);
      setHistory(Array.isArray(hist) ? hist : []);
      return classes;
    } catch (err) {
      setError(err.message || 'Failed to load quiz data');
      return [];
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    let urlClass = '';
    let urlSubj = '';
    let urlChap = '';
    let urlTopic = '';
    let urlDiff = '';
    let urlMode = '';

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      urlClass = params.get('className') || '';
      urlSubj = params.get('subject') || '';
      urlChap = params.get('chapter') || '';
      urlTopic = params.get('topic') || '';
      urlDiff = params.get('difficulty') || '';
      urlMode = params.get('mode') || '';

      if (urlClass) setClassName(urlClass);
      if (urlSubj) setSubject(urlSubj);
      if (urlChap) setChapter(urlChap);
      if (urlTopic) setTopic(urlTopic);
      if (urlDiff) setDifficulty(urlDiff);
      if (urlMode === 'standard') {
        setQuizMode('standard');
        setDifficulty(urlDiff || 'Medium');
      } else if (urlMode === 'final') {
        setQuizMode('adaptive');
        setAdaptiveSubMode('FINAL_ASSESSMENT');
        setDifficulty('Hard');
      } else if (urlMode === 'adaptive') {
        setQuizMode('adaptive');
        setAdaptiveSubMode('ADAPTIVE');
      }
    }

    loadQuizSetup().then((classes) => {
      if (!urlChap && classes.length > 0) {
        const clsObj =
          classes.find((c) => c.name === (urlClass || 'Class 9')) || classes[0];
        const bkObj =
          clsObj?.books?.find((b) => b.name === (urlSubj || 'Physics')) ||
          clsObj?.books?.[0];
        if (bkObj?.chapters?.[0]?.title) {
          setChapter(bkObj.chapters[0].title);
        }
      }
    });
  }, [loadQuizSetup]);

  const activeClassObj =
    curriculum.find((c) => c.name === className) || curriculum[0];
  const books = activeClassObj?.books || [];
  const activeBookObj = books.find((b) => b.name === subject) || books[0];
  const chapters = activeBookObj?.chapters || [];
  const activeChapterObj = chapters.find((ch) => ch.title === chapter);
  const topicSuggestions =
    activeChapterObj?.importantTopics?.length > 0
      ? activeChapterObj.importantTopics
      : activeChapterObj?.topics || [];

  // Ensure a valid chapter is selected when switching to Adaptive mode
  useEffect(() => {
    if (
      quizMode === 'adaptive' &&
      (!chapter || chapter === 'All Chapters') &&
      chapters.length > 0
    ) {
      setChapter(chapters[0].title);
    }
  }, [quizMode, chapter, chapters]);

  // Fetch live student adaptive profile for the selected chapter
  useEffect(() => {
    if (!className || !subject || !chapter || chapter === 'All Chapters') {
      setChapterPreview(null);
      return;
    }
    let active = true;
    setLoadingPreview(true);
    apiFetch(
      `/adaptive/chapter-profile?className=${encodeURIComponent(
        className,
      )}&subject=${encodeURIComponent(subject)}&chapter=${encodeURIComponent(
        chapter,
      )}`,
    )
      .then((res) => {
        if (active) setChapterPreview(res);
      })
      .catch(() => {
        if (active) setChapterPreview(null);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [className, subject, chapter]);

  const handleSubmitQuiz = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const timeTakenSeconds = initialDuration - secondsLeft;
      const res = await apiFetch('/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({
          className,
          board,
          subject,
          chapter: chapter || 'All Chapters',
          topic,
          difficulty:
            difficulty === 'Auto'
              ? activeBlueprint?.recommendedDifficulty || 'Medium'
              : difficulty,
          questionType,
          timeTakenSeconds,
          questions,
          answers,
          isAdaptive: activeIsAdaptive,
          adaptiveMode: activeIsAdaptive ? adaptiveSubMode : 'STANDARD',
        }),
      });
      setResultAttempt(res.attempt);
      setResultAdaptive(res.adaptive || null);
      setStep('results');
      await loadQuizSetup();
    } catch (err) {
      setError(err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    initialDuration,
    secondsLeft,
    className,
    board,
    subject,
    chapter,
    topic,
    difficulty,
    activeBlueprint,
    questionType,
    questions,
    answers,
    activeIsAdaptive,
    adaptiveSubMode,
    loadQuizSetup,
  ]);

  useEffect(() => {
    if (step !== 'active') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimeout(() => handleSubmitQuiz(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step, handleSubmitQuiz]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const generateQuiz = async (overrideChapter = null, overrideMode = null) => {
    setError('');
    setGenerating(true);
    const useMode = overrideMode || quizMode;
    const targetChapter = overrideChapter || chapter;

    try {
      let res;
      if (useMode === 'adaptive') {
        if (!targetChapter || targetChapter === 'All Chapters') {
          throw new Error(
            'Please select a specific chapter for Adaptive AI Quiz.',
          );
        }
        res = await apiFetch('/adaptive/quiz/generate', {
          method: 'POST',
          body: JSON.stringify({
            className,
            board,
            subject,
            chapter: targetChapter,
            topic,
            difficulty,
            questionCount,
            adaptiveMode: adaptiveSubMode,
          }),
        });
        setActiveIsAdaptive(true);
        setActiveBlueprint(res.adaptiveBlueprint || null);
        if (overrideChapter) setChapter(overrideChapter);
      } else {
        res = await apiFetch('/quiz/generate', {
          method: 'POST',
          body: JSON.stringify({
            className,
            board,
            subject,
            chapter: targetChapter || 'All Chapters',
            topic,
            difficulty: difficulty === 'Auto' ? 'Medium' : difficulty,
            questionCount,
            questionType,
          }),
        });
        setActiveIsAdaptive(false);
        setActiveBlueprint(null);
      }

      const qs = res.questions || [];
      const totalSecs = qs.length * 60;
      setQuestions(qs);
      setCurrentIdx(0);
      setAnswers({});
      setInitialDuration(totalSecs);
      setSecondsLeft(totalSecs);
      setStep('active');
    } catch (err) {
      setError(err.message || 'Could not generate AI quiz');
    } finally {
      setGenerating(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading Adaptive AI Tutor &amp; Curriculum...
      </div>
    );
  }

  const previewProfile = chapterPreview?.profile || null;
  const previewPlan = chapterPreview?.adaptivePlan || null;
  const comp = resultAdaptive?.comparison || resultAttempt?.comparisonMeta || null;
  const resultSkills =
    resultAdaptive?.skillBreakdown || resultAttempt?.skillBreakdown || [];
  const resultRoadmap = resultAdaptive?.studyRoadmap || [];
  const nextRec =
    resultAdaptive?.nextChapterRecommendation ||
    comp?.nextChapterRecommendation ||
    null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Brain className="w-6 h-6 text-indigo-600" />
            AI Adaptive Quiz System
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Dynamically adjusts difficulty, targets your weak formulas &amp; numericals, avoids repeated questions, and tracks mastery.
          </p>
        </div>

        <Link
          href="/weakness"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold self-start"
        >
          <Target className="w-4 h-4" />
          Learning Analytics &amp; Roadmap
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {step === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <Card className="p-6 space-y-5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuizMode('adaptive');
                    setAdaptiveSubMode('ADAPTIVE');
                    setDifficulty('Auto');
                  }}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    quizMode === 'adaptive'
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <Brain className="w-4 h-4 text-indigo-600" />
                      Adaptive AI Tutor Mode
                    </span>
                    <Badge variant="primary">Smart</Badge>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Focuses on weak skills (formulas, numericals), skips mastered repetition, and auto-scales difficulty.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuizMode('standard');
                    if (difficulty === 'Auto') setDifficulty('Medium');
                  }}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    quizMode === 'standard'
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-slate-700" />
                      Standard Syllabus Quiz
                    </span>
                    <Badge variant="neutral">Custom</Badge>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Practice any chapter or full subject at your own chosen difficulty level.
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Class
                  </label>
                  <select
                    value={className}
                    onChange={(e) => {
                      const nextClass = e.target.value;
                      setClassName(nextClass);
                      const nextClsObj = curriculum.find(
                        (c) => c.name === nextClass,
                      );
                      const nextBook = nextClsObj?.books?.[0];
                      setSubject(nextBook?.name || 'Physics');
                      setChapter(
                        quizMode === 'adaptive'
                          ? nextBook?.chapters?.[0]?.title || ''
                          : 'All Chapters',
                      );
                      setTopic('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    {curriculum.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Education Board
                  </label>
                  <select
                    value={board}
                    onChange={(e) => setBoard(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    {EDUCATION_BOARDS.map((b) => (
                      <option key={b.id} value={b.short}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Book / Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => {
                      const nextSubj = e.target.value;
                      setSubject(nextSubj);
                      const nextBook = books.find((b) => b.name === nextSubj);
                      setChapter(
                        quizMode === 'adaptive'
                          ? nextBook?.chapters?.[0]?.title || ''
                          : 'All Chapters',
                      );
                      setTopic('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    {books.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Chapter {quizMode === 'adaptive' ? '(Required for Adaptive)' : ''}
                  </label>
                  <select
                    value={chapter}
                    onChange={(e) => {
                      setChapter(e.target.value);
                      setTopic('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    {quizMode === 'standard' && (
                      <option value="All Chapters">All Chapters</option>
                    )}
                    {chapters.map((ch) => (
                      <option key={ch.id} value={ch.title}>
                        Ch {ch.number}: {ch.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Extra Topic Focus (Optional)
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Leave blank for automatic weak-topic focus..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  {topicSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {topicSuggestions.slice(0, 6).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTopic(t)}
                          className="text-[11px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full hover:bg-indigo-100"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Number of Questions
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={6}>6 Questions (Recommended)</option>
                    <option value={8}>8 Questions</option>
                    <option value={10}>10 Questions</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Difficulty Calibration
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(quizMode === 'adaptive'
                      ? ['Auto', 'Easy', 'Medium', 'Hard']
                      : ['Easy', 'Medium', 'Hard']
                    ).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        className={`py-2 rounded-xl text-xs font-semibold border ${
                          difficulty === lvl
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {quizMode === 'adaptive' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Adaptive Assessment Type
                    </label>
                    <select
                      value={adaptiveSubMode}
                      onChange={(e) => setAdaptiveSubMode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    >
                      <option value="ADAPTIVE">
                        Targeted Adaptive Practice (Weak Skills Focus)
                      </option>
                      <option value="FINAL_ASSESSMENT">
                        Final Chapter Mastery Assessment (Hard)
                      </option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Question Style
                    </label>
                    <select
                      value={questionType}
                      onChange={(e) => setQuestionType(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    >
                      <option>MCQs</option>
                      <option>Mixed Quiz</option>
                    </select>
                  </div>
                )}
              </div>

              <button
                onClick={() => generateQuiz()}
                disabled={generating}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl text-sm shadow-sm"
              >
                {quizMode === 'adaptive' ? (
                  <Brain className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {generating
                  ? 'Personal AI Tutor Generating Quiz...'
                  : quizMode === 'adaptive'
                    ? 'Generate Adaptive AI Quiz'
                    : 'Generate Standard Quiz'}
              </button>
            </Card>

            {/* Live Chapter Learning Profile & Adaptive Blueprint Preview */}
            {chapter && chapter !== 'All Chapters' && (
              <Card className="p-5 space-y-4 border-indigo-200 bg-gradient-to-br from-white to-indigo-50/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      Live Chapter Intelligence — {subject}: {chapter}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {chapterPreview?.bookTitle || `${className} ${subject} Textbook`}
                      {chapterPreview?.hasTextbookContent
                        ? ' • Grounded in Uploaded Book Content'
                        : ' • Grounded in Curriculum Syllabus'}
                    </p>
                  </div>
                  {loadingPreview ? (
                    <span className="text-xs text-slate-400">Analyzing...</span>
                  ) : previewProfile ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <MasteryBadge level={previewProfile.masteryLevel} />
                      <TrendBadge
                        trend={previewProfile.trend}
                        delta={previewProfile.scoreDelta}
                      />
                    </div>
                  ) : (
                    <Badge variant="neutral">New Chapter • Diagnostic Ready</Badge>
                  )}
                </div>

                {previewProfile && previewProfile.attemptHistory?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      Your Previous Attempts Progression ({previewProfile.attemptsCount} total):
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {previewProfile.attemptHistory.slice(-5).map((att, idx) => (
                        <div
                          key={att.attemptId || idx}
                          className="flex items-center gap-1.5"
                        >
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-800">
                            Attempt {att.attemptNumber}: {att.percentage}%
                          </span>
                          {idx <
                            previewProfile.attemptHistory.slice(-5).length -
                              1 && (
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </div>
                      ))}
                    </div>
                    {previewProfile.masteryNote && (
                      <p className="text-[11px] text-indigo-700 font-medium">
                        {previewProfile.masteryNote}
                      </p>
                    )}
                  </div>
                )}

                {previewProfile?.skillStats?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-800">
                      Detected Skill Profile in This Chapter:
                    </p>
                    <SkillBreakdownChart skills={previewProfile.skillStats} />
                  </div>
                )}

                {previewPlan && (
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 space-y-2">
                    <p className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-indigo-600" />
                      How AI Will Adapt Your Next Quiz:
                    </p>
                    <p className="text-xs text-indigo-900 leading-relaxed">
                      {previewPlan.summary}
                    </p>
                    {previewPlan.avoidedQuestionsCount > 0 && (
                      <p className="text-[11px] text-indigo-700 font-medium">
                        Anti-Repeat Engine: Avoiding {previewPlan.avoidedQuestionsCount} previously attempted questions in this chapter.
                      </p>
                    )}
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Right Column: Quiz History */}
          <Card className="p-5 h-fit space-y-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-600" />
              Recent Quiz History ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No quizzes attempted yet. Start your first Adaptive Quiz to unlock personalized tracking.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                {history.map((h) => {
                  const delta = h.comparisonMeta?.scoreDelta;
                  return (
                    <div
                      key={h._id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-slate-900 truncate">
                          {h.subject} ({h.className})
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {typeof delta === 'number' &&
                            h.comparisonMeta?.attemptNumber > 1 && (
                              <span
                                className={`text-[10px] font-bold ${
                                  delta > 0
                                    ? 'text-emerald-600'
                                    : delta < 0
                                      ? 'text-rose-600'
                                      : 'text-slate-500'
                                }`}
                              >
                                {delta > 0 ? `+${delta}%` : `${delta}%`}
                              </span>
                            )}
                          <Badge
                            variant={
                              h.percentage >= 75
                                ? 'success'
                                : h.percentage >= 50
                                  ? 'warning'
                                  : 'danger'
                            }
                          >
                            {h.percentage}%
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="truncate max-w-[165px]">
                          {h.chapter}
                        </span>
                        {h.isAdaptive && (
                          <span className="text-indigo-600 font-semibold">
                            Adaptive
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ACTIVE QUIZ VIEW */}
      {step === 'active' && questions[currentIdx] && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <Card className="lg:col-span-3 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">
                  Question {currentIdx + 1} / {questions.length}
                </Badge>
                {activeIsAdaptive && (
                  <Badge variant="success">Adaptive AI</Badge>
                )}
                {questions[currentIdx].skillCategory && (
                  <Badge variant="warning">
                    {questions[currentIdx].skillCategory}
                  </Badge>
                )}
                {questions[currentIdx].isAdaptiveFocus && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    Weak-Area Focus
                  </span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-xl">
                <Clock className="w-4 h-4" />
                {formatTime(secondsLeft)}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-600 mb-1">
                {questions[currentIdx].chapter
                  ? `${questions[currentIdx].chapter} • `
                  : ''}
                {questions[currentIdx].topic || chapter} •{' '}
                {questions[currentIdx].difficulty || difficulty}
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {questions[currentIdx].question}
              </h2>
            </div>

            <div className="space-y-3">
              {(questions[currentIdx].options || []).map((opt, idx) => {
                const qKey = questions[currentIdx].id || `q${currentIdx + 1}`;
                const isSelected = answers[qKey] === idx;
                return (
                  <button
                    key={`${qKey}-${idx}`}
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [qKey]: idx }))
                    }
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="font-bold mr-2 text-indigo-600">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitQuiz}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  {submitting ? 'Analyzing Performance...' : 'Submit Quiz'}
                </button>
              )}
            </div>
          </Card>

          <Card className="p-5 h-fit space-y-4">
            <h3 className="font-bold text-sm text-slate-900">
              Question Navigator
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const qKey = q.id || `q${idx + 1}`;
                const answered = answers[qKey] !== undefined;
                return (
                  <button
                    key={qKey}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold border ${
                      idx === currentIdx
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : answered
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            {activeBlueprint?.summary && (
              <div className="p-3 rounded-xl bg-indigo-50 text-[11px] text-indigo-900 leading-relaxed">
                {activeBlueprint.summary}
              </div>
            )}
            <button
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Finish &amp; Submit
            </button>
          </Card>
        </div>
      )}

      {/* RESULTS + PERFORMANCE COMPARISON + ROADMAP VIEW */}
      {step === 'results' && resultAttempt && (
        <div className="space-y-6 max-w-5xl">
          {/* Score + Mastery + Comparison Banner */}
          <Card className="p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    {resultAttempt.className} • {resultAttempt.subject} •{' '}
                    {resultAttempt.chapter}
                  </Badge>
                  {comp?.masteryLevel && (
                    <MasteryBadge level={comp.masteryLevel} size="md" />
                  )}
                  {comp?.trend && (
                    <TrendBadge trend={comp.trend} delta={comp.scoreDelta} />
                  )}
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mt-2">
                  Score: {resultAttempt.correctCount} /{' '}
                  {resultAttempt.totalQuestions} Correct ({resultAttempt.score}/
                  {resultAttempt.totalMarks} Marks)
                </h2>
                {comp?.masteryNote && (
                  <p className="text-xs text-indigo-700 font-medium mt-1">
                    {comp.masteryNote}
                  </p>
                )}
              </div>

              <div className="text-left md:text-right">
                <p className="text-4xl font-extrabold text-indigo-600">
                  {resultAttempt.percentage}%
                </p>
                {comp?.previousScore !== null &&
                  comp?.previousScore !== undefined && (
                    <p className="text-xs font-semibold text-slate-600 mt-0.5">
                      Previous Attempt: {comp.previousScore}% → Now:{' '}
                      {comp.latestScore}%
                    </p>
                  )}
              </div>
            </div>

            {/* Attempt Comparison Insights */}
            {comp && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <p className="text-xs font-bold text-emerald-900">
                    Concepts Improved / Strong
                  </p>
                  {comp.improvedConcepts?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {comp.improvedConcepts.map((c) => (
                        <span
                          key={c}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-emerald-800 border border-emerald-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-800">
                      Complete a second attempt on this chapter to track concept-by-concept improvement.
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                  <p className="text-xs font-bold text-rose-900">
                    Topics Still Needing Focus
                  </p>
                  {comp.stillWeakTopics?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {comp.stillWeakTopics.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-rose-800 border border-rose-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-700 font-medium">
                      Great job! No weak topics remaining below 70% in this chapter.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Smart Chapter Progression Recommendation */}
            {nextRec && (
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  nextRec.ready
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-indigo-600" />
                    Smart Chapter Progression: {nextRec.headline}
                  </p>
                  <p className="text-xs text-slate-700">{nextRec.reason}</p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {nextRec.ready && nextRec.nextChapterTitle ? (
                    <button
                      onClick={() =>
                        generateQuiz(nextRec.nextChapterTitle, 'adaptive')
                      }
                      disabled={generating}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Start Ch {nextRec.nextChapterNumber} Quiz
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => generateQuiz(resultAttempt.chapter, 'adaptive')}
                      disabled={generating}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      <Brain className="w-3.5 h-3.5" />
                      Take Targeted Adaptive Quiz
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => generateQuiz(resultAttempt.chapter, 'adaptive')}
                disabled={generating}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                <Brain className="w-3.5 h-3.5" />
                {generating ? 'Generating...' : 'Next Adaptive Quiz (This Chapter)'}
              </button>
              <button
                onClick={() => setStep('config')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Change Chapter / Settings
              </button>
              <Link
                href="/weakness"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold"
              >
                <Target className="w-3.5 h-3.5" />
                Full Learning Dashboard
              </Link>
            </div>
          </Card>

          {/* Charts Row: Attempt Progression + Skill Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Chapter Attempt Comparison ({resultAttempt.chapter})
              </h3>
              <AttemptProgressionChart
                data={(comp?.attemptHistory || []).map((a) => ({
                  ...a,
                  label: `Attempt ${a.attemptNumber}`,
                }))}
              />
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Skill Breakdown (This Attempt)
              </h3>
              <SkillBreakdownChart skills={resultSkills} />
            </Card>
          </div>

          {/* Auto-Updated Personalized Study Roadmap */}
          {resultRoadmap.length > 0 && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Updated Personalized Study Roadmap — {resultAttempt.subject}:{' '}
                  {resultAttempt.chapter}
                </h3>
                <Badge variant="primary">Auto-Updated</Badge>
              </div>
              <div className="space-y-2.5">
                {resultRoadmap.map((rm) => (
                  <div
                    key={rm.step}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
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
          )}

          {/* Detailed Question Review */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Detailed Question Review &amp; Tutor Explanations
            </h3>
            {(resultAttempt.questions || []).map((q, idx) => (
              <Card key={idx} className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-1">
                      {q.skillCategory && (
                        <Badge variant="neutral">{q.skillCategory}</Badge>
                      )}
                      {q.topic && <Badge variant="primary">{q.topic}</Badge>}
                    </div>
                    <h4 className="font-semibold text-sm text-slate-900">
                      {idx + 1}. {q.question}
                    </h4>
                  </div>
                  {q.isCorrect ? (
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <X className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  Your Answer:{' '}
                  <span
                    className={`font-semibold ${
                      q.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {q.userSelectedIndex !== null &&
                    q.userSelectedIndex !== undefined
                      ? q.options[q.userSelectedIndex]
                      : 'Not Attempted'}
                  </span>
                </p>
                {!q.isCorrect && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Correct Answer: {q.options[q.correctIndex]}
                  </p>
                )}
                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">
                    Tutor Explanation:{' '}
                  </span>
                  {q.explanation}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}