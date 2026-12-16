'use client';

import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Play,
  Clock,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Target,
  TrendingUp,
  Award,
  Layers,
  FileText,
  ListChecks,
  ChevronDown,
  ChevronUp,
  Loader2,
  Brain,
  Compass,
  Send,
  X,
  ExternalLink,
  BarChart3,
  GraduationCap,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import ChapterPdfViewer from '@/components/ChapterPdfViewer';

function cleanTopicName(raw) {
  return String(raw || '')
    .replace(/^\s*(?:chapter\s*)?\d+(?:\.\d+)*\s*[:.\-–—)]*\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getYoutubeEmbedUrl(rawUrl, playlistId = '') {
  const url = String(rawUrl || '').trim();
  if (playlistId && !url.includes('watch?v=') && !url.includes('youtu.be/')) {
    return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}`;
  }
  if (!url) return '';
  try {
    const parsed = new URL(url);
    const listParam = parsed.searchParams.get('list');
    const vParam = parsed.searchParams.get('v');
    if (vParam) {
      return `https://www.youtube.com/embed/${encodeURIComponent(vParam)}${
        listParam ? `?list=${encodeURIComponent(listParam)}` : ''
      }`;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) {
        return `https://www.youtube.com/embed/${encodeURIComponent(id)}${
          listParam ? `?list=${encodeURIComponent(listParam)}` : ''
        }`;
      }
    }
    if (parsed.pathname.includes('/embed/')) return url;
    if (parsed.pathname.includes('/shorts/')) {
      const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (listParam) {
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listParam)}`;
    }
  } catch {
    // ignore malformed URL
  }
  return '';
}

