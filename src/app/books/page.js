'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  FileText,
  Sparkles,
  Video,
  Play,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ExternalLink,
  Search,
  Lightbulb,
  HelpCircle,
  ListChecks,
  BookMarked,
  Award,
  Bot,
  ArrowRight,
  Clock,
  User,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';

const CLASS_LIST = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];

function toYoutubeEmbedUrl(youtubeUrl, playlistUrl) {
  const safeUrl = (str) => {
    try {
      return new URL(str);
    } catch {
      return null;
    }
  };
  if (youtubeUrl) {
    const u = safeUrl(youtubeUrl);
    if (u) {
      const v = u.searchParams.get('v');
      const list = u.searchParams.get('list');
      if (v && list) return `https://www.youtube.com/embed/${v}?list=${list}`;
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '');
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
      if (u.pathname.includes('/embed/')) return youtubeUrl;
    }
  }
  if (playlistUrl) {
    const u = safeUrl(playlistUrl);
    const list = u?.searchParams.get('list');
    if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
  }
  return null;
}

function normalizeBook(b) {
  return {
    ...b,
    id: b.id || b._id,
    className:
      b.className || b.classLevelName || b.classLevel?.name || 'Class 9',
    subjectName: b.subjectName || b.subject?.name || 'General',
    title:
      b.title ||
      `${b.className || 'Class 9'} ${b.subjectName || 'Subject'} Textbook`,
    pdfUrl: b.pdfUrl || b.fileUrl || '',
    chaptersCount:
      b.chaptersCount ?? b.totalChapters ?? b.chapters?.length ?? 0,
    approvedChaptersCount:
      b.approvedChaptersCount ?? b.publishedChaptersCount ?? 0,
  };
}

function normalizeChapter(ch, idx = 0) {
  return {
    ...ch,
    id: ch.id || ch._id,
    number: ch.number ?? ch.chapterNumber ?? idx + 1,
    title: ch.title || `Chapter ${idx + 1}`,
  };
}

