'use client';

import {
  Suspense,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Bot,
  BookOpen,
  Calculator,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  FileText,
  PlayCircle,
  Video,
  Sparkles,
  Globe,
  Loader2,
  X,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';
import ChapterPdfViewer from '@/components/ChapterPdfViewer';

function YoutubeIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function cleanMathDisplay(raw) {
  return String(raw || '')
    .replace(/\$\$/g, '')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1 / $2)')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\cdot/g, '·')
    .replace(/\$([^$\n]{1,120})\$/g, '$1');
}

function toYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const listId = parsed.searchParams.get('list');
    const vId =
      parsed.searchParams.get('v') ||
      (host === 'youtu.be'
        ? parsed.pathname.replace(/^\//, '').split('/')[0]
        : '') ||
      (parsed.pathname.startsWith('/shorts/')
        ? parsed.pathname.split('/')[2] || ''
        : '') ||
      (parsed.pathname.startsWith('/embed/')
        ? parsed.pathname.split('/')[2] || ''
        : '');

    if (vId && listId) {
      return `https://www.youtube.com/embed/${vId}?list=${listId}`;
    }
    if (vId) {
      return `https://www.youtube.com/embed/${vId}`;
    }
    if (listId) {
      return `https://www.youtube.com/embed/videoseries?list=${listId}`;
    }
    return '';
  } catch {
    return '';
  }
}

