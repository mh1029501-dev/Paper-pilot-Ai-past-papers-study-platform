'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Award,
  TrendingUp,
  RotateCcw,
  RefreshCw,
  Eye,
  Play,
  CheckSquare,
  Square,
  Send,
  Loader2,
  ExternalLink,
  X,
  FileText,
  Layers,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge, ProgressBar, Modal } from '@/components/ui/uikit';
import ChapterPdfViewer from '@/components/ChapterPdfViewer';

function extractYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    const listId = parsed.searchParams.get('list');
    const videoId =
      parsed.searchParams.get('v') ||
      (parsed.hostname.includes('youtu.be')
        ? parsed.pathname.replace(/^\//, '').split('/')[0]
        : '') ||
      (parsed.pathname.startsWith('/embed/')
        ? parsed.pathname.split('/')[2]
        : '');

    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}${listId ? `?list=${listId}` : ''}`;
    }
    if (listId) {
      return `https://www.youtube.com/embed/videoseries?list=${listId}`;
    }
  } catch {
    return '';
  }
  return '';
}

const DIFFICULTY_OPTIONS = [
  {
    id: 'Easy',
    label: 'Easy',
    desc: 'Basic definitions, units & fundamental textbook concepts',
    color: 'emerald',
  },
  {
    id: 'Medium',
    label: 'Medium',
    desc: 'Conceptual understanding, formulas & standard numericals',
    color: 'indigo',
  },
  {
    id: 'Hard',
    label: 'Hard',
    desc: 'Challenging numericals, reasoning & multi-topic application',
    color: 'rose',
  },
];

const QUESTION_COUNTS = [5, 10, 15, 20];