function formatTime(totalSeconds) {
  const secs = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getStatusBadgeClasses(status) {
  if (status === 'Strong') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (status === 'Needs Improvement' || status === 'Moderate') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

function getBarColor(pct) {
  if (pct >= 75) return 'bg-emerald-500';
  if (pct >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
}

export default function QuizGeneratorPage() {
  // ===== CLASS / BOOK / CHAPTER SELECTION =====
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [books, setBooks] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [chapters, setChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // ===== PDF READER STATE =====
  const [showPdfReader, setShowPdfReader] = useState(true);
  const [pdfJumpTarget, setPdfJumpTarget] = useState(null);
  const pdfSectionRef = useRef(null);
  const assessmentSectionRef = useRef(null);
  const analysisSectionRef = useRef(null);
  const preparationSectionRef = useRef(null);
  const practiceSectionRef = useRef(null);

  // ===== ASSESSMENT PROFILE & STAGE STATE =====
  // Stages: 'PRACTICE' | 'ASSESSMENT' | 'ANALYSIS' | 'PREPARATION'
  const [activeStage, setActiveStage] = useState('PRACTICE');
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentCompleted, setAssessmentCompleted] = useState(false);
  const [assessmentVersionChanged, setAssessmentVersionChanged] = useState(false);
  const [assessmentProfile, setAssessmentProfile] = useState(null);
  const [assessmentHistory, setAssessmentHistory] = useState([]);
  const [gateAlertMessage, setGateAlertMessage] = useState('');

  // ===== GENERAL ASSESSMENT SETUP STATE =====
  const [coverageType, setCoverageType] = useState('FULL_CHAPTER'); // SELECTED_TOPICS | HALF_CHAPTER | FULL_CHAPTER
  const [assessmentSelectedTopics, setAssessmentSelectedTopics] = useState([]);
  const [generatingAssessment, setGeneratingAssessment] = useState(false);

  // ===== PERSONALIZED PRACTICE QUIZ SETUP STATE (NO DIFFICULTY CALIBRATION!) =====
  const [selectedPracticeTopics, setSelectedPracticeTopics] = useState([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [generatingPersonalized, setGeneratingPersonalized] = useState(false);
  const [outOfChapterWarning, setOutOfChapterWarning] = useState(null);

  // ===== ACTIVE QUIZ RUNNER (SHARED FOR BOTH GENERAL ASSESSMENT & PERSONALIZED QUIZ) =====
  // activeQuiz: { mode: 'GENERAL_ASSESSMENT' | 'PERSONALIZED_PRACTICE', assessmentId, quizSessionId?, coverageType?, personalizationNote?, questions: [] }
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // ===== RESULTS & REVIEW STATE =====
  const [latestGeneralReview, setLatestGeneralReview] = useState(null);
  const [showGeneralReview, setShowGeneralReview] = useState(false);
  const [personalizedResult, setPersonalizedResult] = useState(null);
  const [showPersonalizedReview, setShowPersonalizedReview] = useState(false);

  // ===== RECENT HISTORY & LECTURE PLAYER MODAL =====
  const [recentHistory, setRecentHistory] = useState([]);
  const [activeLectureModal, setActiveLectureModal] = useState(null);
  const [pageError, setPageError] = useState('');

  // ===== DERIVED SELECTED ENTITIES =====
  const selectedBook = useMemo(
    () => books.find((b) => String(b._id || b.id) === String(selectedBookId)) || null,
    [books, selectedBookId],
  );

  const selectedChapter = useMemo(
    () =>
      chapters.find(
        (c) => String(c._id || c.id) === String(selectedChapterId),
      ) || null,
    [chapters, selectedChapterId],
  );

  // Normalize extracted topics from the selected chapter
  const chapterTopics = useMemo(() => {
    if (!selectedChapter) return [];
    const rawList = Array.isArray(selectedChapter.extractedTopics)
      ? selectedChapter.extractedTopics
      : Array.isArray(selectedChapter.topics)
        ? selectedChapter.topics
        : [];

    return rawList
      .map((item, idx) => {
        if (typeof item === 'string') {
          return {
            id: `topic_${idx}`,
            topicName: cleanTopicName(item),
            startPdfPage: Number(selectedChapter.startPdfPage) || 1,
            endPdfPage: Number(selectedChapter.endPdfPage) || 1,
            summary: '',
            definitionsCount: 0,
            formulasCount: 0,
          };
        }
        return {
          id: String(item._id || item.id || `topic_${idx}`),
          topicName: cleanTopicName(item.topicName || item.name || item.title || ''),
          startPdfPage:
            Number(item.startPdfPage) || Number(selectedChapter.startPdfPage) || 1,
          endPdfPage:
            Number(item.endPdfPage) || Number(selectedChapter.endPdfPage) || 1,
          summary: String(item.summary || '').trim(),
          definitionsCount: Array.isArray(item.definitions)
            ? item.definitions.length
            : Number(item.definitionsCount) || 0,
          formulasCount: Array.isArray(item.formulas)
            ? item.formulas.length
            : Number(item.formulasCount) || 0,
        };
      })
      .filter((t) => Boolean(t.topicName));
  }, [selectedChapter]);

  // Quiz timer
  useEffect(() => {
    if (!activeQuiz) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeQuiz]);

  // Load recent quiz history
  const fetchRecentHistory = useCallback(async () => {
    try {
      const res = await apiFetch('/textbook-quiz/history');
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.attempts)
          ? res.attempts
          : Array.isArray(res?.history)
            ? res.history
            : [];
      setRecentHistory(list.slice(0, 8));
    } catch {
      // non-blocking
    }
  }, []);

  // 1. Initial load: fetch available classes with uploaded textbooks + history
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setLoadingMeta(true);
      setPageError('');
      try {
        const res = await apiFetch('/textbook-quiz/classes');
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.classes)
            ? res.classes
            : [];
        if (!mounted) return;
        setClasses(list);
        if (list.length > 0) {
          const preferred =
            list.find((c) =>
              String(c.className || c.name || '')
                .toLowerCase()
                .includes('9'),
            ) || list[0];
          setSelectedClass(String(preferred.className || preferred.name || ''));
        }
      } catch (err) {
        if (mounted) {
          setPageError(
            err?.message || 'Unable to load uploaded textbook classes.',
          );
        }
      } finally {
        if (mounted) setLoadingMeta(false);
      }
    };
    init();
    fetchRecentHistory();
    return () => {
      mounted = false;
    };
  }, [fetchRecentHistory]);

  // 2. When class changes -> load uploaded books for that class
  useEffect(() => {
    if (!selectedClass) {
      setBooks([]);
      setSelectedBookId('');
      return;
    }
    let mounted = true;
    const loadBooks = async () => {
      try {
        const res = await apiFetch(
          `/textbook-quiz/books?className=${encodeURIComponent(selectedClass)}`,
        );
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.books)
            ? res.books
            : [];
        if (!mounted) return;
        setBooks(list);
        if (list.length > 0) {
          const physicsBook =
            list.find((b) =>
              `${b.subjectName || b.subject?.name || ''} ${b.title || ''}`
                .toLowerCase()
                .includes('physics'),
            ) || list[0];
          setSelectedBookId(String(physicsBook._id || physicsBook.id));
        } else {
          setSelectedBookId('');
        }
      } catch (err) {
        if (mounted) setPageError(err?.message || 'Failed to load books.');
      }
    };
    loadBooks();
    return () => {
      mounted = false;
    };
  }, [selectedClass]);

  // 3. When book changes -> load chapters
  useEffect(() => {
    if (!selectedBookId) {
      setChapters([]);
      setSelectedChapterId('');
      return;
    }
    let mounted = true;
    const loadChapters = async () => {
      setLoadingChapters(true);
      setPageError('');
      try {
        const res = await apiFetch(
          `/textbook-quiz/books/${encodeURIComponent(selectedBookId)}/chapters`,
        );
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.chapters)
            ? res.chapters
            : [];
        if (!mounted) return;
        setChapters(list);
        if (list.length > 0) {
          setSelectedChapterId(String(list[0]._id || list[0].id));
        } else {
          setSelectedChapterId('');
        }
      } catch (err) {
        if (mounted) setPageError(err?.message || 'Failed to load chapters.');
      } finally {
        if (mounted) setLoadingChapters(false);
      }
    };
    loadChapters();
    return () => {
      mounted = false;
    };
  }, [selectedBookId]);

  // Helper key for browser-persisted saved prompt (survives refresh & navigation!)
  const promptStorageKey = useMemo(() => {
    if (!selectedBookId || !selectedChapterId) return '';
    return `paperpilot_saved_prompt_${selectedBookId}_${selectedChapterId}`;
  }, [selectedBookId, selectedChapterId]);

  // 4. When chapter changes -> fetch General Assessment status + restore saved custom prompt!
  const fetchAssessmentStatus = useCallback(async (bookId, chapterId) => {
    if (!bookId || !chapterId) return;
    setAssessmentLoading(true);
    setPageError('');
    setGateAlertMessage('');
    setOutOfChapterWarning(null);
    setPersonalizedResult(null);
    setLatestGeneralReview(null);
    setShowGeneralReview(false);
    setShowPersonalizedReview(false);
    setActiveQuiz(null);

    try {
      const statusRes = await apiFetch(
        `/textbook-quiz/assessment/status?bookId=${encodeURIComponent(
          bookId,
        )}&chapterId=${encodeURIComponent(chapterId)}`,
      );

      const isDone = Boolean(statusRes?.completed);
      setAssessmentCompleted(isDone);
      setAssessmentVersionChanged(Boolean(statusRes?.versionChanged));
      setAssessmentProfile(statusRes?.assessment || null);
      setAssessmentHistory(
        Array.isArray(statusRes?.history) ? statusRes.history : [],
      );

      // Restore saved custom prompt (prefer DB, fallback to localStorage)
      let restoredPrompt = String(statusRes?.savedCustomPrompt || '').trim();
      if (!restoredPrompt && typeof window !== 'undefined') {
        const localSaved = localStorage.getItem(
          `paperpilot_saved_prompt_${bookId}_${chapterId}`,
        );
        if (localSaved) restoredPrompt = localSaved;
      }
      setCustomPrompt(restoredPrompt);

      const restoredTopics = Array.isArray(statusRes?.savedSelectedTopics)
        ? statusRes.savedSelectedTopics
        : [];
      setSelectedPracticeTopics(restoredTopics);

      // Default view keeps the student on Custom Practice / Overview, showing clear stage status
      setActiveStage('PRACTICE');
    } catch (err) {
      setPageError(
        err?.message || 'Unable to check chapter assessment status.',
      );
    } finally {
      setAssessmentLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedBookId || !selectedChapterId) return;
    setAssessmentSelectedTopics([]);
    fetchAssessmentStatus(selectedBookId, selectedChapterId);
  }, [selectedBookId, selectedChapterId, fetchAssessmentStatus]);

  // Mirror customPrompt to localStorage so it survives instant refreshes
  const handleCustomPromptChange = (val) => {
    setCustomPrompt(val);
    setOutOfChapterWarning(null);
    if (promptStorageKey && typeof window !== 'undefined') {
      if (val.trim()) {
        localStorage.setItem(promptStorageKey, val);
      } else {
        localStorage.removeItem(promptStorageKey);
      }
    }
  };

  // Jump Original Textbook PDF Viewer to a specific page
  const handleJumpToPdfPage = (pageNum) => {
    const p = Number(pageNum);
    if (!Number.isFinite(p) || p < 1) return;
    setShowPdfReader(true);
    setPdfJumpTarget({ page: p, nonce: Date.now() });
    setTimeout(() => {
      pdfSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  // Toggle practice topic selection
  const togglePracticeTopic = (topicName) => {
    setSelectedPracticeTopics((prev) =>
      prev.includes(topicName)
        ? prev.filter((t) => t !== topicName)
        : [...prev, topicName],
    );
  };

  // Toggle General Assessment Selected Topics (max 10)
  const toggleAssessmentTopic = (topicName) => {
    setAssessmentSelectedTopics((prev) => {
      if (prev.includes(topicName)) {
        return prev.filter((t) => t !== topicName);
      }
      if (prev.length >= 10) return prev;
      return [...prev, topicName];
    });
  };

  // ===== CLICK "Generate Classic AI Quiz" (GATED BY GENERAL ASSESSMENT!) =====
  const handleGeneratePersonalizedQuiz = async (overridePrompt = null) => {
    if (!selectedBookId || !selectedChapterId) return;
    setPageError('');
    setOutOfChapterWarning(null);

    const promptToUse =
      overridePrompt !== null ? String(overridePrompt) : customPrompt;

    // Persist immediately in browser too
    if (promptStorageKey && typeof window !== 'undefined' && promptToUse.trim()) {
      localStorage.setItem(promptStorageKey, promptToUse.trim());
    }

    // STEP 4 & 5: If General Assessment NOT completed yet -> Save prompt, show alert, redirect to General AI Assessment!
    if (!assessmentCompleted) {
      setGeneratingPersonalized(true);
      try {
        await apiFetch('/textbook-quiz/assessment/save-prompt', {
          method: 'POST',
          body: JSON.stringify({
            bookId: selectedBookId,
            chapterId: selectedChapterId,
            customPrompt: promptToUse.trim(),
            selectedTopics: selectedPracticeTopics,
          }),
        });
      } catch {
        // localStorage already saved prompt as fallback
      } finally {
        setGeneratingPersonalized(false);
      }

      setGateAlertMessage(
        'Before starting your personalized quiz, please complete your General Assessment. This will help PaperPilot AI understand your knowledge, identify your strong and weak topics, and prepare a personalized learning plan for you.',
      );
      setActiveStage('ASSESSMENT');
      setTimeout(() => {
        assessmentSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
      return;
    }

    // General Assessment IS completed -> Generate Personalized Practice Quiz (AI auto-calibrates difficulty!)
    setGeneratingPersonalized(true);
    setPersonalizedResult(null);
    setShowPersonalizedReview(false);
    try {
      const res = await apiFetch('/textbook-quiz/personalized/generate', {
        method: 'POST',
        body: JSON.stringify({
          bookId: selectedBookId,
          chapterId: selectedChapterId,
          selectedTopics: selectedPracticeTopics,
          customPrompt: promptToUse.trim(),
          questionCount,
        }),
      });

      if (res?.requiresGeneralAssessment) {
        setAssessmentCompleted(false);
        setGateAlertMessage(
          res.message ||
            'Before starting your personalized quiz, please complete your General Assessment. This will help PaperPilot AI understand your knowledge, identify your strong and weak topics, and prepare a personalized learning plan for you.',
        );
        setActiveStage('ASSESSMENT');
        setTimeout(() => {
          assessmentSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 100);
        return;
      }

      if (res?.outOfChapter) {
        setOutOfChapterWarning({
          message:
            res.message ||
            'Requested topic was not found in this chapter.',
          suggestedTopics: Array.isArray(res.suggestedTopics)
            ? res.suggestedTopics
            : [],
        });
        return;
      }

      if (!Array.isArray(res?.questions) || res.questions.length === 0) {
        throw new Error(
          'No questions could be generated from this chapter. Please try again.',
        );
      }

      setActiveQuiz({
        mode: 'PERSONALIZED_PRACTICE',
        assessmentId: res.assessmentId,
        quizSessionId: res.quizSessionId,
        personalizationNote: res.personalizationNote || '',
        autoDifficultyStrategy: res.autoDifficultyStrategy || '',
        questions: res.questions,
      });
      setCurrentQuestionIdx(0);
      setAnswers({});
      setElapsedSeconds(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPageError(
        err?.message || 'Failed to generate personalized practice quiz.',
      );
    } finally {
      setGeneratingPersonalized(false);
    }
  };

  // ===== START GENERAL AI ASSESSMENT (10 / 15 / 30 MCQs) =====
  const handleStartGeneralAssessment = async () => {
    if (!selectedBookId || !selectedChapterId) return;
    setPageError('');
    setGeneratingAssessment(true);
    try {
      const res = await apiFetch('/textbook-quiz/assessment/generate', {
        method: 'POST',
        body: JSON.stringify({
          bookId: selectedBookId,
          chapterId: selectedChapterId,
          coverageType,
          selectedTopics:
            coverageType === 'SELECTED_TOPICS' ? assessmentSelectedTopics : [],
          savedCustomPrompt: customPrompt.trim(),
          savedSelectedTopics: selectedPracticeTopics,
        }),
      });

      if (!Array.isArray(res?.questions) || res.questions.length === 0) {
        throw new Error('Could not generate General Assessment questions.');
      }

      setGateAlertMessage('');
      setActiveQuiz({
        mode: 'GENERAL_ASSESSMENT',
        assessmentId: res.assessmentId,
        coverageType: res.coverageType,
        coveredTopics: res.coveredTopics || [],
        questions: res.questions,
      });
      setCurrentQuestionIdx(0);
      setAnswers({});
      setElapsedSeconds(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPageError(err?.message || 'Failed to generate General Assessment.');
    } finally {
      setGeneratingAssessment(false);
    }
  };

  // ===== SUBMIT ACTIVE QUIZ (GENERAL ASSESSMENT OR PERSONALIZED PRACTICE) =====
  const handleSubmitActiveQuiz = async () => {
    if (!activeQuiz) return;
    setSubmittingQuiz(true);
    setPageError('');

    try {
      if (activeQuiz.mode === 'GENERAL_ASSESSMENT') {
        const res = await apiFetch('/textbook-quiz/assessment/submit', {
          method: 'POST',
          body: JSON.stringify({
            assessmentId: activeQuiz.assessmentId,
            answers,
            timeTakenSeconds: elapsedSeconds,
          }),
        });

        setAssessmentCompleted(true);
        setAssessmentVersionChanged(false);
        setAssessmentProfile(res.assessment || null);
        setLatestGeneralReview(
          Array.isArray(res.questionReview) ? res.questionReview : null,
        );
        setActiveQuiz(null);
        setActiveStage('ANALYSIS');
        fetchRecentHistory();

        setTimeout(() => {
          analysisSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      } else {
        const res = await apiFetch('/textbook-quiz/personalized/submit', {
          method: 'POST',
          body: JSON.stringify({
            assessmentId: activeQuiz.assessmentId,
            quizSessionId: activeQuiz.quizSessionId,
            answers,
            timeTakenSeconds: elapsedSeconds,
          }),
        });

        setPersonalizedResult(res);
        setActiveQuiz(null);
        setActiveStage('PRACTICE');
        fetchRecentHistory();

        // Update assessment profile's improvement history in place
        setAssessmentProfile((prev) =>
          prev
            ? {
                ...prev,
                personalizedAttemptsCount:
                  (Number(prev.personalizedAttemptsCount) || 0) + 1,
                improvementHistory:
                  res.improvementHistory || prev.improvementHistory,
              }
            : prev,
        );

        setTimeout(() => {
          practiceSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      }
    } catch (err) {
      setPageError(err?.message || 'Failed to submit quiz answers.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  // ===== COMPUTED VALUES FOR ACTIVE QUIZ =====
  const answeredCount = useMemo(() => {
    if (!activeQuiz) return 0;
    return activeQuiz.questions.filter(
      (q) =>
        answers[q.questionId] !== undefined && answers[q.questionId] !== null,
    ).length;
  }, [activeQuiz, answers]);

  const expectedGeneralCount =
    coverageType === 'SELECTED_TOPICS'
      ? 10
      : coverageType === 'HALF_CHAPTER'
        ? 15
        : 30;

  // Stage status helper for the 4-stage learning cycle indicator
  const stages = [
    {
      id: 'ASSESSMENT',
      step: 1,
      title: 'General Assessment',
      subtitle: assessmentCompleted
        ? `Done (${assessmentProfile?.overallScore ?? 0}%)`
        : 'Required First',
      done: assessmentCompleted,
      locked: false,
      icon: ListChecks,
    },
    {
      id: 'ANALYSIS',
      step: 2,
      title: 'AI Performance Analysis',
      subtitle: assessmentCompleted
        ? `${assessmentProfile?.weakTopics?.length || 0} Weak • ${assessmentProfile?.strongTopics?.length || 0} Strong`
        : 'After Assessment',
      done: assessmentCompleted,
      locked: !assessmentCompleted,
      icon: BarChart3,
    },
    {
      id: 'PREPARATION',
      step: 3,
      title: 'Personalized Preparation',
      subtitle: assessmentCompleted
        ? 'Pages & Lectures Ready'
        : 'AI Study Plan',
      done: assessmentCompleted,
      locked: !assessmentCompleted,
      icon: Compass,
    },
    {
      id: 'PRACTICE',
      step: 4,
      title: 'Custom Practice Quiz',
      subtitle: assessmentCompleted ? 'Unlocked • AI-Calibrated' : 'Prompt Ready',
      done: Boolean(assessmentProfile?.personalizedAttemptsCount > 0),
      locked: false,
      icon: Sparkles,
    },
  ];

  // =========================================================================
  // RENDER: ACTIVE QUIZ RUNNER (GENERAL ASSESSMENT OR PERSONALIZED PRACTICE)
  // =========================================================================
  if (activeQuiz) {
    const q = activeQuiz.questions[currentQuestionIdx];
    const total = activeQuiz.questions.length;
    const isGeneral = activeQuiz.mode === 'GENERAL_ASSESSMENT';
    const selectedOption = answers[q?.questionId];

    return (
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Quiz Runner Header */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  isGeneral
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-violet-100 text-violet-700'
                }`}
              >
                {isGeneral
                  ? `General AI Assessment (${(
                      activeQuiz.coverageType || ''
                    ).replace(/_/g, ' ')})`
                  : 'Personalized Practice Quiz (AI-Calibrated)'}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {selectedBook?.title} • Chapter {selectedChapter?.number}:{' '}
                {selectedChapter?.title}
              </span>
            </div>
            {activeQuiz.personalizationNote ? (
              <p className="text-xs text-violet-700 mt-2 bg-violet-50 border border-violet-100 rounded-lg px-3 py-1.5">
                <strong>AI Personalization:</strong>{' '}
                {activeQuiz.personalizationNote}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">
              <Clock className="w-4 h-4 text-indigo-600" />
              {formatTime(elapsedSeconds)}
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-semibold">
              {answeredCount} / {total} Answered
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveQuiz(null);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50"
            >
              Exit
            </button>
          </div>
        </div>

        {pageError ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{pageError}</span>
          </div>
        ) : null}

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${Math.round(((currentQuestionIdx + 1) / total) * 100)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Card */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-indigo-600">
                Question {currentQuestionIdx + 1} of {total}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {q?.topic ? (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                    Topic: {q.topic}
                  </span>
                ) : null}
                {q?.cognitiveLevel ? (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                    {q.cognitiveLevel}
                  </span>
                ) : null}
                {q?.sourcePdfPage ? (
                  <span className="text-xs font-medium px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                    Textbook PDF p.{q.sourcePdfPage}
                  </span>
                ) : null}
              </div>
            </div>

            <h2 className="text-lg font-semibold text-slate-900 leading-relaxed">
              {q?.question}
            </h2>

            <div className="space-y-3">
              {(q?.options || []).map((opt, optIdx) => {
                const isSelected = selectedOption === optIdx;
                const letter = String.fromCharCode(65 + optIdx);
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.questionId]: optIdx,
                      }))
                    }
                    className={`w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 text-slate-900 shadow-sm'
                        : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-sm font-medium pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Controls */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setCurrentQuestionIdx((i) => Math.max(0, i - 1))
                }
                disabled={currentQuestionIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              {currentQuestionIdx < total - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentQuestionIdx((i) => Math.min(total - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  Next Question
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitActiveQuiz}
                  disabled={submittingQuiz}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submittingQuiz ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing with PaperPilot AI...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      {isGeneral
                        ? 'Submit General Assessment'
                        : 'Submit Personalized Quiz'}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Question Palette Sidebar */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-4 h-fit">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Question Navigator
              </h3>
              <div className="grid grid-cols-5 gap-2">
                {activeQuiz.questions.map((item, idx) => {
                  const isAnswered =
                    answers[item.questionId] !== undefined &&
                    answers[item.questionId] !== null;
                  const isCurrent = idx === currentQuestionIdx;
                  return (
                    <button
                      key={item.questionId}
                      type="button"
                      onClick={() => setCurrentQuestionIdx(idx)}
                      className={`h-9 rounded-lg text-xs font-bold transition ${
                        isCurrent
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                          : isAnswered
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmitActiveQuiz}
              disabled={submittingQuiz}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {submittingQuiz ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Finish & Analyze ({answeredCount}/{total})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN QUIZ GENERATOR PAGE (EXISTING LAYOUT + 4-STAGE LEARNING CYCLE)
  // =========================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Page Header (Preserved PaperPilot AI Styling) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100 mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Original Textbook RAG Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Classic AI Quiz Generator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Read your actual uploaded textbook chapter, complete your General AI
            Assessment, get a personalized preparation plan, and practice with
            AI-calibrated quizzes.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-indigo-700 text-sm font-semibold shadow-sm hover:bg-indigo-50 transition"
        >
          <TrendingUp className="w-4 h-4" />
          Performance Analytics
        </Link>
      </div>

      {/* Global Error Alert */}
      {pageError ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3.5 text-sm flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{pageError}</span>
          </div>
          <button
            type="button"
            onClick={() => setPageError('')}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Professional Gate Alert (Triggered when Student requests Personalized Quiz before General Assessment) */}
      {gateAlertMessage ? (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 shadow-sm flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-amber-950">
                General Assessment Required First
              </h3>
              <p className="text-sm text-amber-900 leading-relaxed">
                {gateAlertMessage}
              </p>
              {customPrompt.trim() ? (
                <p className="text-xs font-medium text-amber-800 bg-white/80 border border-amber-200 rounded-lg px-3 py-1.5 inline-block mt-1">
                  Saved Custom Prompt: &ldquo;{customPrompt.trim()}&rdquo;
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setGateAlertMessage('')}
            className="text-amber-600 hover:text-amber-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Main 2-Column Layout (Matching Existing PaperPilot Structure) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT / MAIN COLUMN (9 cols) */}
        <div className="xl:col-span-9 space-y-6">
          {/* 1. Class / Subject / Chapter Selector (Preserved) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  1. Select Class
                </label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  disabled={loadingMeta}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {classes.length === 0 ? (
                    <option value="">
                      {loadingMeta ? 'Loading classes...' : 'No uploaded textbooks'}
                    </option>
                  ) : (
                    classes.map((cls) => {
                      const name = cls.className || cls.name;
                      const count = cls.bookCount || cls.books?.length || 1;
                      return (
                        <option key={name} value={name}>
                          {name} ({count} uploaded {count === 1 ? 'book' : 'books'})
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  2. Uploaded Textbook Subject
                </label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  disabled={books.length === 0}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {books.length === 0 ? (
                    <option value="">No uploaded books</option>
                  ) : (
                    books.map((b) => {
                      const id = String(b._id || b.id);
                      const subj =
                        b.subjectName || b.subject?.name || 'Subject';
                      return (
                        <option key={id} value={id}>
                          {subj} — {b.title}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  3. Select Textbook Chapter
                </label>
                <select
                  value={selectedChapterId}
                  onChange={(e) => setSelectedChapterId(e.target.value)}
                  disabled={loadingChapters || chapters.length === 0}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {chapters.length === 0 ? (
                    <option value="">
                      {loadingChapters ? 'Loading chapters...' : 'No chapters found'}
                    </option>
                  ) : (
                    chapters.map((ch) => {
                      const id = String(ch._id || ch.id);
                      const pCount =
                        ch.totalChapterPages ||
                        (ch.endPdfPage && ch.startPdfPage
                          ? ch.endPdfPage - ch.startPdfPage + 1
                          : '');
                      return (
                        <option key={id} value={id}>
                          Ch {ch.number}: {ch.title}
                          {pCount ? ` (${pCount} pages)` : ''}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* 2. 4-STAGE LEARNING CYCLE PROGRESS INDICATOR */}
          {selectedChapter ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Personalized Learning Stage — Chapter {selectedChapter.number}
                  </span>
                </div>
                {assessmentLoading ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Checking assessment status...
                  </span>
                ) : assessmentCompleted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    <Unlock className="w-3 h-3" />
                    Personalized Practice Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                    <Lock className="w-3 h-3" />
                    Complete General Assessment First
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {stages.map((st) => {
                  const Icon = st.icon;
                  const isActive = activeStage === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={st.locked}
                      onClick={() => setActiveStage(st.id)}
                      className={`text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                        isActive
                          ? 'border-indigo-600 bg-indigo-50/80 ring-1 ring-indigo-200'
                          : st.locked
                            ? 'border-slate-100 bg-slate-50/70 opacity-60 cursor-not-allowed'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                          st.done
                            ? 'bg-emerald-100 text-emerald-700'
                            : isActive
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {st.done ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Icon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {st.step}. {st.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {st.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 3. ORIGINAL TEXTBOOK CHAPTER READER (Preserved & Fast-Cached) */}
          {selectedBook && selectedChapter ? (
            <div ref={pdfSectionRef} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  Original Textbook Chapter Reader
                </div>
                <button
                  type="button"
                  onClick={() => setShowPdfReader((v) => !v)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                >
                  {showPdfReader ? 'Collapse PDF Reader' : 'Expand PDF Reader'}
                  {showPdfReader ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {showPdfReader ? (
                <ChapterPdfViewer
                  bookId={String(selectedBook._id || selectedBook.id)}
                  bookTitle={selectedBook.title}
                  chapterNumber={selectedChapter.number}
                  chapterTitle={selectedChapter.title}
                  startPdfPage={Number(selectedChapter.startPdfPage) || 1}
                  endPdfPage={
                    Number(selectedChapter.endPdfPage) ||
                    Number(selectedChapter.startPdfPage) ||
                    1
                  }
                  printedStartPage={selectedChapter.printedStartPage || null}
                  printedEndPage={selectedChapter.printedEndPage || null}
                  jumpToPage={pdfJumpTarget}
                />
              ) : null}
            </div>
          ) : null}

          {/* =============================================================== */}
          {/* SECTION A: GENERAL AI ASSESSMENT (MANDATORY FIRST STEP)        */}
          {/* =============================================================== */}
          {selectedChapter &&
          (activeStage === 'ASSESSMENT' || !assessmentCompleted) ? (
            <div
              ref={assessmentSectionRef}
              className="bg-white rounded-2xl border-2 border-indigo-200 shadow-sm p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Step 1 • General AI Assessment
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    General AI Assessment — Chapter {selectedChapter.number}:{' '}
                    {selectedChapter.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Choose your assessment coverage below. PaperPilot AI will
                    evaluate a balanced mix of basic, conceptual, and
                    application understanding directly from your uploaded
                    textbook—no manual difficulty setup needed.
                  </p>
                </div>

                {assessmentCompleted ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Completed ({assessmentProfile?.overallScore ?? 0}%) — Retake Available
                  </span>
                ) : null}
              </div>

              {assessmentVersionChanged ? (
                <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs text-blue-800">
                  Textbook content or page mapping was updated since your last
                  assessment. You may retake the General Assessment to refresh
                  your learning profile.
                </div>
              ) : null}

              {/* 3 Coverage Options */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Option 1: Selected Topics (10 MCQs) */}
                <button
                  type="button"
                  onClick={() => setCoverageType('SELECTED_TOPICS')}
                  className={`text-left p-4 rounded-2xl border-2 transition space-y-2 ${
                    coverageType === 'SELECTED_TOPICS'
                      ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-indigo-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Option 1
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold">
                      10 MCQs
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Selected Topics Assessment
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Select up to 10 topics from Chapter {selectedChapter.number}.
                    AI distributes 10 balanced textbook MCQs across your chosen
                    topics.
                  </p>
                </button>

                {/* Option 2: Half Chapter (15 MCQs) */}
                <button
                  type="button"
                  onClick={() => setCoverageType('HALF_CHAPTER')}
                  className={`text-left p-4 rounded-2xl border-2 transition space-y-2 ${
                    coverageType === 'HALF_CHAPTER'
                      ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-indigo-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Option 2
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold">
                      15 MCQs
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Half Chapter Assessment
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Automatically covers approximately half of the chapter&apos;s
                    topics and textbook pages with 15 diagnostic MCQs.
                  </p>
                </button>

                {/* Option 3: Full Chapter (30 MCQs) */}
                <button
                  type="button"
                  onClick={() => setCoverageType('FULL_CHAPTER')}
                  className={`text-left p-4 rounded-2xl border-2 transition space-y-2 ${
                    coverageType === 'FULL_CHAPTER'
                      ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                      : 'border-slate-200 hover:border-indigo-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Option 3 • Recommended
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold">
                      30 MCQs
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Full Chapter Assessment
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Includes all topics and subtopics across the complete
                    chapter with 30 MCQs for a thorough topic-by-topic diagnosis.
                  </p>
                </button>
              </div>

              {/* Topic Picker when Option 1 (Selected Topics) is active */}
              {coverageType === 'SELECTED_TOPICS' ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        Select Topics for General Assessment (Up to 10 topics)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Selected: {assessmentSelectedTopics.length} / 10
                        {chapterTopics.length === 0
                          ? ' — AI will automatically extract & cover distinct topics from the textbook pages.'
                          : ''}
                      </p>
                    </div>
                    {chapterTopics.length > 0 ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAssessmentSelectedTopics(
                              chapterTopics
                                .slice(0, 10)
                                .map((t) => t.topicName),
                            )
                          }
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Select Up to 10
                        </button>
                        {assessmentSelectedTopics.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setAssessmentSelectedTopics([])}
                            className="text-xs font-medium text-slate-500 hover:text-slate-700"
                          >
                            Clear
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {chapterTopics.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {chapterTopics.map((t) => {
                        const checked = assessmentSelectedTopics.includes(
                          t.topicName,
                        );
                        const disabled =
                          !checked && assessmentSelectedTopics.length >= 10;
                        return (
                          <label
                            key={t.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition ${
                              checked
                                ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                                : disabled
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={disabled}
                                onChange={() =>
                                  toggleAssessmentTopic(t.topicName)
                                }
                                className="rounded text-indigo-600 focus:ring-indigo-500"
                              />
                              <span className="truncate">{t.topicName}</span>
                            </span>
                            <span className="text-[10px] text-slate-500 shrink-0">
                              p.{t.startPdfPage}
                              {t.endPdfPage !== t.startPdfPage
                                ? `–${t.endPdfPage}`
                                : ''}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  Automatic Question Count:{' '}
                  <strong className="text-slate-800">
                    {expectedGeneralCount} MCQs
                  </strong>{' '}
                  • Balanced Basic, Conceptual &amp; Application Mix
                </p>

                <button
                  type="button"
                  onClick={handleStartGeneralAssessment}
                  disabled={generatingAssessment}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
                >
                  {generatingAssessment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Preparing {expectedGeneralCount} Textbook MCQs...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4" />
                      Start General AI Assessment ({expectedGeneralCount} MCQs)
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {/* =============================================================== */}
          {/* SECTION B: STAGE 2 — AUTOMATIC AI PERFORMANCE ANALYSIS          */}
          {/* =============================================================== */}
          {assessmentCompleted &&
          assessmentProfile &&
          (activeStage === 'ANALYSIS' || activeStage === 'PREPARATION') ? (
            <div
              ref={analysisSectionRef}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold mb-2">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Step 2 • Automatic AI Performance Analysis
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    General Assessment Result — Chapter{' '}
                    {assessmentProfile.chapterNumber}:{' '}
                    {assessmentProfile.chapterTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Coverage:{' '}
                    {(assessmentProfile.coverageType || '').replace(/_/g, ' ')} •{' '}
                    {assessmentProfile.totalQuestions} Questions Evaluated
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStage('ASSESSMENT')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retake General Assessment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStage('PRACTICE');
                      setTimeout(() => {
                        practiceSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }, 80);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    Go to Personalized Practice Quiz
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Objective Backend Score Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-4">
                  <div className="text-xs font-semibold text-indigo-700">
                    Overall Score
                  </div>
                  <div className="text-2xl font-extrabold text-indigo-900 mt-1">
                    {assessmentProfile.overallScore}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-slate-600">
                    Total Questions
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">
                    {assessmentProfile.totalQuestions}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                  <div className="text-xs font-semibold text-emerald-700">
                    Correct Answers
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-900 mt-1">
                    {assessmentProfile.correctAnswers}
                  </div>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-100 p-4">
                  <div className="text-xs font-semibold text-rose-700">
                    Incorrect / Missed
                  </div>
                  <div className="text-2xl font-extrabold text-rose-900 mt-1">
                    {assessmentProfile.incorrectAnswers}
                  </div>
                </div>
              </div>

              {/* Topic-Wise Analysis */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Topic-Wise Performance Breakdown
                </h3>
                <div className="space-y-2.5">
                  {(assessmentProfile.topicWiseScores || []).map((t, idx) => (
                    <div
                      key={`${t.topic}_${idx}`}
                      className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/50 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900">
                            {t.topic}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeClasses(
                              t.status,
                            )}`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            {t.percentage}% ({t.correct}/{t.total})
                          </span>
                          {Array.isArray(t.sourcePages) &&
                          t.sourcePages.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleJumpToPdfPage(t.sourcePages[0])
                              }
                              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100"
                            >
                              Read PDF p.{t.sourcePages[0]}
                            </button>
                          ) : null}
                        </div>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getBarColor(
                            t.percentage,
                          )}`}
                          style={{ width: `${Math.max(4, t.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional Question-by-Question Review */}
              {latestGeneralReview && latestGeneralReview.length > 0 ? (
                <div className="border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowGeneralReview((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    {showGeneralReview
                      ? 'Hide Assessment Answer Review'
                      : `Review All ${latestGeneralReview.length} Assessment Questions & Explanations`}
                    {showGeneralReview ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showGeneralReview ? (
                    <div className="mt-4 space-y-3">
                      {latestGeneralReview.map((item, idx) => (
                        <div
                          key={item.questionId || idx}
                          className={`rounded-xl border p-4 space-y-2 ${
                            item.isCorrect
                              ? 'bg-emerald-50/40 border-emerald-200'
                              : 'bg-rose-50/40 border-rose-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Q{idx + 1}. {item.topic}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleJumpToPdfPage(item.sourcePdfPage)
                              }
                              className="text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              Read PDF p.{item.sourcePdfPage}
                            </button>
                          </div>
                          <p className="text-sm font-medium text-slate-900">
                            {item.question}
                          </p>
                          <div className="text-xs space-y-1">
                            <p className="text-slate-700">
                              <strong>Your Answer:</strong>{' '}
                              {item.selectedAnswerIndex !== null &&
                              item.options?.[item.selectedAnswerIndex]
                                ? item.options[item.selectedAnswerIndex]
                                : 'Unanswered'}
                            </p>
                            <p className="text-emerald-700">
                              <strong>Correct Answer:</strong>{' '}
                              {item.options?.[item.correctAnswerIndex]}
                            </p>
                            {item.explanation ? (
                              <p className="text-slate-600 pt-1">
                                <strong>Textbook Explanation:</strong>{' '}
                                {item.explanation}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* =============================================================== */}
          {/* SECTION C: STAGE 3 — AI PERSONALIZED PREPARATION PLAN           */}
          {/* =============================================================== */}
          {assessmentCompleted &&
          assessmentProfile &&
          (activeStage === 'ANALYSIS' || activeStage === 'PREPARATION') ? (
            <div
              ref={preparationSectionRef}
              className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6 space-y-6"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-bold mb-2">
                  <Compass className="w-3.5 h-3.5" />
                  Step 3 • AI Personalized Preparation Plan
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Your Tailored Study &amp; Revision Roadmap
                </h2>
                {assessmentProfile.aiLearningPlan?.overallSummary ? (
                  <p className="text-sm text-slate-700 mt-2 bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 leading-relaxed">
                    {assessmentProfile.aiLearningPlan.overallSummary}
                  </p>
                ) : null}
              </div>

              {/* Weak vs Strong Topics Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Priority Weak Topics (Practice First)
                  </h3>
                  {(assessmentProfile.weakTopics || []).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {assessmentProfile.weakTopics.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-800 text-xs font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">
                      No critical weak topics detected! Great foundation.
                    </p>
                  )}

                  {(assessmentProfile.needsImprovementTopics || []).length > 0 ? (
                    <div className="pt-2 border-t border-rose-100">
                      <span className="text-[11px] font-bold text-amber-700 block mb-1.5">
                        Needs Improvement (50–74%):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {assessmentProfile.needsImprovementTopics.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Strong Topics (Mastered)
                  </h3>
                  {(assessmentProfile.strongTopics || []).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {assessmentProfile.strongTopics.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">
                      Build strong mastery by reviewing the textbook pages below.
                    </p>
                  )}
                  {assessmentProfile.aiLearningPlan?.strongTopicsSummary ? (
                    <p className="text-xs text-emerald-900 pt-1">
                      {assessmentProfile.aiLearningPlan.strongTopicsSummary}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Recommended Textbook Pages */}
              {Array.isArray(
                assessmentProfile.aiLearningPlan?.recommendedTextbookPages,
              ) &&
              assessmentProfile.aiLearningPlan.recommendedTextbookPages.length >
                0 ? (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Recommended Original Textbook Pages
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {assessmentProfile.aiLearningPlan.recommendedTextbookPages.map(
                      (item, idx) => (
                        <button
                          key={`${item.page}_${idx}`}
                          type="button"
                          onClick={() => handleJumpToPdfPage(item.page)}
                          className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="text-xs font-bold text-indigo-700">
                              PDF Page {item.page} • {item.topic}
                            </div>
                            <p className="text-xs text-slate-600">
                              {item.reason}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-indigo-600 shrink-0">
                            Open →
                          </span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
              ) : null}

              {/* Real Recommended Recorded Lectures (Matched ONLY to Weak Topics) */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Play className="w-4 h-4 text-rose-600" />
                  Recommended Recorded Lectures (Weak Topics)
                </h3>
                {Array.isArray(assessmentProfile.recommendedLectures) &&
                assessmentProfile.recommendedLectures.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {assessmentProfile.recommendedLectures.map((lec, idx) => (
                      <div
                        key={lec.id || idx}
                        className="rounded-xl border border-slate-200 p-4 bg-slate-50/60 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 mb-1.5">
                            Target Weak Topic: {lec.matchedTopic}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900">
                            {lec.title}
                          </h4>
                          {lec.instructor ? (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {lec.instructor}
                              {lec.duration ? ` • ${lec.duration}` : ''}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveLectureModal(lec)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Watch Lecture
                          </button>
                          {lec.playlistUrl || lec.youtubeUrl ? (
                            <a
                              href={lec.youtubeUrl || lec.playlistUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-700"
                            >
                              YouTube
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    {(assessmentProfile.weakTopics || []).length === 0 &&
                    (assessmentProfile.needsImprovementTopics || []).length === 0
                      ? 'No remedial lectures needed—you performed strongly across all tested topics!'
                      : 'No recorded YouTube lectures matching your weak topics are linked in the Admin Panel for this chapter yet. Review the recommended original textbook pages above.'}
                  </p>
                )}
              </div>

              {/* Preparation Suggestions */}
              {Array.isArray(
                assessmentProfile.aiLearningPlan?.preparationSuggestions,
              ) &&
              assessmentProfile.aiLearningPlan.preparationSuggestions.length >
                0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    AI Preparation Suggestions
                  </h3>
                  <ul className="space-y-1.5">
                    {assessmentProfile.aiLearningPlan.preparationSuggestions.map(
                      (tip, i) => (
                        <li
                          key={i}
                          className="text-xs text-slate-700 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              ) : null}

              {/* Unlock & Return CTA */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  {customPrompt.trim() ? (
                    <>
                      Your saved prompt is ready:{' '}
                      <strong className="text-indigo-700">
                        &ldquo;{customPrompt.trim()}&rdquo;
                      </strong>
                    </>
                  ) : (
                    'Your Personalized Practice Quiz section is now unlocked.'
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStage('PRACTICE');
                    setTimeout(() => {
                      practiceSectionRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }, 80);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm"
                >
                  <Unlock className="w-4 h-4" />
                  Return to Personalized Practice Quiz
                </button>
              </div>
            </div>
          ) : null}

          {/* =============================================================== */}
          {/* SECTION D: EXISTING TOPICS + PERSONALIZED PRACTICE QUIZ SECTION */}
          {/* =============================================================== */}
          {selectedChapter ? (
            <div ref={practiceSectionRef} className="space-y-6">
              {/* Personalized Practice Result Card (After Submitting a Personalized Quiz) */}
              {personalizedResult ? (
                <div className="bg-white rounded-2xl border-2 border-emerald-200 shadow-sm p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
                        <Award className="w-3.5 h-3.5" />
                        Personalized Practice Quiz Completed
                      </span>
                      <h2 className="text-xl font-bold text-slate-900">
                        New Score: {personalizedResult.percentage}% (
                        {personalizedResult.correctCount}/
                        {personalizedResult.totalQuestions})
                      </h2>
                      <p className="text-xs text-slate-600 mt-1">
                        Compared to General Assessment Baseline (
                        {personalizedResult.baselineScore}%):{' '}
                        <strong
                          className={
                            personalizedResult.deltaFromBaseline >= 0
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }
                        >
                          {personalizedResult.deltaFromBaseline >= 0
                            ? `+${personalizedResult.deltaFromBaseline}% Improvement`
                            : `${personalizedResult.deltaFromBaseline}%`}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {personalizedResult.weakTopics?.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const weakPrompt = `Generate a personalized practice quiz focusing on my weak topics: ${personalizedResult.weakTopics.join(', ')}`;
                            handleCustomPromptChange(weakPrompt);
                            handleGeneratePersonalizedQuiz(weakPrompt);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                        >
                          <Target className="w-3.5 h-3.5" />
                          Practice Weak Topics Again
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setActiveStage('ANALYSIS')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                      >
                        View AI Learning Plan
                      </button>
                    </div>
                  </div>

                  {personalizedResult.aiFeedback ? (
                    <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-4 text-sm text-slate-800 leading-relaxed">
                      <strong>PaperPilot AI Feedback:</strong>{' '}
                      {personalizedResult.aiFeedback}
                    </div>
                  ) : null}

                  {/* Topic Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(personalizedResult.topicBreakdown || []).map((t, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {t.topic}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {t.correct}/{t.total} correct
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full border ${getStatusBadgeClasses(
                            t.status,
                          )}`}
                        >
                          {t.percentage}% • {t.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Recommended Lectures for Remaining Weak Topics */}
                  {Array.isArray(personalizedResult.recommendedLectures) &&
                  personalizedResult.recommendedLectures.length > 0 ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Recommended Lectures for Remaining Weak Topics
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {personalizedResult.recommendedLectures.map((lec, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setActiveLectureModal(lec)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold hover:bg-rose-100"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {lec.title} ({lec.matchedTopic})
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Review Toggle */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowPersonalizedReview((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      {showPersonalizedReview
                        ? 'Hide Answer Review'
                        : 'Review Questions, Answers & Textbook Pages'}
                      {showPersonalizedReview ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showPersonalizedReview ? (
                      <div className="mt-3 space-y-3">
                        {(personalizedResult.questionReview || []).map(
                          (item, idx) => (
                            <div
                              key={item.questionId || idx}
                              className={`rounded-xl border p-4 space-y-1.5 ${
                                item.isCorrect
                                  ? 'bg-emerald-50/40 border-emerald-200'
                                  : 'bg-rose-50/40 border-rose-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-800">
                                  Q{idx + 1}. {item.topic}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleJumpToPdfPage(item.sourcePdfPage)
                                  }
                                  className="text-[11px] font-semibold text-indigo-600 hover:underline"
                                >
                                  Read PDF p.{item.sourcePdfPage}
                                </button>
                              </div>
                              <p className="text-sm font-medium text-slate-900">
                                {item.question}
                              </p>
                              <p className="text-xs text-slate-700">
                                <strong>Your Answer:</strong>{' '}
                                {item.selectedAnswerIndex !== null
                                  ? item.options?.[item.selectedAnswerIndex]
                                  : 'Unanswered'}
                              </p>
                              <p className="text-xs text-emerald-700">
                                <strong>Correct Answer:</strong>{' '}
                                {item.options?.[item.correctAnswerIndex]}
                              </p>
                              {item.explanation ? (
                                <p className="text-xs text-slate-600">
                                  <strong>Explanation:</strong>{' '}
                                  {item.explanation}
                                </p>
                              ) : null}
                            </div>
                          ),
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Extracted Chapter Topics (Preserved!) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Extracted Chapter Topics ({chapterTopics.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select one, multiple, or all topics from Chapter{' '}
                      {selectedChapter.number} — or jump directly to any
                      topic&apos;s original textbook page.
                    </p>
                  </div>

                  {chapterTopics.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPracticeTopics(
                            chapterTopics.map((t) => t.topicName),
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        Select All Topics
                      </button>
                      {selectedPracticeTopics.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedPracticeTopics([])}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold hover:bg-slate-200"
                        >
                          Clear ({selectedPracticeTopics.length})
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {chapterTopics.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {chapterTopics.map((t) => {
                      const isChecked = selectedPracticeTopics.includes(
                        t.topicName,
                      );
                      return (
                        <div
                          key={t.id}
                          onClick={() => togglePracticeTopic(t.topicName)}
                          className={`p-3.5 rounded-xl border-2 cursor-pointer transition space-y-2 ${
                            isChecked
                              ? 'border-indigo-500 bg-indigo-50/50'
                              : 'border-slate-200 hover:border-indigo-300 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="mt-1 rounded text-indigo-600 focus:ring-indigo-500"
                              />
                              <span className="text-sm font-bold text-slate-900 leading-snug">
                                {t.topicName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleJumpToPdfPage(t.startPdfPage);
                              }}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 shrink-0"
                            >
                              p.{t.startPdfPage}
                              {t.endPdfPage !== t.startPdfPage
                                ? `–${t.endPdfPage}`
                                : ''}
                            </button>
                          </div>
                          {t.summary ? (
                            <p className="text-xs text-slate-500 line-clamp-2">
                              {t.summary}
                            </p>
                          ) : null}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {t.definitionsCount > 0 ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {t.definitionsCount} Defs
                              </span>
                            ) : null}
                            {t.formulasCount > 0 ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {t.formulasCount} Formulas
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Topics for this chapter will be read directly from the
                    original uploaded textbook pages. You can enter any topic
                    name freely in the Personalized Practice Quiz box below.
                  </p>
                )}
              </div>

              {/* Personalized Practice Quiz Section (Previously Custom AI Prompt — Difficulty Calibration REMOVED!) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        Personalized Practice Quiz (Custom AI Prompt)
                      </h2>
                      {assessmentCompleted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                          <Unlock className="w-3 h-3" />
                          Unlocked • AI Auto-Calibrated Difficulty
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
                          <Lock className="w-3 h-3" />
                          General Assessment Required First
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Type any topic name(s) from Chapter{' '}
                      {selectedChapter.number} without numbering. PaperPilot AI
                      automatically calibrates difficulty from your General
                      Assessment results, weak topics, and past mistakes.
                    </p>
                  </div>

                  {assessmentCompleted ? (
                    <button
                      type="button"
                      onClick={() => setActiveStage('ANALYSIS')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      View Assessment Analysis ({assessmentProfile?.overallScore}
                      %) →
                    </button>
                  ) : null}
                </div>

                {/* Personalization Status Strip (Replaces Removed Difficulty Calibration Controls) */}
                {assessmentCompleted && assessmentProfile ? (
                  <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-bold text-indigo-900">
                        AI Auto-Difficulty Active (Based on Your{' '}
                        {assessmentProfile.overallScore}% General Assessment)
                      </div>
                      <div className="text-indigo-700">
                        {assessmentProfile.weakTopics?.length > 0
                          ? `Prioritizing weak topics (${assessmentProfile.weakTopics
                              .slice(0, 3)
                              .join(', ')}) from foundational concepts upward.`
                          : 'Focusing on challenging conceptual and application questions across your requested topics.'}
                      </div>
                    </div>
                    {assessmentProfile.strongTopics?.length > 0 ? (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 font-semibold">
                        Avoiding basic repeats on {assessmentProfile.strongTopics.length}{' '}
                        strong {assessmentProfile.strongTopics.length === 1 ? 'topic' : 'topics'}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {/* Custom Prompt Input (Saved & Restored Automatically!) */}
                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={customPrompt}
                    onChange={(e) => handleCustomPromptChange(e.target.value)}
                    placeholder={`e.g. "Give me a quiz from ${
                      chapterTopics[0]?.topicName || selectedChapter.title
                    }" or "Test me on definitions, formulas and numericals from Chapter ${
                      selectedChapter.number
                    }"`}
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />

                  {/* Quick Prompt Chips */}
                  <div className="flex flex-wrap gap-2">
                    {assessmentCompleted &&
                    assessmentProfile?.weakTopics?.length > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleCustomPromptChange(
                            `Generate a personalized practice quiz from my weak topics: ${assessmentProfile.weakTopics.join(', ')}`,
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                      >
                        Practice my weak topics ({assessmentProfile.weakTopics.length})
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        handleCustomPromptChange(
                          `Generate a quiz from ${
                            chapterTopics[0]?.topicName || selectedChapter.title
                          }.`,
                        )
                      }
                      className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                    >
                      Generate a quiz from{' '}
                      {chapterTopics[0]?.topicName || selectedChapter.title}.
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCustomPromptChange(
                          `Generate a quiz from all topics in Chapter ${selectedChapter.number}.`,
                        )
                      }
                      className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                    >
                      Generate a quiz from all topics in Chapter{' '}
                      {selectedChapter.number}.
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCustomPromptChange(
                          `Test my understanding of the exercises in Chapter ${selectedChapter.number}.`,
                        )
                      }
                      className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                    >
                      Test my understanding of the exercises in Chapter{' '}
                      {selectedChapter.number}.
                    </button>
                  </div>
                </div>

                {/* Out-of-Chapter Guardrail Suggestion Box */}
                {outOfChapterWarning ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
                    <div className="text-xs font-bold text-amber-900">
                      {outOfChapterWarning.message}
                    </div>
                    {outOfChapterWarning.suggestedTopics?.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {outOfChapterWarning.suggestedTopics.map((topic) => (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => {
                              handleCustomPromptChange(
                                `Generate a quiz from ${topic}`,
                              );
                              setOutOfChapterWarning(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          >
                            Try: {topic}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Number of Questions + Generate Button (ZERO Difficulty Level Buttons!) */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold text-slate-600">
                      Number of Questions
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {[5, 10, 15, 20].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setQuestionCount(num)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                            questionCount === num
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {num} Questions
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleGeneratePersonalizedQuiz()}
                    disabled={generatingPersonalized}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-md shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-60 transition"
                  >
                    {generatingPersonalized ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating Personalized Quiz...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Generate Classic AI Quiz
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* RIGHT SIDEBAR COLUMN (3 cols) */}
        <div className="xl:col-span-3 space-y-5">
          {/* Chapter Improvement Tracker */}
          {assessmentCompleted && assessmentProfile ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Chapter Progress
                </h3>
                <span className="text-xs font-bold text-indigo-700">
                  Baseline {assessmentProfile.overallScore}%
                </span>
              </div>

              <div className="space-y-2">
                {(assessmentProfile.improvementHistory || [])
                  .slice(-5)
                  .reverse()
                  .map((h, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-800 truncate">
                          {h.type === 'GENERAL_ASSESSMENT'
                            ? 'General Assessment'
                            : 'Personalized Practice'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {h.date
                            ? new Date(h.date).toLocaleDateString()
                            : 'Recent'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-slate-900 block">
                          {h.score}%
                        </span>
                        {h.type === 'PERSONALIZED_PRACTICE' &&
                        typeof h.deltaFromBaseline === 'number' ? (
                          <span
                            className={`text-[10px] font-bold ${
                              h.deltaFromBaseline >= 0
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                            }`}
                          >
                            {h.deltaFromBaseline >= 0
                              ? `+${h.deltaFromBaseline}%`
                              : `${h.deltaFromBaseline}%`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
              </div>

              {assessmentHistory.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveStage('ASSESSMENT')}
                  className="w-full py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake General Assessment
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Recent Quiz History (Preserved!) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-600" />
              Recent Quiz History ({recentHistory.length})
            </h3>

            {recentHistory.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No quizzes taken yet. Complete your General Assessment to unlock
                personalized textbook quizzes!
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentHistory.map((item, idx) => {
                  const pct = Number(item.percentage) || 0;
                  const delta = item.improvementDelta;
                  return (
                    <div
                      key={item._id || item.id || idx}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {item.subject} ({item.className})
                        </span>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            pct >= 75
                              ? 'bg-emerald-100 text-emerald-800'
                              : pct >= 50
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 truncate">
                        {item.chapter || item.topic}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {item.sourceType === 'GENERAL_ASSESSMENT'
                            ? 'General Assessment'
                            : item.sourceType === 'PERSONALIZED_PRACTICE'
                              ? 'Personalized'
                              : item.difficulty || 'Quiz'}{' '}
                          • {item.correctCount}/{item.totalQuestions}
                        </span>
                        {typeof delta === 'number' && delta !== 0 ? (
                          <span
                            className={`font-bold ${
                              delta > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {delta > 0 ? `+${delta}%` : `${delta}%`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Embedded YouTube Recorded Lecture Modal */}
      {activeLectureModal ? (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Weak Topic Lecture • {activeLectureModal.matchedTopic}
                </span>
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {activeLectureModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLectureModal(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-black">
              {getYoutubeEmbedUrl(
                activeLectureModal.youtubeUrl || activeLectureModal.playlistUrl,
                activeLectureModal.playlistId,
              ) ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={getYoutubeEmbedUrl(
                      activeLectureModal.youtubeUrl ||
                        activeLectureModal.playlistUrl,
                      activeLectureModal.playlistId,
                    )}
                    title={activeLectureModal.title}
                    className="w-full h-full rounded-lg"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="py-12 text-center text-white space-y-3">
                  <p className="text-sm">
                    Open this recorded lecture directly on YouTube:
                  </p>
                  <a
                    href={
                      activeLectureModal.youtubeUrl ||
                      activeLectureModal.playlistUrl
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
                  >
                    Open Lecture
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}