function FormattedMessageContent({ text }) {
  const cleaned = cleanMathDisplay(text);
  const lines = cleaned.split('\n');

  const renderInlineBold = (line) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div dir="auto" className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="font-extrabold text-sm text-indigo-900 pt-1.5"
            >
              {renderInlineBold(trimmed.replace(/^###\s+/, ''))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="font-extrabold text-base text-slate-900 pt-2"
            >
              {renderInlineBold(trimmed.replace(/^##\s+/, ''))}
            </h3>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-indigo-500 font-bold mt-0.5">•</span>
              <span className="flex-1">
                {renderInlineBold(trimmed.replace(/^[-*•]\s+/, ''))}
              </span>
            </div>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

const STARTER_PROMPTS = [
  'Explain this chapter in simple words',
  'Is chapter ko Urdu mein samjhao',
  'Is chapter ko Roman Urdu mein samjhao',
  'List all important definitions and formulas',
  'Give a real-life example for this topic',
];

const FOLLOWUP_CHIPS = [
  'Urdu mein samjhao',
  'Roman Urdu mein batao',
  'Make it easier',
  'Give me a real-life example',
  'Summarize this topic',
  'Ask me 3 practice questions',
];

const EXERCISE_MODES = [
  { id: 'COMPLETE_EXERCISE', label: 'Complete Exercise' },
  { id: 'MCQ', label: 'MCQs Only' },
  { id: 'SHORT', label: 'Short Questions' },
  { id: 'LONG', label: 'Long Questions' },
  { id: 'NUMERICAL', label: 'Numericals' },
  { id: 'SPECIFIC', label: 'Specific Question' },
];

function StudyAssistantContent() {
  const searchParams = useSearchParams();
  const chatBottomRef = useRef(null);
  const initialQueryAppliedRef = useRef(false);

  // Dynamic Catalog State (ONLY actually uploaded published textbooks!)
  const [catalogClasses, setCatalogClasses] = useState([]);
  const [boards, setBoards] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedClassName, setSelectedClassName] = useState('');
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [chapters, setChapters] = useState([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');

  // Mode & Language
  const [activeTab, setActiveTab] = useState('TUTOR'); // 'TUTOR' | 'EXERCISE'
  const [languagePreference, setLanguagePreference] = useState('AUTO');

  // Chat State
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [error, setError] = useState('');

  // Lectures Sidebar & Player Modal
  const [recommendedLectures, setRecommendedLectures] = useState([]);
  const [activeLectureModal, setActiveLectureModal] = useState(null);

  // PDF Viewer Modal
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfJumpPage, setPdfJumpPage] = useState(null);

  // Exercise Solver State
  const [exerciseMode, setExerciseMode] = useState('COMPLETE_EXERCISE');
  const [extractedExercises, setExtractedExercises] = useState([]);
  const [exerciseCounts, setExerciseCounts] = useState({});
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [specificQuestionText, setSpecificQuestionText] = useState('');
  const [solvingExercise, setSolvingExercise] = useState(false);
  const [exerciseResult, setExerciseResult] = useState(null);

  // Load Dynamic Catalog + Sessions
  const loadInitialData = useCallback(async () => {
    setLoadingCatalog(true);
    setError('');
    try {
      const [catRes, sessRes] = await Promise.all([
        apiFetch('/study-assistant/catalog'),
        apiFetch('/study-assistant/sessions').catch(() => []),
      ]);

      const clsList = Array.isArray(catRes?.classes) ? catRes.classes : [];
      const bds = Array.isArray(catRes?.boards) ? catRes.boards : [];
      setCatalogClasses(clsList);
      setBoards(bds);
      setSessions(Array.isArray(sessRes) ? sessRes : []);

      if (clsList.length > 0 && !initialQueryAppliedRef.current) {
        initialQueryAppliedRef.current = true;
        const qpClass = searchParams?.get('className') || '';
        const qpBookId = searchParams?.get('bookId') || '';
        const qpSubject = searchParams?.get('subject') || '';
        const qpTab = searchParams?.get('tab') || '';

        if (qpTab === 'EXERCISE' || qpTab === 'exercise') {
          setActiveTab('EXERCISE');
        }

        let matchedClass =
          clsList.find(
            (c) =>
              qpClass &&
              c.className.toLowerCase() === qpClass.trim().toLowerCase(),
          ) ||
          clsList.find((c) =>
            (c.books || []).some((b) => qpBookId && b.id === qpBookId),
          ) ||
          clsList.find((c) => c.className === catRes?.defaultClassName) ||
          clsList[0];

        setSelectedClassName(matchedClass.className);

        const classBooks = matchedClass.books || [];
        let matchedBook =
          classBooks.find((b) => qpBookId && b.id === qpBookId) ||
          classBooks.find(
            (b) =>
              qpSubject &&
              b.subjectName.toLowerCase() === qpSubject.trim().toLowerCase(),
          ) ||
          classBooks[0];

        if (matchedBook) {
          setSelectedBookId(matchedBook.id);
        }
      }
    } catch (err) {
      setError(err.message || 'Could not load uploaded textbooks catalog.');
    } finally {
      setLoadingCatalog(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const activeClassObj = useMemo(
    () =>
      catalogClasses.find((c) => c.className === selectedClassName) ||
      catalogClasses[0] ||
      null,
    [catalogClasses, selectedClassName],
  );

  const availableBooks = useMemo(() => {
    const books = Array.isArray(activeClassObj?.books)
      ? activeClassObj.books
      : [];
    if (!selectedBoardId) return books;
    const filtered = books.filter(
      (b) => !b.boardId || b.boardId === selectedBoardId,
    );
    return filtered.length > 0 ? filtered : books;
  }, [activeClassObj, selectedBoardId]);

  const activeBookObj = useMemo(
    () =>
      availableBooks.find((b) => b.id === selectedBookId) ||
      availableBooks[0] ||
      null,
    [availableBooks, selectedBookId],
  );

  // Sync selectedBookId whenever class/board changes
  useEffect(() => {
    if (
      availableBooks.length > 0 &&
      !availableBooks.some((b) => b.id === selectedBookId)
    ) {
      setSelectedBookId(availableBooks[0].id);
    }
  }, [availableBooks, selectedBookId]);

  // Load real synced chapters strictly for activeBookObj
  const loadBookChapters = useCallback(
    async (bookId) => {
      if (!bookId) {
        setChapters([]);
        setSelectedChapterId('');
        return;
      }
      setLoadingChapters(true);
      setError('');
      try {
        const res = await apiFetch(
          `/study-assistant/books/${bookId}/chapters`,
        );
        const chList = Array.isArray(res?.chapters) ? res.chapters : [];
        setChapters(chList);

        const qpChapterId = searchParams?.get('chapterId') || '';
        const qpChapterTitle = searchParams?.get('chapter') || '';

        const matched =
          chList.find((c) => qpChapterId && c.id === qpChapterId) ||
          chList.find(
            (c) =>
              qpChapterTitle &&
              c.title.toLowerCase() === qpChapterTitle.trim().toLowerCase(),
          ) ||
          chList[0] ||
          null;

        setSelectedChapterId(matched ? matched.id : '');
        setSelectedTopic('');
        setExerciseResult(null);
        setExtractedExercises([]);
      } catch (err) {
        setError(err.message || 'Could not load chapters for this textbook.');
        setChapters([]);
        setSelectedChapterId('');
      } finally {
        setLoadingChapters(false);
      }
    },
    [searchParams],
  );

  useEffect(() => {
    if (activeBookObj?.id) {
      loadBookChapters(activeBookObj.id);
    }
  }, [activeBookObj?.id, loadBookChapters]);

  const activeChapterObj = useMemo(
    () => chapters.find((c) => c.id === selectedChapterId) || chapters[0] || null,
    [chapters, selectedChapterId],
  );

  const chapterTopics = useMemo(() => {
    if (!activeChapterObj) return [];
    if (Array.isArray(activeChapterObj.topics) && activeChapterObj.topics.length > 0) {
      return activeChapterObj.topics;
    }
    return [];
  }, [activeChapterObj]);

  // Load matched recorded lectures (uploaded videos + YouTube) for selected chapter
  useEffect(() => {
    if (!activeBookObj || !activeChapterObj) {
      setRecommendedLectures([]);
      return;
    }
    const params = new URLSearchParams({
      className: activeBookObj.className || '',
      subjectName: activeBookObj.subjectName || '',
      bookId: activeBookObj.id || '',
      chapterId: activeChapterObj.id || '',
      chapterNumber: String(activeChapterObj.number || ''),
      chapterTitle: activeChapterObj.title || '',
      topic: selectedTopic || '',
    });

    apiFetch(`/study-assistant/lectures?${params.toString()}`)
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.lectures)
            ? res.lectures
            : [];
        setRecommendedLectures(list);
      })
      .catch(() => setRecommendedLectures([]));
  }, [activeBookObj, activeChapterObj, selectedTopic]);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  // Start a fresh chat session when switching Class / Book / Chapter via dropdowns
  const startFreshChat = () => {
    setActiveSessionId('');
    setMessages([]);
    setError('');
  };

  const handleClassSelect = (newClassName) => {
    setSelectedClassName(newClassName);
    const cls = catalogClasses.find((c) => c.className === newClassName);
    const firstBook = cls?.books?.[0];
    setSelectedBookId(firstBook?.id || '');
    setSelectedChapterId('');
    setSelectedTopic('');
    startFreshChat();
  };

  const handleBookSelect = (newBookId) => {
    setSelectedBookId(newBookId);
    setSelectedChapterId('');
    setSelectedTopic('');
    startFreshChat();
  };

  const handleChapterSelect = (newChapterId) => {
    setSelectedChapterId(newChapterId);
    setSelectedTopic('');
    setExerciseResult(null);
    setExtractedExercises([]);
    startFreshChat();
  };

  const handleLoadSession = (sess) => {
    setActiveSessionId(sess.id);
    setMessages(Array.isArray(sess.messages) ? sess.messages : []);
    setError('');
    setActiveTab('TUTOR');

    // Also align dropdowns to the saved session's book/chapter if present in catalog
    if (sess.className && catalogClasses.some((c) => c.className === sess.className)) {
      setSelectedClassName(sess.className);
    }
    if (sess.bookId) {
      setSelectedBookId(sess.bookId);
    }
    if (sess.chapterId) {
      setSelectedChapterId(sess.chapterId);
    }
  };

  const handleDeleteSession = async (e, sessId) => {
    e.stopPropagation();
    try {
      await apiFetch(`/study-assistant/sessions/${sessId}`, {
        method: 'DELETE',
      });
      setSessions((prev) => prev.filter((s) => s.id !== sessId));
      if (activeSessionId === sessId) {
        startFreshChat();
      }
    } catch (err) {
      setError(err.message || 'Could not delete chat session.');
    }
  };

  const handleSendMessage = async (overridePrompt) => {
    const promptText = String(
      typeof overridePrompt === 'string' ? overridePrompt : inputText,
    ).trim();
    if (!promptText || sending) return;

    if (!activeBookObj || !activeChapterObj) {
      setError('Please select an uploaded textbook and chapter first.');
      return;
    }

    setError('');
    setSending(true);
    if (typeof overridePrompt !== 'string') {
      setInputText('');
    }

    const optimisticUserMsg = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: promptText,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await apiFetch('/study-assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: activeSessionId || undefined,
          bookId: activeBookObj.id,
          chapterId: activeChapterObj.id,
          topic: selectedTopic || '',
          message: promptText,
          languagePreference,
        }),
      });

      if (res?.sessionId) {
        setActiveSessionId(res.sessionId);
      }

      if (res?.reply) {
        setMessages((prev) => [...prev, res.reply]);
        if (
          Array.isArray(res.reply.recommendedLectures) &&
          res.reply.recommendedLectures.length > 0
        ) {
          setRecommendedLectures(res.reply.recommendedLectures);
        }
      }

      // Refresh sidebar sessions silently
      apiFetch('/study-assistant/sessions')
        .then((s) => {
          if (Array.isArray(s)) setSessions(s);
        })
        .catch(() => { });
    } catch (err) {
      setError(
        err.message ||
        'Something went wrong while reaching the AI Tutor. Please try again.',
      );
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  // Exercise Solver Load & Solve
  const loadChapterExercises = useCallback(
    async (forceRefresh = false) => {
      if (!activeBookObj?.id || !activeChapterObj?.id) return;
      setLoadingExercises(true);
      setError('');
      try {
        const res = await apiFetch(
          `/study-assistant/books/${activeBookObj.id}/chapters/${activeChapterObj.id}/exercises?refresh=${forceRefresh ? 'true' : 'false'}`,
        );
        setExtractedExercises(
          Array.isArray(res?.exercises) ? res.exercises : [],
        );
        setExerciseCounts(res?.counts || {});
        if (
          Array.isArray(res?.recommendedLectures) &&
          res.recommendedLectures.length > 0
        ) {
          setRecommendedLectures(res.recommendedLectures);
        }
      } catch (err) {
        setError(err.message || 'Could not load chapter exercise questions.');
      } finally {
        setLoadingExercises(false);
      }
    },
    [activeBookObj?.id, activeChapterObj?.id],
  );

  useEffect(() => {
    if (
      activeTab === 'EXERCISE' &&
      activeBookObj?.id &&
      activeChapterObj?.id &&
      extractedExercises.length === 0
    ) {
      loadChapterExercises(false);
    }
  }, [
    activeTab,
    activeBookObj?.id,
    activeChapterObj?.id,
    extractedExercises.length,
    loadChapterExercises,
  ]);

  const handleSolveExercise = async () => {
    if (!activeBookObj?.id || !activeChapterObj?.id) return;
    setSolvingExercise(true);
    setError('');
    try {
      const solveLang =
        languagePreference === 'AUTO' ? 'ENGLISH' : languagePreference;
      const res = await apiFetch('/study-assistant/solve-exercise', {
        method: 'POST',
        body: JSON.stringify({
          bookId: activeBookObj.id,
          chapterId: activeChapterObj.id,
          mode: exerciseMode,
          exerciseId:
            exerciseMode === 'SPECIFIC' ? selectedExerciseId || undefined : undefined,
          specificQuestionText:
            exerciseMode === 'SPECIFIC'
              ? specificQuestionText.trim() || undefined
              : undefined,
          languagePreference: solveLang,
        }),
      });
      setExerciseResult(res);
    } catch (err) {
      setError(err.message || 'Could not solve chapter exercise right now.');
    } finally {
      setSolvingExercise(false);
    }
  };

  const handleCopy = (id, text) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(cleanMathDisplay(text));
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1600);
    }
  };

  const openPdfAtPage = (pageNum) => {
    setPdfJumpPage(pageNum || activeChapterObj?.startPdfPage || 1);
    setPdfModalOpen(true);
  };

  const renderLectureButton = (lec, compact = false) => {
    const isUploadedVideo =
      lec.linkType === 'uploaded_video' ||
      (Boolean(lec.videoUrl) && !lec.youtubeUrl);

    return (
      <button
        key={`${lec.id}-${lec.title}`}
        type="button"
        onClick={() => setActiveLectureModal(lec)}
        className={`inline-flex items-center gap-1.5 rounded-xl border text-left transition-colors ${compact ? 'px-3 py-1.5 text-xs font-bold' : 'w-full p-3 text-xs'
          } ${isUploadedVideo
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
            : 'bg-rose-50/70 border-rose-200 text-rose-700 hover:bg-rose-100/70'
          }`}
      >
        {isUploadedVideo ? (
          <Video className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <PlayCircle className="w-4 h-4 text-rose-600 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-bold truncate">
            {compact ? `Watch: ${lec.topic || lec.title}` : lec.topic || lec.title}
          </div>
          {!compact && (
            <div className="text-[11px] opacity-80 truncate">
              {isUploadedVideo
                ? lec.description || 'Teacher Recorded Video'
                : lec.matchReason || 'YouTube Lecture'}
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            AI Study Assistant &amp; Textbook Exercise Solver
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Chat naturally in English, Urdu (اردو), or Roman Urdu — strictly grounded in your uploaded textbooks with real chapters, PDF citations &amp; matched video lectures.
          </p>
        </div>

        {activeBookObj && activeChapterObj && (
          <button
            type="button"
            onClick={() => openPdfAtPage(activeChapterObj.startPdfPage)}
            className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            Open Chapter PDF (p.{activeChapterObj.startPdfPage}–
            {activeChapterObj.endPdfPage})
          </button>
        )}
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError('')}
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP DYNAMIC SELECTOR BAR */}
      <Card className="p-4 sm:p-5 space-y-4">
        {loadingCatalog ? (
          <div className="py-4 text-xs text-slate-500 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            Loading uploaded textbooks catalog...
          </div>
        ) : catalogClasses.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No textbooks have been uploaded yet. Ask your Admin to upload a textbook PDF in Books Management.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* 1. Class */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  1. Class (Uploaded)
                </label>
                <select
                  value={selectedClassName}
                  onChange={(e) => handleClassSelect(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {catalogClasses.map((cls) => (
                    <option key={cls.className} value={cls.className}>
                      {cls.className} ({cls.booksCount}{' '}
                      {cls.booksCount === 1 ? 'book' : 'books'})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Board */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  2. Education Board
                </label>
                <select
                  value={selectedBoardId}
                  onChange={(e) => setSelectedBoardId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">All Boards</option>
                  {boards.map((bd) => (
                    <option key={bd.id} value={bd.id}>
                      {bd.shortName || bd.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Subject & Uploaded Book */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  3. Subject &amp; Uploaded Book
                </label>
                <select
                  value={activeBookObj?.id || ''}
                  onChange={(e) => handleBookSelect(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  {availableBooks.map((bk) => (
                    <option key={bk.id} value={bk.id}>
                      {bk.subjectName} — {bk.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Textbook Chapter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  4. Textbook Chapter
                </label>
                <select
                  value={activeChapterObj?.id || ''}
                  onChange={(e) => handleChapterSelect(e.target.value)}
                  disabled={loadingChapters || chapters.length === 0}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold disabled:opacity-60"
                >
                  {loadingChapters ? (
                    <option value="">Loading chapters...</option>
                  ) : chapters.length === 0 ? (
                    <option value="">No chapters synced yet</option>
                  ) : (
                    chapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Ch {ch.number}: {ch.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* 5. Focus Topic */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  5. Focus Topic (Optional)
                </label>
                <select
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="">Entire Chapter</option>
                  {chapterTopics.map((tp, idx) => (
                    <option key={`${tp}-${idx}`} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode Switch + Language Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('TUTOR')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'TUTOR'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  <Bot className="w-4 h-4" />
                  AI Textbook Tutor (Ask Anything)
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('EXERCISE')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'EXERCISE'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  <Calculator className="w-4 h-4" />
                  Complete Exercise Solver
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-600">
                  Language:
                </span>
                <select
                  value={languagePreference}
                  onChange={(e) => setLanguagePreference(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="AUTO">Auto (Match My Prompt)</option>
                  <option value="ENGLISH">Board Exam English</option>
                  <option value="SIMPLE_ENGLISH">Simple English</option>
                  <option value="URDU">Urdu (اردو)</option>
                  <option value="ROMAN_URDU">Roman Urdu</option>
                </select>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* MAIN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: CHAT HISTORY + RECOMMENDED LECTURES */}
        <div className="lg:col-span-3 space-y-4">
          <Card className="p-4 space-y-3">
            <button
              type="button"
              onClick={startFreshChat}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Study Chat
            </button>

            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                Saved Chat History
              </p>
              {sessions.length === 0 ? (
                <p className="text-xs text-slate-400 px-1 py-2">
                  Your saved conversations will appear here.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {sessions.map((sess) => {
                    const isActive = sess.id === activeSessionId;
                    return (
                      <div
                        key={sess.id}
                        onClick={() => handleLoadSession(sess)}
                        className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl cursor-pointer text-xs transition-colors ${isActive
                          ? 'bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold'
                          : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                          }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <MessageSquare className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                          <span className="truncate">{sess.title}</span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSession(e, sess.id)}
                          title="Delete Chat"
                          className="opacity-60 hover:opacity-100 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          {/* RECOMMENDED LECTURES (UPLOADED VIDEOS + YOUTUBE) */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-rose-600" />
                Recommended Lectures
              </h3>
              <Badge variant="neutral">{recommendedLectures.length}</Badge>
            </div>

            {recommendedLectures.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                No recorded video lectures linked to this chapter yet. Admin can upload videos or map YouTube lectures in Recorded Lectures.
              </p>
            ) : (
              <div className="space-y-2">
                {recommendedLectures.map((lec) =>
                  renderLectureButton(lec, false),
                )}
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT PANEL: AI TUTOR CHAT OR EXERCISE SOLVER */}
        <div className="lg:col-span-9">
          {activeTab === 'TUTOR' ? (
            <Card className="flex flex-col h-[680px] overflow-hidden">
              {/* Active Book/Chapter Strip */}
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {activeBookObj && activeChapterObj
                      ? `${activeBookObj.className} • ${activeBookObj.subjectName} • Ch ${activeChapterObj.number}: ${activeChapterObj.title}`
                      : 'Select a textbook & chapter to start'}
                  </span>
                </div>
                {activeChapterObj && (
                  <button
                    type="button"
                    onClick={() => openPdfAtPage(activeChapterObj.startPdfPage)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold shrink-0"
                  >
                    PDF p.{activeChapterObj.startPdfPage}–
                    {activeChapterObj.endPdfPage}
                  </button>
                )}
              </div>

              {/* Starter / Follow-up Quick Prompts */}
              <div className="px-4 py-2.5 border-b border-slate-100 bg-white flex items-center gap-2 overflow-x-auto">
                <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                {(messages.length > 0 ? FOLLOWUP_CHIPS : STARTER_PROMPTS).map(
                  (chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sending || !activeChapterObj}
                      onClick={() => handleSendMessage(chip)}
                      className="shrink-0 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ),
                )}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/30">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 py-10">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Bot className="w-7 h-7" />
                    </div>
                    <h3 className="font-extrabold text-base text-slate-900">
                      Ask Anything About This Chapter
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Chat naturally just like ChatGPT! Ask concepts, numericals, or examples in English,{' '}
                      <strong>Urdu (اردو)</strong>, or{' '}
                      <strong>Roman Urdu</strong> — and ask follow-ups like{' '}
                      <em>&quot;Urdu mein samjhao&quot;</em> or{' '}
                      <em>&quot;Give a real-life example&quot;</em> anytime.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-3.5 shadow-xs ${isUser
                            ? 'bg-indigo-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm space-y-3'
                            }`}
                        >
                          {isUser ? (
                            <p
                              dir="auto"
                              className="text-sm whitespace-pre-wrap leading-relaxed"
                            >
                              {msg.content}
                            </p>
                          ) : (
                            <>
                              <FormattedMessageContent text={msg.content} />

                              {/* Source Citations */}
                              {Array.isArray(msg.sourceCitations) &&
                                msg.sourceCitations.length > 0 && (
                                  <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                      Original Textbook Sources
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {msg.sourceCitations.map((cit, i) => (
                                        <button
                                          key={i}
                                          type="button"
                                          onClick={() =>
                                            openPdfAtPage(cit.pdfPage)
                                          }
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition-colors"
                                        >
                                          <FileText className="w-3.5 h-3.5" />
                                          View Original Page (PDF p.{cit.pdfPage}
                                          )
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                              {/* Matched Lectures inside Reply */}
                              {Array.isArray(msg.recommendedLectures) &&
                                msg.recommendedLectures.length > 0 && (
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    {msg.recommendedLectures
                                      .slice(0, 3)
                                      .map((lec) =>
                                        renderLectureButton(lec, true),
                                      )}
                                  </div>
                                )}
                            </>
                          )}

                          <div
                            className={`flex items-center justify-between gap-3 pt-1 text-[10px] ${isUser ? 'text-indigo-200' : 'text-slate-400'
                              }`}
                          >
                            <span>{msg.time || ''}</span>
                            {!isUser && (
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 hover:text-slate-700 font-semibold"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {sending && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-xs font-semibold text-slate-500 inline-flex items-center gap-2 shadow-xs">
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                      Thinking...
                    </div>
                  </div>
                )}

                <div ref={chatBottomRef} />
              </div>

              {/* Message Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="p-3.5 border-t border-slate-100 bg-white flex items-center gap-2.5"
              >
                <input
                  type="text"
                  dir="auto"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending || !activeChapterObj}
                  placeholder={
                    activeChapterObj
                      ? `Ask anything about Ch ${activeChapterObj.number}: ${activeChapterObj.title} (English, اردو, or Roman Urdu)...`
                      : 'Select a textbook chapter first...'
                  }
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-indigo-400 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim() || !activeChapterObj}
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                >
                  Send
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </Card>
          ) : (
            /* COMPLETE 6-MODE EXERCISE SOLVER TAB */
            <Card className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-indigo-600" />
                    Textbook Exercise Solver
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeBookObj && activeChapterObj
                      ? `${activeBookObj.className} ${activeBookObj.subjectName} — Ch ${activeChapterObj.number}: ${activeChapterObj.title}`
                      : 'Select a chapter above'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loadingExercises || !activeChapterObj}
                  onClick={() => loadChapterExercises(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingExercises ? 'animate-spin' : ''}`}
                  />
                  Re-Scan Exercise Questions
                </button>
              </div>

              {/* 6 Solve Modes */}
              <div className="flex flex-wrap gap-2">
                {EXERCISE_MODES.map((m) => {
                  const active = exerciseMode === m.id;
                  const count =
                    m.id === 'COMPLETE_EXERCISE'
                      ? exerciseCounts.ALL
                      : exerciseCounts[m.id];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setExerciseMode(m.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                      {m.label}
                      {typeof count === 'number' && count > 0
                        ? ` (${count})`
                        : ''}
                    </button>
                  );
                })}
              </div>

              {/* Specific Question Picker */}
              {exerciseMode === 'SPECIFIC' && (
                <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                  {extractedExercises.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                        Choose an Extracted Exercise Question
                      </label>
                      <select
                        value={selectedExerciseId}
                        onChange={(e) => setSelectedExerciseId(e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-medium"
                      >
                        <option value="">-- Or type your question below --</option>
                        {extractedExercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            [{ex.category}] {ex.questionNumber}:{' '}
                            {ex.questionText.slice(0, 110)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                      Or Type Specific Question Number / Text
                    </label>
                    <input
                      type="text"
                      value={specificQuestionText}
                      onChange={(e) => setSpecificQuestionText(e.target.value)}
                      placeholder="e.g. Numerical 1.4 or Short Question 2..."
                      className="w-full px-3 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={solvingExercise || !activeChapterObj}
                onClick={handleSolveExercise}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs disabled:opacity-50"
              >
                {solvingExercise ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Solving from Uploaded Textbook...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Generate Step-by-Step Solutions
                  </>
                )}
              </button>

              {/* Solutions Output */}
              {exerciseResult && (
                <div className="space-y-4 pt-2">
                  {exerciseResult.summaryNote && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                      {exerciseResult.summaryNote}
                    </div>
                  )}

                  {(exerciseResult.solutions || []).map((sol, idx) => (
                    <div
                      key={`${sol.questionNumber}-${idx}`}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="primary">
                            {sol.category || 'SOLUTION'}
                          </Badge>
                          <span className="text-xs font-extrabold text-slate-900">
                            {sol.questionNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openPdfAtPage(sol.pdfPage)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold hover:bg-indigo-100"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF p.{sol.pdfPage}
                        </button>
                      </div>

                      <p
                        dir="auto"
                        className="text-sm font-bold text-slate-900 leading-relaxed"
                      >
                        {sol.originalQuestion}
                      </p>

                      {sol.needsClarification ? (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                          {sol.clarificationMessage ||
                            'This question could not be clearly located in the selected chapter.'}
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                          {sol.givenData && (
                            <div className="p-2.5 rounded-xl bg-slate-50">
                              <span className="font-bold text-slate-900">
                                Given Data:{' '}
                              </span>
                              {cleanMathDisplay(sol.givenData)}
                            </div>
                          )}
                          {sol.required && (
                            <div className="p-2.5 rounded-xl bg-slate-50">
                              <span className="font-bold text-slate-900">
                                Required:{' '}
                              </span>
                              {cleanMathDisplay(sol.required)}
                            </div>
                          )}
                          {sol.formula && (
                            <div className="p-2.5 rounded-xl bg-indigo-50/60">
                              <span className="font-bold text-indigo-900">
                                Formula:{' '}
                              </span>
                              {cleanMathDisplay(sol.formula)}
                            </div>
                          )}
                          {sol.substitution && (
                            <div className="p-2.5 rounded-xl bg-slate-50">
                              <span className="font-bold text-slate-900">
                                Substitution:{' '}
                              </span>
                              {cleanMathDisplay(sol.substitution)}
                            </div>
                          )}
                          {sol.calculation && (
                            <div className="p-2.5 rounded-xl bg-slate-50 whitespace-pre-wrap">
                              <span className="font-bold text-slate-900">
                                Calculation:{' '}
                              </span>
                              {cleanMathDisplay(sol.calculation)}
                            </div>
                          )}
                          {Array.isArray(sol.steps) && sol.steps.length > 0 && (
                            <ol className="list-decimal pl-5 space-y-1">
                              {sol.steps.map((st, sIdx) => (
                                <li key={sIdx}>{cleanMathDisplay(st)}</li>
                              ))}
                            </ol>
                          )}
                          {sol.explanation && (
                            <FormattedMessageContent text={sol.explanation} />
                          )}
                          {sol.finalAnswer && (
                            <div
                              dir="auto"
                              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 font-bold text-emerald-900"
                            >
                              Final Answer: {cleanMathDisplay(sol.finalAnswer)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* LECTURE VIDEO / YOUTUBE MODAL PLAYER */}
      {activeLectureModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveLectureModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-indigo-600">
                  {activeLectureModal.linkType === 'uploaded_video' ||
                    (activeLectureModal.videoUrl &&
                      !activeLectureModal.youtubeUrl)
                    ? 'Teacher Recorded Video Lecture'
                    : 'Recorded YouTube Lecture'}
                  {activeLectureModal.chapterName
                    ? ` • ${activeLectureModal.chapterName}`
                    : ''}
                </p>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                  {activeLectureModal.topic || activeLectureModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLectureModal(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-black">
              {activeLectureModal.videoUrl &&
                !activeLectureModal.youtubeUrl ? (
                <video
                  src={activeLectureModal.videoUrl}
                  controls
                  playsInline
                  autoPlay
                  className="w-full max-h-[68vh]"
                />
              ) : toYouTubeEmbedUrl(activeLectureModal.youtubeUrl) ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={toYouTubeEmbedUrl(activeLectureModal.youtubeUrl)}
                    title={activeLectureModal.title || 'YouTube Lecture'}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="p-10 text-center text-white text-sm">
                  Unable to embed this video. Use the external link below.
                </div>
              )}
            </div>

            <div className="px-5 py-4 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                {activeLectureModal.topic && (
                  <p className="text-xs font-bold text-slate-900">
                    Topic: {activeLectureModal.topic}
                  </p>
                )}
                {activeLectureModal.description && (
                  <p className="text-xs text-slate-600">
                    {activeLectureModal.description}
                  </p>
                )}
              </div>

              {activeLectureModal.youtubeUrl && (
                <a
                  href={activeLectureModal.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0"
                >
                  <YoutubeIcon className="w-4 h-4" />
                  Open on YouTube
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORIGINAL CHAPTER PDF MODAL VIEWER */}
      {pdfModalOpen && activeBookObj && activeChapterObj && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setPdfModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                {activeBookObj.title} — Chapter {activeChapterObj.number}:{' '}
                {activeChapterObj.title}
              </h3>
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ChapterPdfViewer
              bookId={activeBookObj.id}
              bookTitle={activeBookObj.title}
              chapterNumber={activeChapterObj.number}
              chapterTitle={activeChapterObj.title}
              startPdfPage={activeChapterObj.startPdfPage}
              endPdfPage={activeChapterObj.endPdfPage}
              printedStartPage={activeChapterObj.printedStartPage}
              printedEndPage={activeChapterObj.printedEndPage}
              jumpToPage={pdfJumpPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudyAssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-slate-500">
          Loading AI Study Assistant...
        </div>
      }
    >
      <StudyAssistantContent />
    </Suspense>
  );
}