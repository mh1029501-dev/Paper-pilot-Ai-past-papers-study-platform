'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  ArrowLeft,
  Search,
  FileText,
  ExternalLink,
  PlayCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookMarked,
  FolderOpen,
  Link2,
  Download,
  GraduationCap,
  Award,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';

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

const formatChapterNum = (num) => String(num || 0).padStart(2, '0');

function extractYouTubeEmbedUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}` : '';
      }
      if (u.pathname.startsWith('/embed/')) {
        return url.trim();
      }
      const list = u.searchParams.get('list');
      if (list) {
        return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}`;
      }
    }
    return '';
  } catch {
    return '';
  }
}

export default function StudentBooksPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [classes, setClasses] = useState([]);
  const [books, setBooks] = useState([]);

  // Catalog Filters
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [bookTypeFilter, setBookTypeFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Book Detail View State
  const [bookDetailLoading, setBookDetailLoading] = useState(false);
  const [activeBook, setActiveBook] = useState(null);
  const [activeChapters, setActiveChapters] = useState([]);
  const [expandedChapterIds, setExpandedChapterIds] = useState({});
  const [inlineVideoKey, setInlineVideoKey] = useState('');

  // AI Study Material View State
  const [aiLoading, setAiLoading] = useState(false);
  const [activeAiData, setActiveAiData] = useState(null);
  const [aiTab, setAiTab] = useState('overview');
  const [mcqAnswers, setMcqAnswers] = useState({});

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/books/student');
      setClasses(Array.isArray(res?.classes) ? res.classes : []);
      setBooks(Array.isArray(res?.books) ? res.books : []);
    } catch (err) {
      setError(err.message || 'Could not load books right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const openBook = async (bookId) => {
    setBookDetailLoading(true);
    setError('');
    setActiveAiData(null);
    setInlineVideoKey('');
    try {
      const res = await apiFetch(`/books/student/${bookId}`);
      setActiveBook(res.book);
      const list = Array.isArray(res.chapters) ? res.chapters : [];
      setActiveChapters(list);
      // Automatically expand the first chapter for quick access
      if (list.length > 0) {
        setExpandedChapterIds({ [list[0].id]: true });
      } else {
        setExpandedChapterIds({});
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError(err.message || 'Failed to load book chapters.');
    } finally {
      setBookDetailLoading(false);
    }
  };

  const openAiStudyGuide = async (bookId, chapterId) => {
    setAiLoading(true);
    setError('');
    setAiTab('overview');
    setMcqAnswers({});
    try {
      const res = await apiFetch(
        `/books/student/${bookId}/chapters/${chapterId}`
      );
      setActiveAiData(res);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError(err.message || 'Could not load AI Study Guide.');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleChapter = (chapterId) => {
    setExpandedChapterIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const expandAllChapters = () => {
    const next = {};
    activeChapters.forEach((c) => {
      next[c.id] = true;
    });
    setExpandedChapterIds(next);
  };

  const collapseAllChapters = () => {
    setExpandedChapterIds({});
    setInlineVideoKey('');
  };

  // Derived filter options
  const subjectOptions = useMemo(() => {
    if (!selectedClassId) {
      const map = new Map();
      classes.forEach((c) =>
        (c.subjects || []).forEach((s) => map.set(s.id, `${c.name} • ${s.name}`))
      );
      return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
    }
    const cls = classes.find((c) => c.id === selectedClassId);
    return (cls?.subjects || []).map((s) => ({ id: s.id, label: s.name }));
  }, [classes, selectedClassId]);

  const semesterOptions = useMemo(() => {
    const set = new Set(
      books.map((b) => (b.semester || '').trim()).filter(Boolean)
    );
    return Array.from(set).sort();
  }, [books]);

  const yearOptions = useMemo(() => {
    const set = new Set(
      books.map((b) => (b.academicYear || '').trim()).filter(Boolean)
    );
    return Array.from(set).sort().reverse();
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (selectedClassId && b.classId !== selectedClassId) return false;
      if (selectedSubjectId && b.subjectId !== selectedSubjectId) return false;
      if (bookTypeFilter && (b.bookType || 'NEW') !== bookTypeFilter)
        return false;
      if (semesterFilter && (b.semester || '') !== semesterFilter) return false;
      if (yearFilter && (b.academicYear || '') !== yearFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${b.title} ${b.subjectName} ${b.className} ${b.board || ''} ${b.semester || ''} ${b.academicYear || ''} ${b.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    books,
    selectedClassId,
    selectedSubjectId,
    bookTypeFilter,
    semesterFilter,
    yearFilter,
    searchQuery,
  ]);

  // =========================================================================
  // VIEW 3: APPROVED AI STUDY GUIDE & INTERACTIVE MCQs WORKSPACE
  // =========================================================================
  if (activeAiData && activeBook) {
    const ch = activeAiData.chapter || {};
    const ai = ch.aiAnalysis || {};
    const mcqs = Array.isArray(ai.mcqs) ? ai.mcqs : [];
    const shortQs = Array.isArray(ai.shortQuestions) ? ai.shortQuestions : [];
    const longQs = Array.isArray(ai.longQuestions) ? ai.longQuestions : [];
    const topics = Array.isArray(ai.importantTopics)
      ? ai.importantTopics
      : Array.isArray(ch.importantTopics)
      ? ch.importantTopics
      : [];
    const concepts = Array.isArray(ai.keyConcepts) ? ai.keyConcepts : [];
    const definitions = Array.isArray(ai.definitions) ? ai.definitions : [];
    const examTips = Array.isArray(ai.examPrepNotes)
      ? ai.examPrepNotes
      : Array.isArray(ai.examTips)
      ? ai.examTips
      : [];

    const answeredCount = Object.keys(mcqAnswers).length;
    const correctCount = mcqs.reduce((acc, q, idx) => {
      const picked = mcqAnswers[idx];
      if (picked === undefined) return acc;
      const correctVal =
        typeof q.correctIndex === 'number'
          ? q.options?.[q.correctIndex]
          : q.answer || q.correctAnswer;
      return picked === correctVal ? acc + 1 : acc;
    }, 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveAiData(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {activeBook.title} Chapters
          </button>
          <Badge variant="success">AI Approved Study Material</Badge>
        </div>

        <Card className="p-6 space-y-4">
          <div>
            <p className="text-xs font-bold text-indigo-600">
              {activeBook.className} • {activeBook.subjectName} •{' '}
              {activeBook.title}
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              Chapter {formatChapterNum(ch.number)} – {ch.title}
            </h1>
            {(ai.overview || ch.overview || ch.description) && (
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {ai.overview || ch.overview || ch.description}
              </p>
            )}
          </div>

          {/* AI Workspace Sub-Tabs */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {[
              { id: 'overview', label: 'Topics & Key Concepts' },
              {
                id: 'qa',
                label: `Short & Long Q&A (${shortQs.length + longQs.length})`,
              },
              { id: 'mcqs', label: `Practice MCQs (${mcqs.length})` },
              { id: 'exam', label: 'Definitions & Exam Tips' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAiTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  aiTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Card>

        {aiTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-3">
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Important Board Topics
              </h2>
              {topics.length === 0 ? (
                <p className="text-xs text-slate-500">No topics listed.</p>
              ) : (
                <ul className="space-y-2">
                  {topics.map((t, i) => (
                    <li
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800"
                    >
                      {typeof t === 'string'
                        ? t
                        : t.title || t.topic || JSON.stringify(t)}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-bold text-base text-slate-900">
                Key Concepts Explained
              </h2>
              {concepts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No concept notes added yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {concepts.map((c, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs space-y-1"
                    >
                      {typeof c === 'string' ? (
                        <p className="text-slate-700">{c}</p>
                      ) : (
                        <>
                          <p className="font-bold text-indigo-900">
                            {c.title || c.concept || `Concept ${i + 1}`}
                          </p>
                          <p className="text-slate-700 leading-relaxed">
                            {c.explanation || c.description || c.summary}
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {aiTab === 'qa' && (
          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-bold text-base text-slate-900">
                Important Short Questions ({shortQs.length})
              </h2>
              {shortQs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No short questions available.
                </p>
              ) : (
                <div className="space-y-3">
                  {shortQs.map((q, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                    >
                      <p className="font-bold text-slate-900">
                        Q{i + 1}. {q.question || q.q}
                      </p>
                      {(q.answer || q.a) && (
                        <p className="text-slate-700 leading-relaxed">
                          <span className="font-semibold text-emerald-700">
                            Answer:{' '}
                          </span>
                          {q.answer || q.a}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="font-bold text-base text-slate-900">
                Important Long Questions ({longQs.length})
              </h2>
              {longQs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No long questions available.
                </p>
              ) : (
                <div className="space-y-3">
                  {longQs.map((q, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                    >
                      <p className="font-bold text-slate-900">
                        Q{i + 1}. {q.question || q.q}
                      </p>
                      {(q.answer || q.outline || q.keyPoints) && (
                        <p className="text-slate-700 leading-relaxed">
                          {q.answer ||
                            q.outline ||
                            (Array.isArray(q.keyPoints)
                              ? q.keyPoints.join(' • ')
                              : '')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {aiTab === 'mcqs' && (
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base text-slate-900">
                Interactive Practice MCQs ({mcqs.length})
              </h2>
              {answeredCount > 0 && (
                <Badge variant="primary">
                  Score: {correctCount} / {answeredCount} Correct
                </Badge>
              )}
            </div>

            {mcqs.length === 0 ? (
              <p className="text-xs text-slate-500">No MCQs available yet.</p>
            ) : (
              <div className="space-y-4">
                {mcqs.map((m, idx) => {
                  const picked = mcqAnswers[idx];
                  const correctVal =
                    typeof m.correctIndex === 'number'
                      ? m.options?.[m.correctIndex]
                      : m.answer || m.correctAnswer;

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                    >
                      <p className="font-bold text-slate-900">
                        {idx + 1}. {m.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(m.options || []).map((opt, oIdx) => {
                          const isPicked = picked === opt;
                          const isCorrect = opt === correctVal;
                          let cls =
                            'bg-white border-slate-200 text-slate-700 hover:border-indigo-400';
                          if (picked !== undefined) {
                            if (isCorrect) {
                              cls =
                                'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold';
                            } else if (isPicked && !isCorrect) {
                              cls =
                                'bg-rose-50 border-rose-500 text-rose-800 font-bold';
                            }
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setMcqAnswers((prev) => ({
                                  ...prev,
                                  [idx]: opt,
                                }))
                              }
                              className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${cls}`}
                            >
                              <span>{opt}</span>
                              {picked !== undefined && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                              {picked !== undefined &&
                                isPicked &&
                                !isCorrect && (
                                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                )}
                            </button>
                          );
                        })}
                      </div>
                      {picked !== undefined && m.explanation && (
                        <p className="text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                          <strong>Explanation:</strong> {m.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {aiTab === 'exam' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-3">
              <h2 className="font-bold text-base text-slate-900">
                Key Definitions &amp; Formulas
              </h2>
              {definitions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No definitions listed for this chapter.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {definitions.map((d, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      {typeof d === 'string' ? (
                        <p>{d}</p>
                      ) : (
                        <>
                          <p className="font-bold text-slate-900">
                            {d.term || d.title}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {d.definition || d.meaning || d.formula}
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Exam Preparation Tips
              </h2>
              {examTips.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No exam tips listed yet.
                </p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-700 list-disc pl-5">
                  {examTips.map((tip, i) => (
                    <li key={i}>
                      {typeof tip === 'string' ? tip : JSON.stringify(tip)}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: BOOK DETAIL + FULL PLAYLIST + CHAPTER-WISE ACCORDION
  // =========================================================================
  if (activeBook) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveBook(null);
              setActiveChapters([]);
              setExpandedChapterIds({});
              setInlineVideoKey('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Books
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                activeBook.bookType === 'OLD'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {activeBook.bookType === 'OLD' ? 'Old Book' : 'New Book'}
            </span>
            <Badge variant="primary">
              {activeBook.className} • {activeBook.subjectName}
            </Badge>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* BOOK HEADER CARD */}
        <Card className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Book Cover */}
            {activeBook.coverImageUrl ? (
              <img
                src={activeBook.coverImageUrl}
                alt={activeBook.title}
                className="w-36 h-48 rounded-2xl object-cover border border-slate-200 shadow-sm shrink-0"
              />
            ) : (
              <div className="w-36 h-48 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 text-white p-4 flex flex-col justify-between shadow-sm shrink-0">
                <BookMarked className="w-8 h-8 opacity-90" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                    {activeBook.className}
                  </p>
                  <p className="text-sm font-extrabold leading-tight mt-0.5">
                    {activeBook.subjectName}
                  </p>
                </div>
              </div>
            )}

            {/* Book Details & Primary Actions */}
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {activeBook.board && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                    Board: {activeBook.board}
                  </span>
                )}
                {activeBook.semester && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                    {activeBook.semester}
                  </span>
                )}
                {activeBook.academicYear && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                    Year: {activeBook.academicYear}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                  {activeChapters.length}{' '}
                  {activeChapters.length === 1 ? 'Chapter' : 'Chapters'}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold text-slate-900">
                {activeBook.title}
              </h1>

              {activeBook.description && (
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                  {activeBook.description}
                </p>
              )}

              {/* Primary Action Buttons: Complete Playlist + Book PDF */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {activeBook.fullPlaylistUrl && (
                  <a
                    href={activeBook.fullPlaylistUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <YoutubeIcon className="w-4 h-4" />
                    {activeBook.fullPlaylistTitle
                      ? `Watch Complete Playlist: ${activeBook.fullPlaylistTitle}`
                      : 'Watch Complete Playlist'}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {activeBook.pdfUrl && (
                  <a
                    href={activeBook.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Read / Download Full Book PDF
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* CHAPTER-WISE ACCORDION SECTION */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-indigo-600" />
                Chapter-Wise Lectures, PDFs &amp; Study Resources
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any chapter below to view its videos, notes, PDFs, and AI study materials.
              </p>
            </div>

            {activeChapters.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={expandAllChapters}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={collapseAllChapters}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                >
                  Collapse All
                </button>
              </div>
            )}
          </div>

          {bookDetailLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading chapters...
            </div>
          ) : activeChapters.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">
                No individual chapters uploaded yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {activeBook.fullPlaylistUrl || activeBook.pdfUrl
                  ? 'You can still use the Full Book Playlist or Full Book PDF buttons above while chapters are being organized.'
                  : 'Chapters and study materials for this book will appear here as soon as your teacher adds them.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeChapters.map((ch) => {
                const isOpen = Boolean(expandedChapterIds[ch.id]);

                // Merge new chapter videoLinks + any legacy linked lectures with YouTube/video URLs
                const combinedVideos = [];
                const seenUrls = new Set();

                (Array.isArray(ch.videoLinks) ? ch.videoLinks : []).forEach(
                  (v, idx) => {
                    if (v?.url && !seenUrls.has(v.url)) {
                      seenUrls.add(v.url);
                      combinedVideos.push({
                        key: `${ch.id}-vl-${idx}`,
                        title: v.title || `Video Lecture ${idx + 1}`,
                        url: v.url,
                        duration: v.duration || '',
                      });
                    }
                  }
                );

                (Array.isArray(ch.lectures) ? ch.lectures : []).forEach(
                  (lec, idx) => {
                    const url = lec.youtubeUrl || lec.videoUrl || '';
                    if (url && !seenUrls.has(url)) {
                      seenUrls.add(url);
                      combinedVideos.push({
                        key: `${ch.id}-lec-${idx}`,
                        title: lec.title || `Recorded Lecture ${idx + 1}`,
                        url,
                        duration: lec.duration || '',
                      });
                    }
                  }
                );

                const extraResources = Array.isArray(ch.resources)
                  ? ch.resources
                  : [];
                const hasApprovedAi = Boolean(
                  ch.hasApprovedAnalysis || ch.isAnalysisPublished
                );
                const hasAnyContent =
                  combinedVideos.length > 0 ||
                  Boolean(ch.pdfUrl) ||
                  Boolean(ch.notesUrl) ||
                  extraResources.length > 0 ||
                  hasApprovedAi;

                return (
                  <div
                    key={ch.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isOpen
                        ? 'border-indigo-300 shadow-sm bg-white'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    {/* Accordion Header */}
                    <button
                      type="button"
                      onClick={() => toggleChapter(ch.id)}
                      className="w-full p-4 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            isOpen
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-slate-200 text-indigo-700'
                          }`}
                        >
                          {formatChapterNum(ch.number)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm sm:text-base text-slate-900">
                            Chapter {formatChapterNum(ch.number)} – {ch.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            {combinedVideos.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                                <YoutubeIcon className="w-3 h-3" />
                                {combinedVideos.length}{' '}
                                {combinedVideos.length === 1
                                  ? 'Video'
                                  : 'Videos'}
                              </span>
                            )}
                            {ch.pdfUrl && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                                Chapter PDF
                              </span>
                            )}
                            {ch.notesUrl && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-700 text-[10px] font-bold">
                                Notes
                              </span>
                            )}
                            {extraResources.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 text-[10px] font-bold">
                                +{extraResources.length} Resources
                              </span>
                            )}
                            {hasApprovedAi && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                <Sparkles className="w-3 h-3" />
                                AI Guide &amp; MCQs
                              </span>
                            )}
                            {!hasAnyContent && (
                              <span className="text-[11px] text-slate-400 font-medium">
                                No resources added yet
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-slate-500">
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5 text-indigo-600" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </div>
                    </button>

                    {/* Accordion Body */}
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                        {(ch.description || ch.overview || ch.pageRange) && (
                          <div className="text-xs text-slate-600 leading-relaxed space-y-1">
                            {ch.pageRange && (
                              <p className="text-[11px] font-bold text-slate-500">
                                Textbook Pages: {ch.pageRange}
                              </p>
                            )}
                            {(ch.description || ch.overview) && (
                              <p>{ch.description || ch.overview}</p>
                            )}
                          </div>
                        )}

                        {!hasAnyContent ? (
                          <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                            Resources for this chapter have not been uploaded yet.
                            {activeBook.fullPlaylistUrl
                              ? ' You can watch the Complete Book Playlist at the top of this page.'
                              : ' Please check back soon.'}
                          </div>
                        ) : (
                          <>
                            {/* CHAPTER VIDEOS */}
                            {combinedVideos.length > 0 && (
                              <div className="space-y-2.5">
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <YoutubeIcon className="w-4 h-4 text-rose-600" />
                                  Chapter Video Lectures ({combinedVideos.length})
                                </p>

                                <div className="space-y-2.5">
                                  {combinedVideos.map((vid) => {
                                    const embedUrl = extractYouTubeEmbedUrl(
                                      vid.url
                                    );
                                    const isPlaying =
                                      inlineVideoKey === vid.key && embedUrl;

                                    return (
                                      <div
                                        key={vid.key}
                                        className="rounded-xl border border-rose-100 bg-rose-50/40 overflow-hidden"
                                      >
                                        <div className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <PlayCircle className="w-5 h-5 text-rose-600 shrink-0" />
                                            <div className="min-w-0">
                                              <p className="text-xs font-bold text-slate-900 truncate">
                                                {vid.title}
                                              </p>
                                              {vid.duration && (
                                                <p className="text-[11px] text-slate-500">
                                                  Duration: {vid.duration}
                                                </p>
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-2 shrink-0">
                                            {embedUrl && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setInlineVideoKey(
                                                    isPlaying ? '' : vid.key
                                                  )
                                                }
                                                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                                              >
                                                {isPlaying
                                                  ? 'Hide Player'
                                                  : 'Watch Here'}
                                              </button>
                                            )}
                                            <a
                                              href={vid.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                                            >
                                              YouTube
                                              <ExternalLink className="w-3 h-3" />
                                            </a>
                                          </div>
                                        </div>

                                        {isPlaying && (
                                          <div className="p-3 pt-0">
                                            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                                              <iframe
                                                src={embedUrl}
                                                title={vid.title}
                                                className="w-full h-full"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                              />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {/* CHAPTER PDF, NOTES & EXTRA RESOURCES */}
                            {(ch.pdfUrl ||
                              ch.notesUrl ||
                              extraResources.length > 0) && (
                              <div className="space-y-2.5">
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <FileText className="w-4 h-4 text-indigo-600" />
                                  PDFs, Notes &amp; Study Downloads
                                </p>

                                <div className="flex flex-wrap gap-2.5">
                                  {ch.pdfUrl && (
                                    <a
                                      href={ch.pdfUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      Chapter PDF
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}

                                  {ch.notesUrl && (
                                    <a
                                      href={ch.notesUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                      Chapter Notes
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}

                                  {extraResources.map((r, rIdx) => (
                                    <a
                                      key={rIdx}
                                      href={r.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 text-slate-800 text-xs font-bold"
                                    >
                                      <Link2 className="w-3.5 h-3.5 text-indigo-600" />
                                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                        {r.type || 'LINK'}
                                      </span>
                                      {r.title || `Study Resource ${rIdx + 1}`}
                                      <ExternalLink className="w-3 h-3 text-slate-400" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* APPROVED AI STUDY GUIDE & MCQS BUTTON */}
                            {hasApprovedAi && (
                              <div className="pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  disabled={aiLoading}
                                  onClick={() =>
                                    openAiStudyGuide(activeBook.id, ch.id)
                                  }
                                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                                >
                                  <Sparkles className="w-4 h-4" />
                                  {aiLoading
                                    ? 'Opening AI Study Guide...'
                                    : 'Open AI Study Guide, Q&A & Practice MCQs'}
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: STUDENT BOOKS CATALOG
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <GraduationCap className="w-4 h-4" />
              Textbooks &amp; Chapter-Wise Study Hub
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Books Library &amp; Chapter Resources
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl">
              Browse New and Old syllabus textbooks organized by class, subject, semester, and academic year — with full YouTube playlists, chapter-wise videos, PDFs, notes, and AI practice MCQs.
            </p>
          </div>
          <button
            type="button"
            onClick={loadCatalog}
            className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Library
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Class Filter Buttons */}
      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedClassId('');
              setSelectedSubjectId('');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              selectedClassId === ''
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Classes
          </button>
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => {
                setSelectedClassId(cls.id);
                setSelectedSubjectId('');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                selectedClassId === cls.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>
      )}

      {/* Advanced Filters Card */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books by title, subject, board..."
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="">All Subjects</option>
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={bookTypeFilter}
            onChange={(e) => setBookTypeFilter(e.target.value)}
            className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
          >
            <option value="">All Editions (New &amp; Old)</option>
            <option value="NEW">New Books</option>
            <option value="OLD">Old Books</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">Semester</option>
              {semesterOptions.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">Year</option>
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Books Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">
          Loading Books Library...
        </div>
      ) : filteredBooks.length === 0 ? (
        <Card className="p-12 text-center space-y-2">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-base text-slate-800">
            No books found for these filters
          </h3>
          <p className="text-xs text-slate-500">
            Try switching to &quot;All Classes&quot; or clearing your search filters.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBooks.map((book) => (
            <Card
              key={book.id}
              className="overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                {/* Cover / Top Banner */}
                <div className="relative h-40 bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 overflow-hidden">
                  {book.coverImageUrl ? (
                    <img
                      src={book.coverImageUrl}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-5 flex flex-col justify-between text-white">
                      <BookMarked className="w-8 h-8 opacity-85" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                          {book.className}
                        </p>
                        <p className="text-lg font-extrabold leading-tight">
                          {book.subjectName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Corner Badges */}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold shadow-sm ${
                        book.bookType === 'OLD'
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {book.bookType === 'OLD' ? 'OLD BOOK' : 'NEW BOOK'}
                    </span>
                    {book.fullPlaylistUrl && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold shadow-sm">
                        <YoutubeIcon className="w-3 h-3" />
                        Playlist
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="primary">
                      {book.className} • {book.subjectName}
                    </Badge>
                    {book.board && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                        {book.board}
                      </span>
                    )}
                    {book.semester && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                        {book.semester}
                      </span>
                    )}
                    {book.academicYear && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                        {book.academicYear}
                      </span>
                    )}
                  </div>

                  <h2 className="font-extrabold text-base text-slate-900 leading-snug">
                    {book.title}
                  </h2>

                  {book.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {book.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-semibold text-slate-600">
                    <span className="text-indigo-700">
                      {book.totalChapters || 0}{' '}
                      {book.totalChapters === 1 ? 'Chapter' : 'Chapters'}
                    </span>
                    {book.pdfUrl && (
                      <span className="text-slate-600">• Book PDF</span>
                    )}
                    {book.approvedChapters > 0 && (
                      <span className="text-emerald-700">
                        • {book.approvedChapters} AI Guides
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-5 pb-5 pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openBook(book.id)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold text-center transition-colors"
                >
                  Open Book &amp; Chapters
                </button>

                {book.fullPlaylistUrl && (
                  <a
                    href={book.fullPlaylistUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200"
                    title="Watch Complete Book Playlist"
                  >
                    <YoutubeIcon className="w-4 h-4" />
                  </a>
                )}

                {book.pdfUrl && (
                  <a
                    href={book.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Open Book PDF"
                  >
                    <FileText className="w-4 h-4" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}