export default function ClassicAiQuizGeneratorPage() {
  // Catalog & Selection State
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('Class 9');
  const [selectedBookId, setSelectedBookId] = useState('');

  // Chapters & Chapter Details
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [activeBookMeta, setActiveBookMeta] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState('');

  const [chapterDetailLoading, setChapterDetailLoading] = useState(false);
  const [chapterDetail, setChapterDetail] = useState(null);

  // PDF Viewer visibility & jump control
  const [showPdfViewer, setShowPdfViewer] = useState(true);
  const [jumpToPage, setJumpToPage] = useState(null);

  // Topics & Custom Prompt Config
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(10);

  // Generation & Error / Out-of-chapter State
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [topicNotFoundInfo, setTopicNotFoundInfo] = useState(null);

  // Active Quiz Session
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Results & Review State
  const [quizResult, setQuizResult] = useState(null);
  const [showReviewAnswers, setShowReviewAnswers] = useState(false);

  // History & Video Modal
  const [history, setHistory] = useState([]);
  const [historyReviewAttempt, setHistoryReviewAttempt] = useState(null);
  const [activeLectureModal, setActiveLectureModal] = useState(null);

  // 1. Load uploaded textbook catalog & quiz history on mount
  const loadCatalogAndHistory = async () => {
    setCatalogLoading(true);
    try {
      const [catRes, histRes] = await Promise.all([
        apiFetch('/textbook-quiz/catalog'),
        apiFetch('/textbook-quiz/history'),
      ]);

      const clsList = catRes.classes || [];
      setClasses(clsList);
      setHistory(histRes.attempts || []);

      // Prioritize Class 9 (or default student class if it has books)
      const preferred =
        clsList.find((c) => c.className === 'Class 9' && c.subjects?.length > 0) ||
        clsList.find(
          (c) => c.className === catRes.defaultClassName && c.subjects?.length > 0,
        ) ||
        clsList.find((c) => c.subjects?.length > 0) ||
        clsList[0];

      if (preferred) {
        setSelectedClass(preferred.className);
        // Prefer Physics if uploaded in Class 9, otherwise first uploaded subject
        const physicsSubj = preferred.subjects?.find(
          (s) => s.subjectName.toLowerCase() === 'physics',
        );
        const initialSubj = physicsSubj || preferred.subjects?.[0];
        if (initialSubj) {
          setSelectedBookId(initialSubj.bookId);
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load uploaded textbooks.');
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    loadCatalogAndHistory();
  }, []);

  const currentClassObj = useMemo(
    () => classes.find((c) => c.className === selectedClass) || null,
    [classes, selectedClass],
  );

  const availableSubjects = useMemo(
    () => currentClassObj?.subjects || [],
    [currentClassObj],
  );

  // When class changes, automatically pick first uploaded subject for that class
  const handleSelectClass = (clsName) => {
    setSelectedClass(clsName);
    setSelectedChapterId('');
    setChapterDetail(null);
    setChapters([]);
    setSelectedTopicIds([]);
    setTopicNotFoundInfo(null);
    setErrorMsg('');

    const clsObj = classes.find((c) => c.className === clsName);
    const firstSubj = clsObj?.subjects?.[0];
    setSelectedBookId(firstSubj ? firstSubj.bookId : '');
  };

  // 2. Load chapters when selectedBookId changes
  useEffect(() => {
    if (!selectedBookId) {
      setChapters([]);
      setActiveBookMeta(null);
      setSelectedChapterId('');
      setChapterDetail(null);
      return;
    }

    let active = true;
    async function fetchBookChapters() {
      setChaptersLoading(true);
      setErrorMsg('');
      setTopicNotFoundInfo(null);
      try {
        const res = await apiFetch(
          `/textbook-quiz/books/${encodeURIComponent(selectedBookId)}/chapters`,
        );
        if (!active) return;
        setActiveBookMeta(res.book || null);
        const chList = res.chapters || [];
        setChapters(chList);
        if (chList.length > 0) {
          setSelectedChapterId(chList[0].id);
        } else {
          setSelectedChapterId('');
          setChapterDetail(null);
        }
      } catch (err) {
        if (active) setErrorMsg(err.message || 'Failed to load textbook chapters.');
      } finally {
        if (active) setChaptersLoading(false);
      }
    }

    fetchBookChapters();
    return () => {
      active = false;
    };
  }, [selectedBookId]);

  // 3. Load chapter details + extracted topics when selectedChapterId changes
  useEffect(() => {
    if (!selectedBookId || !selectedChapterId) {
      setChapterDetail(null);
      setSelectedTopicIds([]);
      return;
    }

    let active = true;
    async function fetchDetail() {
      setChapterDetailLoading(true);
      setTopicNotFoundInfo(null);
      setErrorMsg('');
      try {
        const res = await apiFetch(
          `/textbook-quiz/books/${encodeURIComponent(selectedBookId)}/chapters/${encodeURIComponent(selectedChapterId)}`,
        );
        if (!active) return;
        setChapterDetail(res);
        setSelectedTopicIds([]);
        setCustomPrompt('');
      } catch (err) {
        if (active) setErrorMsg(err.message || 'Failed to load chapter topics.');
      } finally {
        if (active) setChapterDetailLoading(false);
      }
    }

    fetchDetail();
    return () => {
      active = false;
    };
  }, [selectedBookId, selectedChapterId]);

  // Live quiz timer
  useEffect(() => {
    if (!activeQuiz || quizResult) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeQuiz, quizResult]);

  const topics = chapterDetail?.topics || [];

  const toggleTopic = (id) => {
    setTopicNotFoundInfo(null);
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectAllTopics = () => {
    setTopicNotFoundInfo(null);
    setSelectedTopicIds(topics.map((t) => t.id));
  };

  const clearTopicSelection = () => {
    setSelectedTopicIds([]);
  };

  const handleJumpToPdfPage = (pageNum) => {
    setShowPdfViewer(true);
    setJumpToPage({ page: Number(pageNum), ts: Date.now() });
  };

  // Dynamic prompt suggestions strictly using real extracted chapter topics
  const promptSuggestions = useMemo(() => {
    if (!chapterDetail?.chapter || topics.length === 0) return [];
    const chNum = chapterDetail.chapter.number;
    const list = [];
    if (topics[0]) {
      list.push(`Generate a quiz from ${topics[0].topicName}.`);
    }
    if (topics[0] && topics[1]) {
      list.push(
        `Generate a quiz from ${topics[0].topicName} and ${topics[1].topicName}.`,
      );
    }
    if (topics[1]) {
      list.push(`Give me numerical and formula questions from ${topics[1].topicName}.`);
    }
    list.push(`Generate a quiz from all topics in Chapter ${chNum}.`);
    list.push(`Test my understanding of the exercises in Chapter ${chNum}.`);
    return list.slice(0, 4);
  }, [chapterDetail, topics]);

  // 4. Generate Textbook-Grounded Classic AI Quiz
  const handleGenerateQuiz = async (overrideOpts = null) => {
    if (!selectedBookId || !selectedChapterId) {
      setErrorMsg('Please select an uploaded textbook and chapter first.');
      return;
    }

    const useTopicIds = overrideOpts?.selectedTopicIds ?? selectedTopicIds;
    const usePrompt = overrideOpts?.customPrompt ?? customPrompt;
    const useDifficulty = overrideOpts?.difficulty ?? difficulty;
    const useCount = overrideOpts?.questionCount ?? questionCount;

    setGenerating(true);
    setErrorMsg('');
    setTopicNotFoundInfo(null);

    try {
      const res = await apiFetch('/textbook-quiz/generate', {
        method: 'POST',
        body: JSON.stringify({
          bookId: selectedBookId,
          chapterId: selectedChapterId,
          selectedTopicIds: useTopicIds,
          selectAllTopics:
            useTopicIds.length === topics.length && topics.length > 0,
          customPrompt: usePrompt,
          difficulty: useDifficulty,
          questionCount: useCount,
        }),
      });

      if (res.topicNotFound) {
        setTopicNotFoundInfo({
          message: res.message,
          suggestedTopics: res.suggestedTopics || [],
        });
        return;
      }

      if (res.insufficientMaterial || !res.ok || !res.quiz) {
        setErrorMsg(
          res.message || 'Not enough textbook content found for this request.',
        );
        return;
      }

      setActiveQuiz(res.quiz);
      setCurrentQIndex(0);
      setAnswers({});
      setElapsedSeconds(0);
      setQuizResult(null);
      setShowReviewAnswers(false);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to generate textbook quiz.');
    } finally {
      setGenerating(false);
    }
  };

  // 5. Submit Quiz for Backend Scoring & Performance Analysis
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await apiFetch('/textbook-quiz/submit', {
        method: 'POST',
        body: JSON.stringify({
          bookId: activeQuiz.bookId,
          chapterId: activeQuiz.chapterId,
          className: activeQuiz.className,
          subject: activeQuiz.subject,
          chapterNumber: activeQuiz.chapterNumber,
          chapter: activeQuiz.chapter,
          customPrompt: activeQuiz.customPrompt,
          difficulty: activeQuiz.difficulty,
          questions: activeQuiz.questions,
          answers,
          timeTakenSeconds: elapsedSeconds,
        }),
      });

      setQuizResult(res.result);
      // Refresh quiz history silently
      const histRes = await apiFetch('/textbook-quiz/history').catch(() => null);
      if (histRes?.attempts) setHistory(histRes.attempts);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetakeSameQuiz = () => {
    if (!activeQuiz) return;
    setAnswers({});
    setCurrentQIndex(0);
    setElapsedSeconds(0);
    setQuizResult(null);
    setShowReviewAnswers(false);
  };

  const handlePracticeWeakTopicsAgain = () => {
    if (!quizResult) return;
    const weakNames = [
      ...(quizResult.weakTopics || []),
      ...(quizResult.needsImprovementTopics || []),
    ];
    const matchedIds = topics
      .filter((t) =>
        weakNames.some(
          (w) => w.toLowerCase() === t.topicName.toLowerCase(),
        ),
      )
      .map((t) => t.id);

    const promptText =
      weakNames.length > 0
        ? `Generate a fresh practice quiz focusing on: ${weakNames.join(', ')}`
        : customPrompt;

    setSelectedTopicIds(matchedIds);
    setCustomPrompt(promptText);
    setActiveQuiz(null);
    setQuizResult(null);
    handleGenerateQuiz({
      selectedTopicIds: matchedIds,
      customPrompt: promptText,
    });
  };

  const handleBackToTextbook = (jumpPageNum = null) => {
    setActiveQuiz(null);
    setQuizResult(null);
    setShowReviewAnswers(false);
    if (jumpPageNum) {
      setTimeout(() => handleJumpToPdfPage(jumpPageNum), 150);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ============================================================================
  // VIEW 1: ACTIVE QUIZ TAKING INTERFACE
  // ============================================================================
  if (activeQuiz && !quizResult) {
    const qs = activeQuiz.questions || [];
    const currentQ = qs[currentQIndex];
    const answeredCount = Object.keys(answers).filter(
      (k) => answers[k] !== null && answers[k] !== undefined,
    ).length;
    const unansweredCount = qs.length - answeredCount;
    const progressPct = Math.round((answeredCount / Math.max(1, qs.length)) * 100);

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        {/* Quiz Top Status Header */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="primary">Classic AI Quiz</Badge>
                <Badge variant="neutral">
                  {activeQuiz.className} • {activeQuiz.subject}
                </Badge>
                <Badge
                  variant={
                    activeQuiz.difficulty === 'Hard'
                      ? 'danger'
                      : activeQuiz.difficulty === 'Easy'
                      ? 'success'
                      : 'warning'
                  }
                >
                  {activeQuiz.difficulty}
                </Badge>
              </div>
              <h1 className="text-lg font-bold text-slate-900">
                Chapter {activeQuiz.chapterNumber}: {activeQuiz.chapter}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Grounded in uploaded textbook: {activeQuiz.bookTitle}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-600" />
                {formatTimer(elapsedSeconds)}
              </div>
              <button
                type="button"
                onClick={() => handleBackToTextbook()}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Exit Quiz
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span>
                Answered: {answeredCount} / {qs.length} ({unansweredCount} remaining)
              </span>
              <span className="text-indigo-600">{progressPct}%</span>
            </div>
            <ProgressBar value={progressPct} />
          </div>
        </Card>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Question Palette */}
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Question Navigation
          </p>
          <div className="flex flex-wrap gap-2">
            {qs.map((q, idx) => {
              const isAnswered =
                answers[idx] !== undefined && answers[idx] !== null;
              const isCurrent = idx === currentQIndex;
              return (
                <button
                  key={q.id || idx}
                  type="button"
                  onClick={() => setCurrentQIndex(idx)}
                  className={`w-9 h-9 rounded-xl text-xs font-bold border transition-all ${
                    isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm scale-105'
                      : isAnswered
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Active Question Card */}
        {currentQ && (
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-600">
                Question {currentQIndex + 1} of {qs.length}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                  Topic: {currentQ.topic}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  Textbook PDF p.{currentQ.sourcePdfPage}
                </span>
              </div>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
              {currentQ.question}
            </h2>

            <div className="space-y-3">
              {(currentQ.options || []).map((opt, optIdx) => {
                const isSelected = answers[currentQIndex] === optIdx;
                const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQIndex]: optIdx }))
                    }
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-sm font-medium text-slate-800 pt-0.5">
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Prev / Next / Submit */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <div className="flex items-center gap-2">
                {currentQIndex < qs.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentQIndex((i) => Math.min(qs.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    Next Question
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing Performance...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Submit Quiz ({answeredCount}/{qs.length})
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: RESULTS, PERFORMANCE ANALYSIS, RECORDED LECTURES & IMPROVEMENT TRACKER
  // ============================================================================
  if (activeQuiz && quizResult) {
    const {
      totalQuestions,
      correctCount,
      incorrectCount,
      unansweredCount,
      obtainedMarks,
      totalMarks,
      percentage,
      topicBreakdown = [],
      aiFeedback,
      recommendedLectures = [],
      previousScore,
      improvementDelta,
      evaluatedQuestions = [],
    } = quizResult;

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Top Score Summary Banner */}
        <Card className="p-6 bg-gradient-to-br from-indigo-600 to-violet-700 text-white border-0">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <Award className="w-4 h-4" />
                Quiz Performance Analysis
              </div>
              <h1 className="text-2xl font-bold">
                Chapter {activeQuiz.chapterNumber}: {activeQuiz.chapter}
              </h1>
              <p className="text-xs text-indigo-100">
                {activeQuiz.className} • {activeQuiz.subject} • {activeQuiz.difficulty} Difficulty • {activeQuiz.bookTitle}
              </p>
            </div>

            <div className="flex items-center gap-5 bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
              <div className="text-center">
                <p className="text-4xl font-extrabold">{percentage}%</p>
                <p className="text-[11px] text-indigo-100 font-medium">
                  {obtainedMarks} / {totalMarks} Marks
                </p>
              </div>
              {previousScore !== null && improvementDelta !== null && (
                <div className="pl-4 border-l border-white/20 space-y-1">
                  <p className="text-[11px] text-indigo-100">
                    Previous Score: <strong className="text-white">{previousScore}%</strong>
                  </p>
                  <p className="text-xs font-bold flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    {improvementDelta > 0
                      ? `+${improvementDelta}% Improvement!`
                      : improvementDelta < 0
                      ? `${improvementDelta}% vs Previous`
                      : 'Same as Previous'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 4 Metric Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="p-3 rounded-xl bg-white/10">
              <p className="text-[11px] text-indigo-100">Total Questions</p>
              <p className="text-lg font-bold">{totalQuestions}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/25">
              <p className="text-[11px] text-emerald-100">Correct Answers</p>
              <p className="text-lg font-bold">{correctCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-rose-500/25">
              <p className="text-[11px] text-rose-100">Incorrect Answers</p>
              <p className="text-lg font-bold">{incorrectCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/25">
              <p className="text-[11px] text-amber-100">Unanswered</p>
              <p className="text-lg font-bold">{unansweredCount}</p>
            </div>
          </div>
        </Card>

        {/* AI Tutor Feedback */}
        {aiFeedback && (
          <Card className="p-5 border-indigo-200 bg-indigo-50/50">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  AI Educational Feedback
                </h2>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                  {aiFeedback}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Topic-Wise Performance Breakdown */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Topic-Wise Performance Breakdown
            </h2>
            <span className="text-xs text-slate-500">
              Calculated strictly from your answers
            </span>
          </div>

          <div className="space-y-3">
            {topicBreakdown.map((tb) => {
              const badgeColor =
                tb.status === 'Strong'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : tb.status === 'Needs Improvement'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';
              const barColor =
                tb.status === 'Strong'
                  ? 'bg-emerald-500'
                  : tb.status === 'Needs Improvement'
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
              return (
                <div
                  key={tb.topic}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {tb.topic}
                      </p>
                      <p className="text-xs text-slate-500">
                        {tb.correct} correct • {tb.incorrect} incorrect •{' '}
                        {tb.unanswered} unanswered (out of {tb.total})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {tb.accuracy}%
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeColor}`}
                      >
                        {tb.status}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${tb.accuracy}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Recommended Recorded Lectures (From Existing Admin Panel DB) */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Play className="w-5 h-5 text-rose-600" />
                Recommended Recorded Lectures
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Matched directly from Admin Panel recorded lectures for your weak topics in {activeQuiz.className} {activeQuiz.subject}
              </p>
            </div>
            <Link
              href="/lectures"
              className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
            >
              Open Recorded Lectures
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recommendedLectures.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              {percentage >= 80
                ? 'Great score! You have mastered these topics well. You can still browse all lectures in the Recorded Lectures section.'
                : `No matching recorded lecture has been uploaded yet for ${activeQuiz.className} ${activeQuiz.subject} — ${activeQuiz.chapter} in the Admin Panel.`}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {recommendedLectures.map((lec) => (
                <div
                  key={lec.id || lec.youtubeUrl}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">
                        {lec.linkType === 'complete_playlist'
                          ? 'Complete Subject Playlist'
                          : 'Chapter Lecture'}
                      </span>
                      {lec.matchedTopic && (
                        <span className="text-[11px] font-medium text-slate-500 truncate">
                          Topic: {lec.matchedTopic}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {lec.title}
                    </h3>
                    {lec.chapterName && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lec.chapterName}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveLectureModal(lec)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Watch Lecture
                    </button>
                    <Link
                      href="/lectures"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      All Lectures
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Action Buttons: Practice Again / Fresh Quiz / Retake / Review */}
        <div className="flex flex-wrap items-center gap-3">
          {(quizResult.weakTopics?.length > 0 ||
            quizResult.needsImprovementTopics?.length > 0) && (
            <button
              type="button"
              onClick={handlePracticeWeakTopicsAgain}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Practice Weak Topics Again (Fresh Quiz)
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setActiveQuiz(null);
              setQuizResult(null);
              handleGenerateQuiz();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4" />
            Generate New Quiz
          </button>
          <button
            type="button"
            onClick={handleRetakeSameQuiz}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-4 h-4" />
            Retake Quiz
          </button>
          <button
            type="button"
            onClick={() => setShowReviewAnswers((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700"
          >
            <Eye className="w-4 h-4" />
            {showReviewAnswers ? 'Hide Answer Review' : 'Review Answers'}
          </button>
          <button
            type="button"
            onClick={() => handleBackToTextbook()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <BookOpen className="w-4 h-4" />
            Back to Textbook Chapter
          </button>
        </div>

        {/* Detailed Answer Review */}
        {showReviewAnswers && (
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Answer Review & Original Textbook Page References
            </h3>
            <div className="space-y-4">
              {evaluatedQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border ${
                    q.isCorrect
                      ? 'bg-emerald-50/40 border-emerald-200'
                      : 'bg-rose-50/40 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-slate-700">
                      Q{idx + 1}. {q.topic}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBackToTextbook(q.sourcePdfPage)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                      >
                        Read PDF p.{q.sourcePdfPage}
                      </button>
                      {q.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                          <XCircle className="w-4 h-4" />{' '}
                          {q.isUnanswered ? 'Unanswered' : 'Incorrect'}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-900 mb-3">
                    {q.question}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {(q.options || []).map((opt, oi) => {
                      const isCorrectOpt = oi === Number(q.correctIndex);
                      const isStudentOpt = oi === q.selectedIndex;
                      return (
                        <div
                          key={oi}
                          className={`px-3 py-2 rounded-lg text-xs border ${
                            isCorrectOpt
                              ? 'bg-emerald-100 border-emerald-400 font-bold text-emerald-900'
                              : isStudentOpt && !isCorrectOpt
                              ? 'bg-rose-100 border-rose-400 font-semibold text-rose-900'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          {['A', 'B', 'C', 'D'][oi]}. {opt}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-700 bg-white/80 p-3 rounded-lg border border-slate-200">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Embedded Recorded Lecture Player Modal */}
        <Modal
          open={Boolean(activeLectureModal)}
          onClose={() => setActiveLectureModal(null)}
          title={activeLectureModal?.title || 'Watch Recorded Lecture'}
        >
          {activeLectureModal && (
            <div className="space-y-4">
              {extractYouTubeEmbedUrl(activeLectureModal.youtubeUrl) ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  <iframe
                    src={extractYouTubeEmbedUrl(activeLectureModal.youtubeUrl)}
                    title={activeLectureModal.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-600 bg-slate-50 rounded-xl">
                  Unable to embed this URL directly. Open it on YouTube below.
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Recommended for: <strong>{activeLectureModal.matchedTopic || activeQuiz.chapter}</strong>
                </span>
                <a
                  href={activeLectureModal.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  Open on YouTube
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // ============================================================================
  // VIEW 3: MAIN CLASSIC AI QUIZ GENERATOR + ORIGINAL TEXTBOOK READER
  // ============================================================================
  return (
    <div className="space-y-6">
      {/* Header — Single Classic AI Quiz Generator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            Original Textbook RAG Engine
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Classic AI Quiz Generator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Read your actual uploaded textbook chapter page-by-page, pick topics or write a custom prompt, and generate grounded MCQs.
          </p>
        </div>

        <Link
          href="/weakness"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-indigo-700 self-start sm:self-auto shadow-sm"
        >
          <TrendingUp className="w-4 h-4" />
          Performance Analytics
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT / MAIN COLUMN (9 cols) */}
        <div className="xl:col-span-9 space-y-6">
          {/* STEP 1 & 2: Class, Uploaded Subject & Extracted Chapter Selector */}
          <Card className="p-5 sm:p-6 space-y-5">
            {catalogLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                Loading uploaded textbooks...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Class Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      1. Select Class
                    </label>
                    <select
                      value={selectedClass}
                      onChange={(e) => handleSelectClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {classes.map((c) => (
                        <option key={c.classId} value={c.className}>
                          {c.className} ({c.subjects.length} uploaded book
                          {c.subjects.length === 1 ? '' : 's'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Subject Selection (Uploaded Books Only!) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      2. Uploaded Textbook Subject
                    </label>
                    {availableSubjects.length === 0 ? (
                      <div className="px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-xs font-medium text-amber-800">
                        No textbook uploaded for {selectedClass} yet.
                      </div>
                    ) : (
                      <select
                        value={selectedBookId}
                        onChange={(e) => setSelectedBookId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {availableSubjects.map((s) => (
                          <option key={s.bookId} value={s.bookId}>
                            {s.subjectName} — {s.bookTitle}
                            {s.isReadyForQuiz ? ' ✓' : ' (Processing Needed)'}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Chapter Selection (Real Extracted Chapters) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      3. Select Textbook Chapter
                    </label>
                    {chaptersLoading ? (
                      <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Loading chapters...
                      </div>
                    ) : chapters.length === 0 ? (
                      <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
                        {selectedBookId
                          ? 'Awaiting Admin AI processing...'
                          : 'Select an uploaded subject first'}
                      </div>
                    ) : (
                      <select
                        value={selectedChapterId}
                        onChange={(e) => setSelectedChapterId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            Ch {ch.number}: {ch.title} ({ch.totalChapterPages}{' '}
                            pages)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Book Not Processed Yet Notice */}
                {activeBookMeta && !activeBookMeta.isReadyForQuiz && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-amber-900">
                        Textbook AI Processing Status: {activeBookMeta.processingStatus} ({activeBookMeta.processingProgress || 0}%)
                      </p>
                      <p className="text-xs text-amber-800">
                        {activeBookMeta.processingMessage ||
                          'Admin needs to run "Process Textbook with AI" in Admin Panel → Books Management so all chapters, page ranges, topics, and embeddings are extracted before quiz generation.'}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>

          {/* STEP 3: ORIGINAL TEXTBOOK CHAPTER PDF VIEWER */}
          {chapterDetailLoading ? (
            <Card className="p-10 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
              <p className="text-xs font-semibold">
                Loading chapter pages & extracted topics...
              </p>
            </Card>
          ) : (
            chapterDetail?.chapter && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      Original Textbook Chapter Reader
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowPdfViewer((v) => !v)}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      {showPdfViewer ? 'Collapse PDF Reader' : 'Expand PDF Reader'}
                    </button>
                  </div>

                  {showPdfViewer && (
                    <ChapterPdfViewer
                      bookId={chapterDetail.book.id}
                      bookTitle={chapterDetail.book.title}
                      chapterNumber={chapterDetail.chapter.number}
                      chapterTitle={chapterDetail.chapter.title}
                      startPdfPage={chapterDetail.chapter.startPdfPage}
                      endPdfPage={chapterDetail.chapter.endPdfPage}
                      printedStartPage={chapterDetail.chapter.printedStartPage}
                      printedEndPage={chapterDetail.chapter.printedEndPage}
                      jumpToPage={jumpToPage}
                    />
                  )}
                </div>

                {/* STEP 4: EXTRACTED CHAPTER TOPICS & SUBTOPICS */}
                <Card className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        Extracted Chapter Topics ({topics.length})
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Select one, multiple, or all topics from Chapter{' '}
                        {chapterDetail.chapter.number} — or jump directly to any topic&apos;s original textbook page.
                      </p>
                    </div>

                    {topics.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={selectAllTopics}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                        >
                          Select All Topics
                        </button>
                        {selectedTopicIds.length > 0 && (
                          <button
                            type="button"
                            onClick={clearTopicSelection}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold"
                          >
                            Clear ({selectedTopicIds.length})
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {topics.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      Topics have not been extracted for this chapter yet. Complete textbook processing from the Admin Panel.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {topics.map((topic) => {
                        const isSelected = selectedTopicIds.includes(topic.id);
                        return (
                          <div
                            key={topic.id}
                            onClick={() => toggleTopic(topic.id)}
                            className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-50/60 shadow-sm'
                                : 'border-slate-200 bg-white hover:border-indigo-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                                    {topic.topicName}
                                  </p>
                                  {topic.subtopics?.length > 0 && (
                                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                                      {topic.subtopics.join(' • ')}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    {topic.definitionsCount > 0 && (
                                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
                                        {topic.definitionsCount} Defs
                                      </span>
                                    )}
                                    {topic.formulasCount > 0 && (
                                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-[10px] font-semibold text-indigo-700">
                                        {topic.formulasCount} Formulas
                                      </span>
                                    )}
                                    {topic.numericalsCount > 0 && (
                                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-semibold text-amber-700">
                                        {topic.numericalsCount} Numericals
                                      </span>
                                    )}
                                    {topic.exercisesCount > 0 && (
                                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[10px] font-semibold text-emerald-700">
                                        {topic.exercisesCount} Exercises
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleJumpToPdfPage(topic.startPdfPage);
                                }}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-[10px] font-bold text-slate-600 shrink-0 transition-colors"
                                title="Jump to original PDF page"
                              >
                                p.{topic.startPdfPage}
                                {topic.endPdfPage > topic.startPdfPage
                                  ? `–${topic.endPdfPage}`
                                  : ''}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>

                {/* STEP 5: CUSTOM AI PROMPT + DIFFICULTY + QUESTION QUANTITY */}
                <Card className="p-5 sm:p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      Custom AI Prompt (Practice Any Topic or Multiple Topics)
                    </label>
                    <p className="text-xs text-slate-500 mb-2.5">
                      Type one or more topic names, ask for numericals, formulas, definitions, or chapter exercises. AI retrieves strictly from this chapter&apos;s textbook content.
                    </p>
                    <textarea
                      rows={3}
                      value={customPrompt}
                      onChange={(e) => {
                        setCustomPrompt(e.target.value);
                        setTopicNotFoundInfo(null);
                      }}
                      placeholder={`e.g. "Generate a quiz from ${topics[0]?.topicName || 'the first topic'}" or "Give me numerical questions from Chapter ${chapterDetail.chapter.number}"`}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    {/* Dynamic Prompt Chips from Real Chapter Topics */}
                    {promptSuggestions.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2.5">
                        {promptSuggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => {
                              setCustomPrompt(sug);
                              setTopicNotFoundInfo(null);
                            }}
                            className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-[11px] font-medium text-slate-600 transition-colors"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Strict Out-of-Chapter Topic Warning */}
                    {topicNotFoundInfo && (
                      <div className="mt-3 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                        <p className="text-xs font-bold text-amber-900">
                          {topicNotFoundInfo.message}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(topicNotFoundInfo.suggestedTopics || []).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setSelectedTopicIds([st.id]);
                                setCustomPrompt(
                                  `Generate a quiz from ${st.topicName}.`,
                                );
                                setTopicNotFoundInfo(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:border-indigo-500 text-xs font-semibold text-slate-800"
                            >
                              {st.topicName} (p.{st.startPdfPage})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Difficulty Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Difficulty Level
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {DIFFICULTY_OPTIONS.map((opt) => {
                        const active = difficulty === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDifficulty(opt.id)}
                            className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                              active
                                ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                                : 'border-slate-200 bg-white hover:border-indigo-300'
                            }`}
                          >
                            <p className="text-sm font-bold text-slate-900">
                              {opt.label}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                              {opt.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Question Quantity + Generate CTA */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-2">
                        Number of Questions
                      </label>
                      <div className="inline-flex flex-wrap gap-2">
                        {QUESTION_COUNTS.map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setQuestionCount(cnt)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                              questionCount === cnt
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            {cnt} Questions
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        generating ||
                        !chapterDetail?.book?.isReadyForQuiz ||
                        topics.length === 0
                      }
                      onClick={() => handleGenerateQuiz()}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-200 disabled:opacity-50 transition-all"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating Textbook Quiz...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Generate Classic AI Quiz
                        </>
                      )}
                    </button>
                  </div>
                </Card>
              </>
            )
          )}
        </div>

        {/* RIGHT SIDEBAR: RECENT QUIZ HISTORY & IMPROVEMENT */}
        <div className="xl:col-span-3 space-y-4">
          <Card className="p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" />
                Recent Quiz History ({history.length})
              </h3>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No quizzes taken yet. Select a chapter and generate your first textbook-grounded quiz!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
                {history.map((att) => (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => setHistoryReviewAttempt(att)}
                    className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-200 transition-all space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 line-clamp-1">
                        {att.subject} ({att.className})
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          att.percentage >= 75
                            ? 'bg-emerald-100 text-emerald-700'
                            : att.percentage >= 50
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {att.percentage}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 line-clamp-1">
                      {att.chapter}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        {att.difficulty} • {att.correctCount}/{att.totalQuestions}
                      </span>
                      {att.improvementDelta !== null &&
                        att.improvementDelta !== undefined && (
                          <span
                            className={`font-bold ${
                              att.improvementDelta > 0
                                ? 'text-emerald-600'
                                : att.improvementDelta < 0
                                ? 'text-rose-600'
                                : 'text-slate-500'
                            }`}
                          >
                            {att.improvementDelta > 0
                              ? `+${att.improvementDelta}%`
                              : `${att.improvementDelta}%`}
                          </span>
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Review Previous Attempt Modal */}
      <Modal
        open={Boolean(historyReviewAttempt)}
        onClose={() => setHistoryReviewAttempt(null)}
        title={
          historyReviewAttempt
            ? `${historyReviewAttempt.subject} — ${historyReviewAttempt.chapter} (${historyReviewAttempt.percentage}%)`
            : 'Previous Quiz Review'
        }
      >
        {historyReviewAttempt && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {historyReviewAttempt.aiFeedback && (
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-slate-700">
                <strong>AI Feedback:</strong> {historyReviewAttempt.aiFeedback}
              </div>
            )}

            {(historyReviewAttempt.topicBreakdown || []).length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">Topic Breakdown</p>
                {historyReviewAttempt.topicBreakdown.map((tb, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <span className="font-semibold text-slate-800">{tb.topic}</span>
                    <span className="font-bold text-indigo-700">
                      {tb.accuracy}% ({tb.correct}/{tb.total})
                    </span>
                  </div>
                ))}
              </div>
            )}

            {(historyReviewAttempt.questions || []).length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-800">
                  Reviewed Questions
                </p>
                {historyReviewAttempt.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5 text-xs"
                  >
                    <p className="font-bold text-slate-900">
                      Q{idx + 1}. {q.question}
                    </p>
                    <p className="text-emerald-700 font-semibold">
                      Correct Answer: {q.correctAnswer || q.options?.[q.correctIndex]}
                    </p>
                    {q.explanation && (
                      <p className="text-slate-600">{q.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}