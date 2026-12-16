'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Plus,
  Trash2,
  MessageSquare,
  Copy,
  Check,
  BookOpen,
  FileText,
  Calculator,
  ListChecks,
  HelpCircle,
  Layers,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Play,
  Video,
  ExternalLink,
  X,
  Globe,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';
import ChapterPdfViewer from '@/components/ChapterPdfViewer';

const QUICK_PROMPTS = [
  'Explain this chapter in simple words',
  'Is chapter ko Roman Urdu mein samjhao',
  'List all important definitions and formulas',
  'Make short board exam revision notes',
  'Summarize this chapter in bullet points',
  'Explain important diagrams, tables & worked examples',
];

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
      return `https://www.youtube.com/embed/${encodeURIComponent(vParam)}${listParam ? `?list=${encodeURIComponent(listParam)}` : ''
        }`;
    }
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) {
        return `https://www.youtube.com/embed/${encodeURIComponent(id)}${listParam ? `?list=${encodeURIComponent(listParam)}` : ''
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

function getCategoryStyle(category) {
  switch (String(category || '').toUpperCase()) {
    case 'MCQ':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'SHORT':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'LONG':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'NUMERICAL':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
}

export default function AssistantPage() {
  // ===== DYNAMIC CATALOG STATE (CLASS 9–12, UPLOADED TEXTBOOKS ONLY) =====
  const [catalogClasses, setCatalogClasses] = useState([]);
  const [boards, setBoards] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [selectedClassName, setSelectedClassName] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [chapters, setChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // ===== ACTIVE WORKSPACE TAB =====
  // 'TUTOR' | 'EXERCISE'
  const [activeTab, setActiveTab] = useState('TUTOR');
  const [languagePreference, setLanguagePreference] = useState('AUTO');

  // ===== CHAT TUTOR STATE =====
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const chatEndRef = useRef(null);

  // ===== EXERCISE SOLVER STATE =====
  const [exercises, setExercises] = useState([]);
  const [exerciseCounts, setExerciseCounts] = useState({
    ALL: 0,
    MCQ: 0,
    SHORT: 0,
    LONG: 0,
    NUMERICAL: 0,
    PRACTICAL: 0,
  });
  const [exerciseCategoryFilter, setExerciseCategoryFilter] = useState('ALL');
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [solvingMode, setSolvingMode] = useState('');
  const [specificQuestionInput, setSpecificQuestionInput] = useState('');
  const [solvedResult, setSolvedResult] = useState(null);

  // ===== MATCHED RECORDED LECTURES =====
  const [matchedLectures, setMatchedLectures] = useState([]);
  const [activeLectureModal, setActiveLectureModal] = useState(null);

  // ===== ORIGINAL TEXTBOOK PDF MODAL =====
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfJumpTarget, setPdfJumpTarget] = useState(null);

  // ===== GLOBAL FEEDBACK =====
  const [error, setError] = useState('');
  const initialQueryParamsRef = useRef(null);

  // Read URL query params once (e.g. from /books "Ask AI Tutor")
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      initialQueryParamsRef.current = {
        className: p.get('className') || '',
        subject: p.get('subject') || '',
        chapter: p.get('chapter') || '',
        bookId: p.get('bookId') || '',
        chapterId: p.get('chapterId') || '',
        topic: p.get('topic') || '',
      };
    }
  }, []);

  // Load Unified Dynamic Catalog + Saved Sessions
  const loadInitialData = useCallback(async (boardId = '') => {
    setLoadingCatalog(true);
    setLoadingHistory(true);
    setError('');
    try {
      const catalogUrl = boardId
        ? `/study-assistant/catalog?boardId=${encodeURIComponent(boardId)}`
        : '/study-assistant/catalog';

      const [catalogRes, sessionsRes] = await Promise.all([
        apiFetch(catalogUrl),
        apiFetch('/study-assistant/sessions').catch(() => []),
      ]);

      const clsList = Array.isArray(catalogRes?.classes)
        ? catalogRes.classes
        : [];
      setCatalogClasses(clsList);
      setBoards(Array.isArray(catalogRes?.boards) ? catalogRes.boards : []);

      // Determine initial Class & Book from URL params or student default
      const qp = initialQueryParamsRef.current || {};
      if (clsList.length > 0) {
        const matchedCls =
          (qp.className &&
            clsList.find(
              (c) =>
                c.className.toLowerCase() === qp.className.toLowerCase(),
            )) ||
          (catalogRes?.defaultClassName &&
            clsList.find(
              (c) =>
                c.className.toLowerCase() ===
                catalogRes.defaultClassName.toLowerCase(),
            )) ||
          clsList[0];

        setSelectedClassName(matchedCls.className);

        const clsBooks = matchedCls.books || [];
        const matchedBook =
          (qp.bookId && clsBooks.find((b) => b.id === qp.bookId)) ||
          (qp.subject &&
            clsBooks.find(
              (b) =>
                b.subjectName.toLowerCase() === qp.subject.toLowerCase(),
            )) ||
          clsBooks[0] ||
          null;

        setSelectedBookId(matchedBook ? matchedBook.id : '');
      } else {
        setSelectedClassName('');
        setSelectedBookId('');
      }

      if (Array.isArray(sessionsRes) && sessionsRes.length > 0) {
        setSessions(sessionsRes);
        setActiveSessionId((prev) => prev || sessionsRes[0].id);
      } else {
        const starterId = `study-${Date.now()}`;
        setSessions([
          {
            id: starterId,
            title: 'New Textbook Study Chat',
            messages: [
              {
                id: 'welcome',
                role: 'assistant',
                time: 'Now',
                content:
                  'Assalam-o-Alaikum! Select your Class (9–12), Uploaded Textbook, and Chapter above. You can ask any concept in English or Roman Urdu, view exact original textbook pages, watch matched recorded lectures, or switch to the Exercise Solver tab to solve MCQs, Short/Long Questions & Numericals step-by-step!',
                sourceCitations: [],
                recommendedLectures: [],
              },
            ],
          },
        ]);
        setActiveSessionId(starterId);
      }
    } catch (err) {
      setError(err.message || 'Failed to load AI Study Assistant catalog.');
    } finally {
      setLoadingCatalog(false);
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData(selectedBoardId);
  }, [loadInitialData, selectedBoardId]);

  const currentClassObj = useMemo(
    () =>
      catalogClasses.find((c) => c.className === selectedClassName) ||
      catalogClasses[0] ||
      null,
    [catalogClasses, selectedClassName],
  );

  const availableBooks = useMemo(
    () => (Array.isArray(currentClassObj?.books) ? currentClassObj.books : []),
    [currentClassObj],
  );

  const selectedBook = useMemo(
    () => availableBooks.find((b) => b.id === selectedBookId) || null,
    [availableBooks, selectedBookId],
  );

  const selectedChapter = useMemo(
    () => chapters.find((c) => c.id === selectedChapterId) || null,
    [chapters, selectedChapterId],
  );

  const chapterTopics = useMemo(() => {
    if (!selectedChapter) return [];
    if (Array.isArray(selectedChapter.topics) && selectedChapter.topics.length > 0) {
      return selectedChapter.topics;
    }
    if (Array.isArray(selectedChapter.extractedTopics)) {
      return selectedChapter.extractedTopics
        .map((t) => t.topicName)
        .filter(Boolean);
    }
    return [];
  }, [selectedChapter]);

  // Load Single-Source Synced Chapters whenever Book changes
  useEffect(() => {
    if (!selectedBookId) {
      setChapters([]);
      setSelectedChapterId('');
      return;
    }

    let active = true;
    const loadChapters = async () => {
      setLoadingChapters(true);
      setError('');
      try {
        const res = await apiFetch(
          `/study-assistant/books/${encodeURIComponent(selectedBookId)}/chapters`,
        );
        if (!active) return;
        const chList = Array.isArray(res?.chapters) ? res.chapters : [];
        setChapters(chList);

        const qp = initialQueryParamsRef.current || {};
        const matchedCh =
          (qp.chapterId && chList.find((c) => c.id === qp.chapterId)) ||
          (qp.chapter &&
            chList.find((c) =>
              c.title.toLowerCase().includes(qp.chapter.toLowerCase()),
            )) ||
          chList[0] ||
          null;

        setSelectedChapterId(matchedCh ? matchedCh.id : '');
        setSelectedTopic(qp.topic || '');
        // Clear one-time URL hints after initial hydration
        initialQueryParamsRef.current = {};
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load textbook chapters.');
          setChapters([]);
          setSelectedChapterId('');
        }
      } finally {
        if (active) setLoadingChapters(false);
      }
    };

    loadChapters();
    return () => {
      active = false;
    };
  }, [selectedBookId]);

  // Load Matched Recorded Lectures whenever Chapter or Topic changes
  useEffect(() => {
    if (!selectedBook || !selectedChapter) {
      setMatchedLectures([]);
      return;
    }

    let active = true;
    const loadLectures = async () => {
      try {
        const params = new URLSearchParams({
          className: selectedBook.className || '',
          subjectName: selectedBook.subjectName || '',
          bookId: selectedBook.id,
          chapterId: selectedChapter.id,
          chapterNumber: String(selectedChapter.number || ''),
          chapterTitle: selectedChapter.title || '',
          topic: selectedTopic || '',
        });
        const res = await apiFetch(
          `/study-assistant/lectures/match?${params.toString()}`,
        );
        if (active) {
          setMatchedLectures(Array.isArray(res) ? res : []);
        }
      } catch {
        if (active) setMatchedLectures([]);
      }
    };

    loadLectures();
    return () => {
      active = false;
    };
  }, [selectedBook, selectedChapter, selectedTopic]);

  // Load Extracted Chapter Exercises when Exercise Solver tab is active
  const loadExercises = useCallback(
    async (forceRefresh = false) => {
      if (!selectedBookId || !selectedChapterId) {
        setExercises([]);
        return;
      }
      setLoadingExercises(true);
      setError('');
      try {
        const res = await apiFetch(
          `/study-assistant/exercises?bookId=${encodeURIComponent(
            selectedBookId,
          )}&chapterId=${encodeURIComponent(selectedChapterId)}${forceRefresh ? '&refresh=true' : ''
          }`,
        );
        setExercises(Array.isArray(res?.exercises) ? res.exercises : []);
        if (res?.counts) setExerciseCounts(res.counts);
        if (Array.isArray(res?.recommendedLectures)) {
          setMatchedLectures(res.recommendedLectures);
        }
      } catch (err) {
        setError(
          err.message || 'Failed to extract chapter exercises from textbook.',
        );
      } finally {
        setLoadingExercises(false);
      }
    },
    [selectedBookId, selectedChapterId],
  );

  useEffect(() => {
    setSolvedResult(null);
    setExerciseCategoryFilter('ALL');
    if (activeTab === 'EXERCISE' && selectedBookId && selectedChapterId) {
      loadExercises(false);
    }
  }, [activeTab, selectedBookId, selectedChapterId, loadExercises]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0] || null,
    [sessions, activeSessionId],
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, isTyping]);

  const handleClassChange = (clsName) => {
    setSelectedClassName(clsName);
    const cls = catalogClasses.find((c) => c.className === clsName);
    const firstBook = cls?.books?.[0] || null;
    setSelectedBookId(firstBook ? firstBook.id : '');
    setSelectedTopic('');
  };

  const handleCreateNewChat = () => {
    const newId = `study-${Date.now()}`;
    const titleLabel = selectedBook
      ? `${selectedBook.className} ${selectedBook.subjectName}${selectedChapter ? ` — Ch ${selectedChapter.number}` : ''
      }`
      : 'New Textbook Study Chat';

    const fresh = {
      id: newId,
      title: titleLabel,
      bookId: selectedBookId,
      chapterId: selectedChapterId,
      messages: [
        {
          id: `welcome-${Date.now()}`,
          role: 'assistant',
          time: 'Now',
          content: selectedBook && selectedChapter
            ? `Started new study session for ${selectedBook.className} ${selectedBook.subjectName} — Chapter ${selectedChapter.number}: ${selectedChapter.title} (PDF p.${selectedChapter.startPdfPage}–${selectedChapter.endPdfPage}). Ask anything from this chapter!`
            : 'Started a new study session. Select a Class, Book, and Chapter above to begin.',
          sourceCitations: [],
          recommendedLectures: [],
        },
      ],
    };
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(newId);
    setActiveTab('TUTOR');
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await apiFetch(
        `/study-assistant/sessions/${encodeURIComponent(sessionId)}`,
        { method: 'DELETE' },
      );
      const remaining = sessions.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        handleCreateNewChat();
      } else {
        setSessions(remaining);
        if (activeSessionId === sessionId) {
          setActiveSessionId(remaining[0].id);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to delete session.');
    }
  };

  const handleSendMessage = async (promptOverride) => {
    const query = (promptOverride !== undefined ? promptOverride : input).trim();
    if (!query || isTyping) return;
    if (!selectedBookId || !selectedChapterId) {
      setError(
        'Please select an uploaded Class, Textbook, and Chapter first so AI can read your exact book.',
      );
      return;
    }

    setError('');
    const currentSessionId = activeSession?.id || `study-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      time: nowTime,
      content: query,
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? { ...s, messages: [...(s.messages || []), userMsg] }
          : s,
      ),
    );
    setInput('');
    setIsTyping(true);

    try {
      const res = await apiFetch('/study-assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: currentSessionId,
          sessionTitle: selectedBook
            ? `${selectedBook.className} ${selectedBook.subjectName} — Ch ${selectedChapter?.number || ''}`
            : 'Study Chat',
          bookId: selectedBookId,
          chapterId: selectedChapterId,
          topic: selectedTopic || '',
          message: query,
          languagePreference,
        }),
      });

      if (res?.reply) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === currentSessionId
              ? { ...s, messages: [...(s.messages || []), res.reply] }
              : s,
          ),
        );
        if (
          Array.isArray(res.reply.recommendedLectures) &&
          res.reply.recommendedLectures.length > 0
        ) {
          setMatchedLectures(res.reply.recommendedLectures);
        }
      }
    } catch (err) {
      setError(err.message || 'AI Textbook Tutor could not answer right now.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleSolveExercise = async (
    mode,
    { exerciseId = '', specificQuestionText = '' } = {},
  ) => {
    if (!selectedBookId || !selectedChapterId) {
      setError('Please select a Textbook and Chapter first.');
      return;
    }
    if (mode === 'SPECIFIC' && !exerciseId && !specificQuestionText.trim()) {
      setError(
        'Please click any extracted question below or type a specific question number/text.',
      );
      return;
    }

    setError('');
    setSolvingMode(mode);
    try {
      const res = await apiFetch('/study-assistant/exercises/solve', {
        method: 'POST',
        body: JSON.stringify({
          bookId: selectedBookId,
          chapterId: selectedChapterId,
          mode,
          exerciseId: exerciseId || undefined,
          specificQuestionText: specificQuestionText || undefined,
          languagePreference:
            languagePreference === 'AUTO' ? 'ENGLISH' : languagePreference,
        }),
      });
      setSolvedResult(res);
      if (
        Array.isArray(res?.recommendedLectures) &&
        res.recommendedLectures.length > 0
      ) {
        setMatchedLectures(res.recommendedLectures);
      }
    } catch (err) {
      setError(
        err.message || 'Could not solve this exercise right now. Please try again.',
      );
    } finally {
      setSolvingMode('');
    }
  };

  const openOriginalPage = (pdfPageNumber) => {
    if (!selectedBook || !selectedChapter) return;
    setPdfJumpTarget({
      page: Number(pdfPageNumber) || selectedChapter.startPdfPage || 1,
      ts: Date.now(),
    });
    setPdfModalOpen(true);
  };

  const copyText = (id, text) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredExercises = useMemo(() => {
    if (exerciseCategoryFilter === 'ALL') return exercises;
    return exercises.filter((e) => e.category === exerciseCategoryFilter);
  }, [exercises, exerciseCategoryFilter]);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            AI Study Assistant &amp; Textbook Exercise Solver
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Strictly grounded in your uploaded Class 9–12 textbooks — ask any concept, solve complete chapter exercises, jump to original PDF pages, and watch matched recorded lectures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedBook && selectedChapter && (
            <button
              type="button"
              onClick={() => openOriginalPage(selectedChapter.startPdfPage)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
              Open Chapter PDF (p.{selectedChapter.startPdfPage}–
              {selectedChapter.endPdfPage})
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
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

      {/* DYNAMIC TEXTBOOK SELECTOR BAR (CLASS 9–12, ONLY UPLOADED BOOKS) */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* 1. Class */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              1. Class (9–12)
            </label>
            <select
              value={selectedClassName}
              onChange={(e) => handleClassChange(e.target.value)}
              disabled={loadingCatalog || catalogClasses.length === 0}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              {catalogClasses.length === 0 ? (
                <option value="">No uploaded classes</option>
              ) : (
                catalogClasses.map((c) => (
                  <option key={c.className} value={c.className}>
                    {c.className} ({c.booksCount} book
                    {c.booksCount !== 1 ? 's' : ''})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* 2. Board (Optional Filter) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              2. Education Board
            </label>
            <select
              value={selectedBoardId}
              onChange={(e) => setSelectedBoardId(e.target.value)}
              disabled={loadingCatalog}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
            >
              <option value="">All Boards</option>
              {boards.map((bd) => (
                <option key={bd.id} value={bd.id}>
                  {bd.shortName || bd.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Uploaded Subject & Textbook */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              3. Subject &amp; Uploaded Book
            </label>
            <select
              value={selectedBookId}
              onChange={(e) => {
                setSelectedBookId(e.target.value);
                setSelectedTopic('');
              }}
              disabled={availableBooks.length === 0}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              {availableBooks.length === 0 ? (
                <option value="">No uploaded books</option>
              ) : (
                availableBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.subjectName} — {b.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* 4. Synced Real Chapter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              4. Textbook Chapter
            </label>
            <select
              value={selectedChapterId}
              onChange={(e) => {
                setSelectedChapterId(e.target.value);
                setSelectedTopic('');
              }}
              disabled={loadingChapters || chapters.length === 0}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              {loadingChapters ? (
                <option value="">Syncing real book chapters...</option>
              ) : chapters.length === 0 ? (
                <option value="">No synced chapters yet</option>
              ) : (
                chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch {ch.number}: {ch.title} (p.{ch.startPdfPage}–
                    {ch.endPdfPage})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* 5. Focus Topic + Language */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              5. Focus Topic (Optional)
            </label>
            {chapterTopics.length > 0 ? (
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
              >
                <option value="">Entire Chapter</option>
                {chapterTopics.map((tp, idx) => (
                  <option key={`${tp}-${idx}`} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                placeholder="Type any topic name..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            )}
          </div>
        </div>

        {/* Mode Tabs + Language Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('TUTOR')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'TUTOR'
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
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'EXERCISE'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
            >
              <Calculator className="w-4 h-4" />
              Complete Exercise Solver
              {exerciseCounts.ALL > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] ${activeTab === 'EXERCISE'
                      ? 'bg-white/20 text-white'
                      : 'bg-indigo-100 text-indigo-700'
                    }`}
                >
                  {exerciseCounts.ALL}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-semibold text-slate-500">
              Language:
            </span>
            <select
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
            >
              <option value="AUTO">Auto (Match My Prompt)</option>
              <option value="ENGLISH">Board Exam English</option>
              <option value="SIMPLE_ENGLISH">Simple Easy English</option>
              <option value="ROMAN_URDU">Roman Urdu + English Terms</option>
            </select>
          </div>
        </div>
      </Card>

      {/* ==================== TAB 1: AI TEXTBOOK TUTOR ==================== */}
      {activeTab === 'TUTOR' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT SIDEBAR: SAVED SESSIONS + MATCHED RECORDED LECTURES */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-4">
            <Card className="p-4 flex flex-col gap-3 max-h-[360px]">
              <button
                type="button"
                onClick={handleCreateNewChat}
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Study Chat
              </button>

              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 px-1">
                Saved Chat History
              </p>

              <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
                {loadingHistory ? (
                  <p className="text-xs text-slate-400 px-2">
                    Loading sessions...
                  </p>
                ) : (
                  sessions.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => setActiveSessionId(s.id)}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl cursor-pointer transition-colors ${s.id === activeSession?.id
                          ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                          : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                        }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs font-semibold truncate">
                          {s.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(s.id);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                        title="Delete session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* MATCHED RECORDED LECTURES CARD */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-rose-600" />
                  Recommended Lectures
                </h3>
                <Badge variant="primary">{matchedLectures.length}</Badge>
              </div>

              {matchedLectures.length === 0 ? (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  No recorded YouTube lectures linked to this chapter yet. Admin can map lectures in the Recorded Lectures manager.
                </p>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {matchedLectures.map((lec) => (
                    <button
                      key={lec.id}
                      type="button"
                      onClick={() => setActiveLectureModal(lec)}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 transition-colors space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <Play className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 line-clamp-2">
                          {lec.title}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 pl-5">
                        {lec.matchReason ||
                          (lec.linkType === 'chapter_wise'
                            ? 'Chapter Lecture'
                            : 'Complete Playlist')}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT MAIN CHAT AREA */}
          <Card className="lg:col-span-8 xl:col-span-9 flex flex-col h-[660px] overflow-hidden">
            {/* Active Textbook Context Banner */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="font-bold text-slate-800 truncate">
                  {selectedBook && selectedChapter
                    ? `${selectedBook.className} • ${selectedBook.subjectName} • Ch ${selectedChapter.number}: ${selectedChapter.title}`
                    : 'Select an uploaded textbook and chapter above'}
                </span>
              </div>
              {selectedChapter && (
                <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                  PDF p.{selectedChapter.startPdfPage}–{selectedChapter.endPdfPage}
                </span>
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={isTyping || !selectedChapterId}
                  onClick={() => handleSendMessage(p)}
                  className="shrink-0 text-[11px] font-medium bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 px-3 py-1 rounded-full text-slate-700 disabled:opacity-50 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {(activeSession?.messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200/70'
                      }`}
                  >
                    {msg.content}

                    {/* Clickable Source Citations -> Open Exact Original Textbook Page */}
                    {msg.role === 'assistant' &&
                      Array.isArray(msg.sourceCitations) &&
                      msg.sourceCitations.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/90 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Original Textbook Sources
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sourceCitations.map((cit, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() => openOriginalPage(cit.pdfPage)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold transition-colors"
                              >
                                <FileText className="w-3 h-3" />
                                View Original Page (PDF p.{cit.pdfPage})
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Inline Recommended Lectures */}
                    {msg.role === 'assistant' &&
                      Array.isArray(msg.recommendedLectures) &&
                      msg.recommendedLectures.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/90 flex flex-wrap gap-1.5">
                          {msg.recommendedLectures.slice(0, 2).map((lec) => (
                            <button
                              key={lec.id}
                              type="button"
                              onClick={() => setActiveLectureModal(lec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold transition-colors"
                            >
                              <Play className="w-3 h-3" />
                              Watch: {lec.title}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>

                  <div className="flex items-center gap-2 mt-1 px-1">
                    <span className="text-[10px] text-slate-400">
                      {msg.time}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => copyText(msg.id, msg.content)}
                        className="text-[10px] text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-start">
                  <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2 text-xs text-slate-600">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                    Reading original textbook pages &amp; preparing grounded explanation...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-4 border-t border-slate-100 bg-white flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  selectedChapter
                    ? `Ask anything from Ch ${selectedChapter.number}: ${selectedChapter.title} (English or Roman Urdu)...`
                    : 'Select a textbook & chapter above to ask a question...'
                }
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping || !selectedChapterId}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-colors"
              >
                Send
                <Send className="w-4 h-4" />
              </button>
            </form>
          </Card>
        </div>
      )}

      {/* ==================== TAB 2: COMPLETE EXERCISE SOLVER ==================== */}
      {activeTab === 'EXERCISE' && (
        <div className="space-y-5">
          {/* 6-MODE ONE-CLICK SOLVER ACTION BAR */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-indigo-600" />
                  Textbook Chapter Exercise Solver
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reads exact questions directly from your uploaded textbook PDF — preserves original wording and solves Numericals step-by-step (Given Data → Required → Formula → Substitution → Calculation → Final Answer).
                </p>
              </div>
              <button
                type="button"
                disabled={loadingExercises || !selectedChapterId}
                onClick={() => loadExercises(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingExercises ? 'animate-spin' : ''}`}
                />
                Re-scan Chapter Exercises
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {[
                {
                  mode: 'COMPLETE_EXERCISE',
                  label: 'Solve Complete Exercise',
                  count: exerciseCounts.ALL,
                  color: 'bg-indigo-600 hover:bg-indigo-700 text-white',
                },
                {
                  mode: 'MCQ',
                  label: 'Solve MCQs',
                  count: exerciseCounts.MCQ,
                  color:
                    'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200',
                },
                {
                  mode: 'SHORT',
                  label: 'Solve Short Questions',
                  count: exerciseCounts.SHORT,
                  color:
                    'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200',
                },
                {
                  mode: 'LONG',
                  label: 'Solve Long Questions',
                  count: exerciseCounts.LONG,
                  color:
                    'bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200',
                },
                {
                  mode: 'NUMERICAL',
                  label: 'Solve Numericals',
                  count: exerciseCounts.NUMERICAL,
                  color:
                    'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200',
                },
              ].map((btn) => (
                <button
                  key={btn.mode}
                  type="button"
                  disabled={Boolean(solvingMode) || !selectedChapterId}
                  onClick={() => handleSolveExercise(btn.mode)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${btn.color}`}
                >
                  {solvingMode === btn.mode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{btn.label}</span>
                  {btn.count > 0 && (
                    <span className="text-[10px] opacity-80">({btn.count})</span>
                  )}
                </button>
              ))}
            </div>

            {/* Mode 6: Solve a Specific Question */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSolveExercise('SPECIFIC', {
                  specificQuestionText: specificQuestionInput,
                });
              }}
              className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={specificQuestionInput}
                  onChange={(e) => setSpecificQuestionInput(e.target.value)}
                  placeholder='Solve a specific question (e.g. "Numerical 1.3", "Short Question 2", or paste exact textbook question)...'
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={
                  Boolean(solvingMode) ||
                  !specificQuestionInput.trim() ||
                  !selectedChapterId
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50 shrink-0"
              >
                {solvingMode === 'SPECIFIC' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <HelpCircle className="w-3.5 h-3.5" />
                )}
                Solve Specific Question
              </button>
            </form>
          </Card>

          {/* SOLVING LOADING BANNER */}
          {solvingMode && (
            <Card className="p-6 bg-indigo-50/70 border-indigo-200 flex items-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-indigo-950">
                  Solving directly from original uploaded textbook exercise pages...
                </p>
                <p className="text-xs text-indigo-700">
                  Verifying exact question wording, formulas, units, and step-by-step calculations.
                </p>
              </div>
            </Card>
          )}

          {/* STRUCTURED SOLUTIONS OUTPUT */}
          {solvedResult && Array.isArray(solvedResult.solutions) && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Solved Exercise Solutions ({solvedResult.solutions.length})
                </h3>
                {solvedResult.summaryNote && (
                  <span className="text-xs text-slate-500">
                    {solvedResult.summaryNote}
                  </span>
                )}
              </div>

              {solvedResult.solutions.map((sol, idx) => (
                <Card
                  key={`${sol.questionNumber}-${idx}`}
                  className="p-5 space-y-3.5 border-slate-200"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${getCategoryStyle(
                          sol.category,
                        )}`}
                      >
                        {sol.category} • {sol.questionNumber}
                      </span>
                      {sol.topic && (
                        <span className="text-[11px] font-medium text-slate-500">
                          Topic: {sol.topic}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openOriginalPage(sol.pdfPage)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold"
                      >
                        <FileText className="w-3 h-3" />
                        View Original Page (PDF p.{sol.pdfPage})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `sol-${idx}`,
                            `${sol.questionNumber}: ${sol.originalQuestion}\n\n${sol.givenData ? `Given Data: ${sol.givenData}\n` : ''
                            }${sol.required ? `Required: ${sol.required}\n` : ''}${sol.formula ? `Formula: ${sol.formula}\n` : ''
                            }${sol.substitution
                              ? `Substitution: ${sol.substitution}\n`
                              : ''
                            }${sol.calculation
                              ? `Calculation: ${sol.calculation}\n`
                              : ''
                            }${sol.explanation}\n\nFinal Answer: ${sol.finalAnswer}`,
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                      >
                        {copiedId === `sol-${idx}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Original Verbatim Textbook Question */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Original Textbook Question
                    </p>
                    <p className="text-sm font-bold text-slate-900 whitespace-pre-line">
                      {sol.originalQuestion}
                    </p>
                    {Array.isArray(sol.options) && sol.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2">
                        {sol.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className="text-xs text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Clarification Warning if Scanned Question Was Unclear */}
                  {sol.needsClarification ? (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <span className="font-bold">Clarification Needed: </span>
                      {sol.clarificationMessage ||
                        'This question could not be read clearly on the scanned page. Please verify the original PDF page or type the exact wording.'}
                    </div>
                  ) : (
                    <>
                      {/* Numerical 6-Step Structure */}
                      {(sol.givenData ||
                        sol.required ||
                        sol.formula ||
                        sol.substitution ||
                        sol.calculation) && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            {sol.givenData && (
                              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
                                <p className="font-bold text-amber-900 mb-1">
                                  1. Given Data
                                </p>
                                <p className="text-slate-800 whitespace-pre-line">
                                  {sol.givenData}
                                </p>
                              </div>
                            )}
                            {sol.required && (
                              <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200/80">
                                <p className="font-bold text-sky-900 mb-1">
                                  2. Required
                                </p>
                                <p className="text-slate-800 whitespace-pre-line">
                                  {sol.required}
                                </p>
                              </div>
                            )}
                            {sol.formula && (
                              <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200/80">
                                <p className="font-bold text-indigo-900 mb-1">
                                  3. Formula
                                </p>
                                <p className="font-mono font-semibold text-indigo-950 whitespace-pre-line">
                                  {sol.formula}
                                </p>
                              </div>
                            )}
                            {sol.substitution && (
                              <div className="p-3 rounded-xl bg-violet-50/60 border border-violet-200/80">
                                <p className="font-bold text-violet-900 mb-1">
                                  4. Substitution
                                </p>
                                <p className="font-mono text-slate-800 whitespace-pre-line">
                                  {sol.substitution}
                                </p>
                              </div>
                            )}
                            {sol.calculation && (
                              <div className="md:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="font-bold text-slate-900 mb-1">
                                  5. Step-by-Step Calculation
                                </p>
                                <p className="font-mono text-slate-800 whitespace-pre-line">
                                  {sol.calculation}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                      {/* Conceptual Steps & Explanation */}
                      {Array.isArray(sol.steps) && sol.steps.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-slate-700">
                            Solution Steps:
                          </p>
                          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700 leading-relaxed">
                            {sol.steps.map((st, sIdx) => (
                              <li key={sIdx}>{st}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {sol.explanation && (
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {sol.explanation}
                        </p>
                      )}

                      {/* Final Answer Highlight */}
                      {sol.finalAnswer && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-950">
                          <span className="font-bold text-emerald-800">
                            Final Answer:{' '}
                          </span>
                          <span className="font-semibold whitespace-pre-line">
                            {sol.finalAnswer}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* EXTRACTED EXERCISE QUESTIONS BANK (CLICK ANY QUESTION TO SOLVE) */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Extracted Chapter Exercise Questions ({exercises.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Click &ldquo;Solve&rdquo; on any question below for an instant grounded step-by-step solution.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'MCQ', 'SHORT', 'LONG', 'NUMERICAL', 'PRACTICAL'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setExerciseCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${exerciseCategoryFilter === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                      {cat} ({exerciseCounts[cat] || 0})
                    </button>
                  ),
                )}
              </div>
            </div>

            {loadingExercises ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Reading original textbook chapter &amp; extracting real exercise questions...
                </p>
              </div>
            ) : filteredExercises.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">
                  No extracted questions in this category yet.
                </p>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  You can still click any Solve button above (like &ldquo;Solve Complete Exercise&rdquo; or &ldquo;Solve Specific Question&rdquo;) — AI will directly inspect the uploaded textbook PDF exercise pages!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {filteredExercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getCategoryStyle(
                            ex.category,
                          )}`}
                        >
                          {ex.category} • {ex.questionNumber}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          PDF p.{ex.pdfPage}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 whitespace-pre-line">
                        {ex.questionText}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openOriginalPage(ex.pdfPage)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                      >
                        PDF p.{ex.pdfPage}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(solvingMode)}
                        onClick={() =>
                          handleSolveExercise('SPECIFIC', {
                            exerciseId: ex.id,
                            specificQuestionText: `${ex.questionNumber}: ${ex.questionText}`,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold disabled:opacity-50"
                      >
                        Solve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==================== ORIGINAL TEXTBOOK PDF MODAL ==================== */}
      {pdfModalOpen && selectedBook && selectedChapter && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {selectedBook.title} — Chapter {selectedChapter.number}:{' '}
                  {selectedChapter.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto flex-1">
              <ChapterPdfViewer
                bookId={selectedBook.id}
                bookTitle={selectedBook.title}
                chapterNumber={selectedChapter.number}
                chapterTitle={selectedChapter.title}
                startPdfPage={selectedChapter.startPdfPage}
                endPdfPage={selectedChapter.endPdfPage}
                printedStartPage={selectedChapter.printedStartPage}
                printedEndPage={selectedChapter.printedEndPage}
                jumpToPage={pdfJumpTarget}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== RECORDED LECTURE YOUTUBE MODAL ==================== */}
      {activeLectureModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {activeLectureModal.title}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  {activeLectureModal.chapterName || selectedChapter?.title || ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeLectureModal.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                >
                  Open YouTube
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveLectureModal(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-950">
              {getYoutubeEmbedUrl(
                activeLectureModal.youtubeUrl,
                activeLectureModal.playlistId,
              ) ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  <iframe
                    src={getYoutubeEmbedUrl(
                      activeLectureModal.youtubeUrl,
                      activeLectureModal.playlistId,
                    )}
                    title={activeLectureModal.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="py-12 text-center text-white text-xs space-y-3">
                  <p>Click below to watch this lecture on YouTube.</p>
                  <a
                    href={activeLectureModal.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white font-bold"
                  >
                    Watch on YouTube
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}