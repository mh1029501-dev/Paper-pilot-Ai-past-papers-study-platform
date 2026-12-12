'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Video,
  BookOpen,
  Check,
  Play,
  Sparkles,
  FileText,
  ArrowRight,
  Search,
  Bot,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge, ProgressBar } from '@/components/ui/uikit';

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

export default function RecordedLecturesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedClassName, setSelectedClassName] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [activeChapter, setActiveChapter] = useState(null);
  const [chapterSearch, setChapterSearch] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  const [aiTopicResult, setAiTopicResult] = useState(null);
  const [askingAiTopics, setAskingAiTopics] = useState(false);

  const loadCurriculum = useCallback(async (clsOverride = '') => {
    try {
      const q = clsOverride
        ? `?className=${encodeURIComponent(clsOverride)}`
        : '';
      const res = await apiFetch(`/lectures/curriculum${q}`);
      setData(res);
      setSelectedClassName((prev) => prev || res.activeClassName);
    } catch (err) {
      setError(err.message || 'Failed to load curriculum');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurriculum();
  }, [loadCurriculum]);

  const classes = data?.classes || [];
  const currentClass =
    classes.find((c) => c.name === selectedClassName) || classes[0];
  const books = currentClass?.books || [];
  const currentBook =
    books.find((b) => b.id === selectedBookId) || books[0] || null;

  const filteredChapters = (currentBook?.chapters || []).filter((ch) =>
    ch.title.toLowerCase().includes(chapterSearch.toLowerCase())
  );

  const activeLecture = activeChapter?.lectures?.[0] || null;
  const embedUrl = activeLecture
    ? toYoutubeEmbedUrl(activeLecture.youtubeUrl, activeLecture.playlistUrl)
    : null;

  const handleAskAiImportantTopics = async () => {
    if (!activeChapter || !currentBook) return;
    setAskingAiTopics(true);
    setError('');
    try {
      const res = await apiFetch('/lectures/ai-important-topics', {
        method: 'POST',
        body: JSON.stringify({
          className: currentClass?.name || 'Class 9',
          subjectName: currentBook.name,
          chapterTitle: activeChapter.title,
          chapterId: activeChapter.id,
        }),
      });
      setAiTopicResult(res);
      await loadCurriculum(selectedClassName);
    } catch (err) {
      setError(err.message);
    } finally {
      setAskingAiTopics(false);
    }
  };

  const handleMarkCompleted = async (lecture) => {
    if (!lecture) return;
    setSavingProgress(true);
    try {
      await apiFetch(`/lectures/${lecture.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({
          completed: !lecture.completed,
          progressPercent: !lecture.completed ? 100 : 50,
        }),
      });
      await loadCurriculum(selectedClassName);
      setActiveChapter((prev) =>
        prev
          ? {
              ...prev,
              completed: !lecture.completed,
              lectures: prev.lectures.map((l) =>
                l.id === lecture.id
                  ? {
                      ...l,
                      completed: !lecture.completed,
                      progressPercent: !lecture.completed ? 100 : 50,
                    }
                  : l
              ),
            }
          : null
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading Class 9th–12th Books, Chapters &amp; Recorded Lectures...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Video className="w-6 h-6 text-indigo-600" />
            Recorded Lectures &amp; Books (Class 9th–12th)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Select your Class, Book, and Chapter to watch lectures and explore important exam topics.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {classes.map((cls) => (
            <button
              key={cls.id}
              onClick={() => {
                setSelectedClassName(cls.name);
                setSelectedBookId('');
                setActiveChapter(null);
                setAiTopicResult(null);
                loadCurriculum(cls.name);
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                currentClass?.id === cls.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Recommended Lectures */}
      {data?.recommendations?.length > 0 && (
        <Card className="p-5 bg-indigo-50/60 border-indigo-100 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Recommended Study Path ({currentClass?.name})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data.recommendations.map((rec) => (
              <div
                key={rec.lectureId}
                className="bg-white rounded-xl border border-indigo-100 p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <Badge
                    variant={
                      rec.priority === 'Weak Topic Fix' ? 'danger' : 'primary'
                    }
                  >
                    {rec.priority}
                  </Badge>
                  <p className="text-xs font-bold text-slate-900 mt-2">
                    {rec.bookName} • {rec.chapterTitle}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">{rec.reason}</p>
                </div>
                <button
                  onClick={() => {
                    const b = currentClass.books.find(
                      (x) => x.name === rec.bookName
                    );
                    if (b) {
                      setSelectedBookId(b.id);
                      const ch = b.chapters.find((c) =>
                        c.lectures.some((l) => l.id === rec.lectureId)
                      );
                      if (ch) {
                        setActiveChapter(ch);
                        setAiTopicResult(null);
                      }
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600"
                >
                  <Play className="w-3.5 h-3.5" /> Watch Lecture
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Books Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {books.map((book) => {
          const selected = currentBook?.id === book.id;
          return (
            <button
              key={book.id}
              onClick={() => {
                setSelectedBookId(book.id);
                setActiveChapter(null);
                setAiTopicResult(null);
              }}
              className={`text-left p-3.5 rounded-2xl border transition-all ${
                selected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <BookOpen
                  className={`w-4 h-4 ${
                    selected ? 'text-indigo-200' : 'text-indigo-600'
                  }`}
                />
                <span className="text-[11px] font-semibold opacity-80">
                  {book.chaptersCount} Chs
                </span>
              </div>
              <p className="font-bold text-sm mt-2 truncate">{book.name}</p>
              <p className="text-[11px] mt-1 opacity-80">
                {book.completedLectures}/{book.totalLectures} Watched
              </p>
            </button>
          );
        })}
      </div>

      {/* Chapters + Video Player */}
      {currentBook && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {currentBook.name} Chapters
              </h2>
              <Badge variant="primary">{currentBook.progressPercent}%</Badge>
            </div>
            <ProgressBar value={currentBook.progressPercent} />
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                placeholder="Search chapter..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredChapters.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    setActiveChapter(ch);
                    setAiTopicResult(null);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    activeChapter?.id === ch.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-indigo-600">
                      Chapter {ch.number}
                    </span>
                    {ch.completed && <Badge variant="success">Watched</Badge>}
                  </div>
                  <p className="text-xs font-semibold mt-1">{ch.title}</p>
                </button>
              ))}
            </div>
          </Card>

          <div className="lg:col-span-2">
            {!activeChapter ? (
              <Card className="p-10 text-center space-y-2">
                <Play className="w-10 h-10 text-indigo-600 mx-auto" />
                <h3 className="font-bold text-slate-900">
                  Select a Chapter from {currentBook.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Watch YouTube playlists, check textbook PDF, and ask AI to highlight important exam topics.
                </p>
              </Card>
            ) : (
              <Card className="p-6 space-y-5">
                {embedUrl ? (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950">
                    <iframe
                      src={embedUrl}
                      title={activeChapter.title}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="aspect-video w-full rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
                    <Video className="w-10 h-10 text-indigo-400 mb-2" />
                    <p className="font-bold text-sm">
                      Video Playlist Pending from Admin
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      You can still ask AI below to identify important exam topics &amp; practice chapter quizzes!
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <Badge variant="primary">
                      {currentClass?.name} • {currentBook.name} • Ch{' '}
                      {activeChapter.number}
                    </Badge>
                    <h2 className="text-xl font-bold text-slate-900 mt-2">
                      {activeChapter.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleAskAiImportantTopics}
                      disabled={askingAiTopics}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {askingAiTopics
                        ? 'AI Analyzing...'
                        : 'Ask AI: Important Topics'}
                    </button>
                    <button
                      onClick={() => handleMarkCompleted(activeLecture)}
                      disabled={savingProgress}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                        activeLecture?.completed
                          ? 'bg-emerald-600'
                          : 'bg-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      {activeLecture?.completed
                        ? 'Completed'
                        : 'Mark Completed'}
                    </button>
                  </div>
                </div>

                {currentBook.bookPdfUrl && (
                  <a
                    href={currentBook.bookPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3.5 py-2 rounded-xl"
                  >
                    <BookOpen className="w-4 h-4" />
                    Open {currentBook.name} Book PDF
                  </a>
                )}

                {aiTopicResult && (
                  <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2.5">
                    <p className="text-xs font-bold text-indigo-950">
                      AI Exam Focus for Chapter {activeChapter.number}:
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-indigo-900">
                      {(aiTopicResult.likelyQuestions || []).map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                    {aiTopicResult.examTip && (
                      <p className="text-xs font-medium text-indigo-800">
                        Tip: {aiTopicResult.examTip}
                      </p>
                    )}
                  </div>
                )}

                {(activeChapter.importantTopics?.length > 0 ||
                  activeChapter.topics?.length > 0) && (
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                    <p className="text-xs font-bold text-amber-950">
                      Important Topics in This Chapter (Choose to Study or Take Quiz):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(activeChapter.importantTopics?.length > 0
                        ? activeChapter.importantTopics
                        : activeChapter.topics
                      ).map((topicName) => (
                        <div
                          key={topicName}
                          className="inline-flex items-center gap-2 bg-white border border-amber-300 rounded-xl px-3 py-1.5 text-xs"
                        >
                          <span className="font-semibold text-slate-900">
                            {topicName}
                          </span>
                          <Link
                            href={`/assistant?className=${encodeURIComponent(
                              currentClass?.name || 'Class 9'
                            )}&subject=${encodeURIComponent(
                              currentBook.name
                            )}&chapter=${encodeURIComponent(
                              activeChapter.title
                            )}&topic=${encodeURIComponent(topicName)}`}
                            className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-0.5"
                          >
                            <Bot className="w-3 h-3" /> Ask AI
                          </Link>
                          <span className="text-slate-300">|</span>
                          <Link
                            href={`/quiz?className=${encodeURIComponent(
                              currentClass?.name || 'Class 9'
                            )}&subject=${encodeURIComponent(
                              currentBook.name
                            )}&chapter=${encodeURIComponent(
                              activeChapter.title
                            )}&topic=${encodeURIComponent(topicName)}`}
                            className="text-emerald-700 font-semibold hover:underline inline-flex items-center gap-0.5"
                          >
                            Quiz <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    Chapter Overview &amp; Notes
                  </p>
                  <p className="text-xs text-slate-700 whitespace-pre-line">
                    {activeChapter.overview || activeLecture?.notes}
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}