export default function StudentBooksPage() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeBook, setActiveBook] = useState(null);
  const [bookChapters, setBookChapters] = useState([]);
  const [loadingBook, setLoadingBook] = useState(false);

  const [activeChapter, setActiveChapter] = useState(null);
  const [chapterAnalysis, setChapterAnalysis] = useState(null);
  const [chapterLectures, setChapterLectures] = useState([]);
  const [activeLectureIdx, setActiveLectureIdx] = useState(0);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [materialTab, setMaterialTab] = useState('topics');

  const [mcqAnswers, setMcqAnswers] = useState({});

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/books/student');
      const list = Array.isArray(res) ? res : res?.books || [];
      const normalized = list.map(normalizeBook);
      setBooks(normalized);
      if (res?.activeClassName) {
        const hasInClass = normalized.some(
          (b) =>
            b.className.toLowerCase() === res.activeClassName.toLowerCase(),
        );
        if (hasInClass) setSelectedClass(res.activeClassName);
      }
    } catch (err) {
      setError(err.message || 'Failed to load books');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const availableSubjects = useMemo(() => {
    const set = new Set();
    books.forEach((b) => {
      if (selectedClass === 'ALL' || b.className === selectedClass) {
        if (b.subjectName) set.add(b.subjectName);
      }
    });
    return Array.from(set).sort();
  }, [books, selectedClass]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (selectedClass !== 'ALL' && b.className !== selectedClass) return false;
      if (selectedSubject !== 'ALL' && b.subjectName !== selectedSubject)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          b.subjectName.toLowerCase().includes(q) ||
          b.className.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [books, selectedClass, selectedSubject, searchQuery]);

  const handleOpenBook = async (book) => {
    setActiveBook(book);
    setActiveChapter(null);
    setChapterAnalysis(null);
    setChapterLectures([]);
    setBookChapters([]);
    setLoadingBook(true);
    setError('');
    try {
      const res = await apiFetch(`/books/student/${book.id}`);
      const detail = res?.book ? normalizeBook(res.book) : book;
      setActiveBook(detail);
      const chList = (res?.chapters || res?.book?.chapters || []).map(
        normalizeChapter,
      );
      setBookChapters(chList);
    } catch (err) {
      setError(err.message || 'Failed to load book chapters');
    } finally {
      setLoadingBook(false);
    }
  };

  const handleOpenChapter = async (ch) => {
    if (!activeBook) return;
    setActiveChapter(ch);
    setChapterAnalysis(null);
    setChapterLectures([]);
    setActiveLectureIdx(0);
    setMcqAnswers({});
    setMaterialTab('topics');
    setLoadingChapter(true);
    setError('');

    try {
      const res = await apiFetch(
        `/books/student/${activeBook.id}/chapters/${ch.id}`,
      );
      const chData = res?.chapter || res || ch;
      setActiveChapter(normalizeChapter(chData));
      const analysis =
        chData?.aiAnalysis || res?.aiAnalysis || res?.analysis || null;
      setChapterAnalysis(analysis);

      let lecs = res?.lectures || chData?.lectures || [];
      if (!lecs || lecs.length === 0) {
        try {
          const lecRes = await apiFetch(`/lectures/by-chapter/${ch.id}`);
          lecs = Array.isArray(lecRes) ? lecRes : lecRes?.lectures || [];
        } catch {
          lecs = [];
        }
      }
      setChapterLectures(lecs);
      if (!analysis && lecs.length > 0) {
        setMaterialTab('lectures');
      }
    } catch (err) {
      setError(err.message || 'Failed to load chapter material');
    } finally {
      setLoadingChapter(false);
    }
  };

  const activeLecture = chapterLectures[activeLectureIdx] || null;
  const activeEmbedUrl =
    activeLecture && !activeLecture.videoUrl
      ? toYoutubeEmbedUrl(activeLecture.youtubeUrl, activeLecture.playlistUrl)
      : null;

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading Published Textbooks &amp; AI Study Material...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            Textbooks &amp; AI Chapter Study Material
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse textbooks by Class &amp; Subject, open complete PDFs, study AI chapter notes, practice MCQs, and watch recorded lectures.
          </p>
        </div>

        {activeBook && (
          <button
            onClick={() => {
              if (activeChapter) {
                setActiveChapter(null);
                setChapterAnalysis(null);
              } else {
                setActiveBook(null);
                setBookChapters([]);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            {activeChapter ? `Back to ${activeBook.title}` : 'All Books'}
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {!activeBook && (
        <>
          <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setSelectedClass('ALL');
                  setSelectedSubject('ALL');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedClass === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All Classes
              </button>
              {CLASS_LIST.map((cls) => (
                <button
                  key={cls}
                  onClick={() => {
                    setSelectedClass(cls);
                    setSelectedSubject('ALL');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedClass === cls
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
              >
                <option value="ALL">All Subjects</option>
                {availableSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search book or subject..."
                  className="pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs w-full sm:w-56"
                />
              </div>
            </div>
          </Card>

          {filteredBooks.length === 0 ? (
            <Card className="p-12 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-800">
                No Published Books Found
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No textbooks match your current filter. Try selecting &ldquo;All Classes&rdquo; or check back once your teacher publishes a textbook.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBooks.map((book) => (
                <Card
                  key={book.id}
                  className="p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">
                        {book.className} • {book.subjectName}
                      </Badge>
                      {book.edition && (
                        <span className="text-[11px] font-medium text-slate-500">
                          {book.edition}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {book.title}
                    </h2>
                    {book.board && (
                      <p className="text-xs text-slate-500">{book.board}</p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-slate-600">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100">
                        {book.chaptersCount} Chapters
                      </span>
                      {book.approvedChaptersCount > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                          {book.approvedChaptersCount} AI Guides Ready
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleOpenBook(book)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Open Book &amp; Chapters
                    </button>
                    {book.pdfUrl && (
                      <a
                        href={book.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                        title="Open Full PDF"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        PDF
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {activeBook && !activeChapter && (
        <div className="space-y-5">
          <Card className="p-6 bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                  {activeBook.className} • {activeBook.subjectName}
                  {activeBook.board ? ` • ${activeBook.board}` : ''}
                </span>
                <h2 className="text-2xl font-bold">{activeBook.title}</h2>
                <p className="text-xs text-indigo-100">
                  {bookChapters.length} Chapters • Click any chapter to view approved AI study material, practice MCQs, and watch recorded lectures.
                </p>
              </div>
              {activeBook.pdfUrl && (
                <a
                  href={activeBook.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 text-xs font-bold hover:bg-indigo-50 w-fit shrink-0"
                >
                  <FileText className="w-4 h-4" />
                  Read Full Book PDF
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </Card>

          {loadingBook ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading chapters...
            </div>
          ) : bookChapters.length === 0 ? (
            <Card className="p-10 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-800 text-sm">
                Chapters are being prepared by Admin
              </p>
              <p className="text-xs text-slate-500">
                You can still read the complete textbook PDF using the button above!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bookChapters.map((ch) => {
                const hasApprovedAi =
                  ch.isAnalysisPublished || ch.analysisStatus === 'APPROVED';
                return (
                  <Card
                    key={ch.id}
                    className="p-5 flex flex-col justify-between gap-3 hover:border-indigo-300 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-indigo-600">
                          Chapter {ch.number}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {hasApprovedAi ? (
                            <Badge variant="success">AI Guide Ready</Badge>
                          ) : (
                            <Badge variant="default">Overview</Badge>
                          )}
                          {ch.lecturesCount > 0 && (
                            <Badge variant="primary">
                              {ch.lecturesCount} Lecture
                              {ch.lecturesCount > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <h3 className="font-bold text-slate-900 mt-1.5 text-sm">
                        {ch.title}
                      </h3>
                      {ch.pageRange && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Pages: {ch.pageRange}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleOpenChapter(ch)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-xs font-semibold transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Open Chapter Study Workspace
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeBook && activeChapter && (
        <div className="space-y-5">
          <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <Badge variant="primary">
                {activeBook.className} • {activeBook.subjectName} • Chapter{' '}
                {activeChapter.number}
              </Badge>
              <h2 className="text-xl font-bold text-slate-900 mt-2">
                {activeChapter.title}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeBook.pdfUrl && (
                <a
                  href={activeBook.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Book PDF
                </a>
              )}
              <Link
                href={`/assistant?className=${encodeURIComponent(
                  activeBook.className,
                )}&subject=${encodeURIComponent(
                  activeBook.subjectName,
                )}&chapter=${encodeURIComponent(activeChapter.title)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                <Bot className="w-3.5 h-3.5" />
                Ask AI Tutor
              </Link>
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'topics', label: 'Topics & Concepts', icon: Lightbulb },
              { id: 'questions', label: 'Short & Long Qs', icon: HelpCircle },
              { id: 'mcqs', label: 'Practice MCQs', icon: ListChecks },
              {
                id: 'definitions',
                label: 'Definitions & Exam Prep',
                icon: BookMarked,
              },
              {
                id: 'lectures',
                label: `Recorded Lectures (${chapterLectures.length})`,
                icon: Video,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = materialTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMaterialTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {loadingChapter ? (
            <Card className="p-12 text-center text-sm text-slate-500">
              Loading approved AI chapter study material...
            </Card>
          ) : materialTab === 'lectures' ? (
            <Card className="p-6 space-y-5">
              {chapterLectures.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Video className="w-9 h-9 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-800 text-sm">
                    No Recorded Lectures Linked to This Chapter Yet
                  </p>
                  <p className="text-xs text-slate-500">
                    Check the Recorded Lectures tab or come back once your teacher uploads a lecture for this chapter.
                  </p>
                </div>
              ) : (
                <>
                  {activeLecture?.videoUrl ? (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black">
                      <video
                        key={activeLecture.videoUrl}
                        src={activeLecture.videoUrl}
                        controls
                        playsInline
                        className="w-full h-full object-contain bg-black"
                      />
                    </div>
                  ) : activeEmbedUrl ? (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950">
                      <iframe
                        key={activeEmbedUrl}
                        src={activeEmbedUrl}
                        title={activeLecture.title || activeChapter.title}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl bg-slate-900 text-white text-center text-xs">
                      Video link unavailable for this lecture item.
                    </div>
                  )}

                  {activeLecture && (
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        {activeLecture.title}
                      </h3>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                        {activeLecture.teacherName && (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {activeLecture.teacherName}
                          </span>
                        )}
                        {activeLecture.durationMinutes > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {activeLecture.durationMinutes} mins
                          </span>
                        )}
                      </div>
                      {activeLecture.description && (
                        <p className="text-xs text-slate-600 pt-1 whitespace-pre-line">
                          {activeLecture.description}
                        </p>
                      )}
                    </div>
                  )}

                  {chapterLectures.length > 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      {chapterLectures.map((lec, idx) => (
                        <button
                          key={lec.id || lec._id || idx}
                          onClick={() => setActiveLectureIdx(idx)}
                          className={`text-left p-3 rounded-xl border transition-colors ${
                            activeLectureIdx === idx
                              ? 'border-indigo-600 bg-indigo-50'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 truncate">
                              <Play className="w-3 h-3 text-indigo-600 shrink-0" />
                              {lec.title || `Lecture ${idx + 1}`}
                            </span>
                            <Badge variant="primary">
                              {lec.videoUrl ? 'MP4' : 'YouTube'}
                            </Badge>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Card>
          ) : !chapterAnalysis ? (
            <Card className="p-10 text-center space-y-2">
              <Sparkles className="w-9 h-9 text-indigo-400 mx-auto" />
              <h3 className="font-bold text-slate-900 text-sm">
                AI Study Material Pending Admin Approval
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Admin has not published the AI analysis for this chapter yet. Meanwhile, you can watch Recorded Lectures, read the Book PDF, or ask the AI Tutor!
              </p>
            </Card>
          ) : (
            <>
              {materialTab === 'topics' && (
                <div className="space-y-5">
                  {(chapterAnalysis.summary || chapterAnalysis.overview) && (
                    <Card className="p-5 bg-indigo-50/50 border-indigo-100 space-y-2">
                      <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        Chapter Summary
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {chapterAnalysis.summary || chapterAnalysis.overview}
                      </p>
                    </Card>
                  )}

                  {chapterAnalysis.importantTopics?.length > 0 && (
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Important Exam Topics
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {chapterAnalysis.importantTopics.map((item, idx) => {
                          const title =
                            typeof item === 'string'
                              ? item
                              : item.title || item.topic || `Topic ${idx + 1}`;
                          const desc =
                            typeof item === 'object'
                              ? item.explanation || item.description || ''
                              : '';
                          const weight =
                            typeof item === 'object' ? item.importance : '';
                          return (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900">
                                  {idx + 1}. {title}
                                </span>
                                {weight && (
                                  <Badge variant="primary">{weight}</Badge>
                                )}
                              </div>
                              {desc && (
                                <p className="text-xs text-slate-600">{desc}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  )}

                  {chapterAnalysis.keyConcepts?.length > 0 && (
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Key Concepts
                      </h3>
                      <div className="space-y-2.5">
                        {chapterAnalysis.keyConcepts.map((item, idx) => {
                          const title =
                            typeof item === 'string'
                              ? item
                              : item.concept || item.title || `Concept ${idx + 1}`;
                          const explanation =
                            typeof item === 'object'
                              ? item.explanation || item.details || ''
                              : '';
                          return (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1"
                            >
                              <p className="text-xs font-bold text-indigo-700">
                                {title}
                              </p>
                              {explanation && (
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {explanation}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  )}
                </div>
              )}

              {materialTab === 'questions' && (
                <div className="space-y-5">
                  {chapterAnalysis.shortQuestions?.length > 0 && (
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Important Short Questions ({chapterAnalysis.shortQuestions.length})
                      </h3>
                      <div className="space-y-3">
                        {chapterAnalysis.shortQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                          >
                            <p className="text-xs sm:text-sm font-bold text-slate-900">
                              Q{idx + 1}: {typeof q === 'string' ? q : q.question}
                            </p>
                            {typeof q === 'object' && q.answer && (
                              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                                <span className="font-semibold text-indigo-700">
                                  Ans:{' '}
                                </span>
                                {q.answer}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {chapterAnalysis.longQuestions?.length > 0 && (
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Important Long Questions ({chapterAnalysis.longQuestions.length})
                      </h3>
                      <div className="space-y-3">
                        {chapterAnalysis.longQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100 space-y-2"
                          >
                            <p className="text-xs sm:text-sm font-bold text-slate-900">
                              Q{idx + 1}: {typeof q === 'string' ? q : q.question}
                            </p>
                            {typeof q === 'object' && (q.answer || q.outline) && (
                              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                                {q.answer || q.outline}
                              </p>
                            )}
                            {typeof q === 'object' &&
                              Array.isArray(q.keyPoints) &&
                              q.keyPoints.length > 0 && (
                                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                                  {q.keyPoints.map((pt, pIdx) => (
                                    <li key={pIdx}>{pt}</li>
                                  ))}
                                </ul>
                              )}
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              )}

              {materialTab === 'mcqs' && (
                <Card className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Interactive Practice MCQs ({chapterAnalysis.mcqs?.length || 0})
                    </h3>
                    {Object.keys(mcqAnswers).length > 0 && (
                      <button
                        onClick={() => setMcqAnswers({})}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Reset Quiz
                      </button>
                    )}
                  </div>

                  {!chapterAnalysis.mcqs?.length ? (
                    <p className="text-xs text-slate-500">
                      No MCQs available for this chapter.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {chapterAnalysis.mcqs.map((mcq, qIdx) => {
                        const chosen = mcqAnswers[qIdx];
                        const answered = chosen !== undefined;
                        const options = mcq.options || [];
                        const correctIdx =
                          typeof mcq.correctIndex === 'number'
                            ? mcq.correctIndex
                            : options.findIndex(
                                (opt) =>
                                  opt === mcq.correctAnswer ||
                                  opt?.toLowerCase?.() ===
                                    mcq.correctAnswer?.toLowerCase?.(),
                              );

                        return (
                          <div
                            key={qIdx}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                          >
                            <p className="text-xs sm:text-sm font-bold text-slate-900">
                              {qIdx + 1}. {mcq.question}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {options.map((opt, optIdx) => {
                                const isChosen = chosen === optIdx;
                                const isRight =
                                  correctIdx >= 0
                                    ? optIdx === correctIdx
                                    : opt === mcq.correctAnswer;
                                let btnStyle =
                                  'bg-white border-slate-200 text-slate-700 hover:border-indigo-400';
                                if (answered) {
                                  if (isRight) {
                                    btnStyle =
                                      'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                                  } else if (isChosen && !isRight) {
                                    btnStyle =
                                      'bg-rose-50 border-rose-500 text-rose-900 font-semibold';
                                  } else {
                                    btnStyle =
                                      'bg-white border-slate-200 text-slate-400';
                                  }
                                }
                                return (
                                  <button
                                    key={optIdx}
                                    onClick={() =>
                                      setMcqAnswers((prev) => ({
                                        ...prev,
                                        [qIdx]: optIdx,
                                      }))
                                    }
                                    className={`text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${btnStyle}`}
                                  >
                                    <span>
                                      {String.fromCharCode(65 + optIdx)}. {opt}
                                    </span>
                                    {answered && isRight && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                    {answered && isChosen && !isRight && (
                                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            {answered && mcq.explanation && (
                              <p className="text-xs text-indigo-900 bg-indigo-50 p-2.5 rounded-lg">
                                <span className="font-bold">Explanation: </span>
                                {mcq.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              )}

              {materialTab === 'definitions' && (
                <div className="space-y-5">
                  {chapterAnalysis.definitions?.length > 0 && (
                    <Card className="p-5 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Important Definitions ({chapterAnalysis.definitions.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {chapterAnalysis.definitions.map((def, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                          >
                            <p className="text-xs font-bold text-indigo-700">
                              {typeof def === 'string'
                                ? `Definition ${idx + 1}`
                                : def.term || def.title}
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {typeof def === 'string' ? def : def.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {(chapterAnalysis.examPreparation ||
                    chapterAnalysis.examPrep) && (
                    <Card className="p-5 bg-amber-50/60 border-amber-200 space-y-3">
                      <h3 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-600" />
                        Exam Preparation Guide
                      </h3>
                      {typeof (
                        chapterAnalysis.examPreparation ||
                        chapterAnalysis.examPrep
                      ) === 'string' ? (
                        <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                          {chapterAnalysis.examPreparation ||
                            chapterAnalysis.examPrep}
                        </p>
                      ) : Array.isArray(
                          chapterAnalysis.examPreparation ||
                            chapterAnalysis.examPrep,
                        ) ? (
                        <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-800">
                          {(
                            chapterAnalysis.examPreparation ||
                            chapterAnalysis.examPrep
                          ).map((tip, idx) => (
                            <li key={idx}>
                              {typeof tip === 'string' ? tip : JSON.stringify(tip)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="space-y-2.5 text-xs text-slate-800">
                          {Object.entries(
                            chapterAnalysis.examPreparation ||
                              chapterAnalysis.examPrep,
                          ).map(([key, val]) => (
                            <div key={key} className="space-y-1">
                              <p className="font-bold capitalize text-amber-950">
                                {key.replace(/([A-Z])/g, ' $1')}:
                              </p>
                              {Array.isArray(val) ? (
                                <ul className="list-disc pl-5 space-y-1">
                                  {val.map((v, i) => (
                                    <li key={i}>{String(v)}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="whitespace-pre-line">
                                  {String(val)}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}