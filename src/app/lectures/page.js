'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  ExternalLink,
  PlayCircle,
  ArrowLeft,
  ListVideo,
  RefreshCw,
  Video,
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

const subjectGradients = [
  'from-indigo-600 to-blue-600',
  'from-emerald-600 to-teal-600',
  'from-violet-600 to-purple-600',
  'from-rose-600 to-pink-600',
  'from-amber-600 to-orange-600',
  'from-sky-600 to-cyan-600',
];

export default function StudentRecordedLecturesPage() {
  const [classes, setClasses] = useState([]);
  const [completePlaylists, setCompletePlaylists] = useState([]);
  const [chapterLectures, setChapterLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedClassName, setSelectedClassName] = useState('Class 9');
  const [selectedSubjectName, setSelectedSubjectName] = useState('');
  const [selectedBookName, setSelectedBookName] = useState('');

  const loadLectures = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/playlists');
      const clsList = Array.isArray(res?.classes) ? res.classes : [];
      setClasses(clsList);
      setCompletePlaylists(
        Array.isArray(res?.completePlaylists) ? res.completePlaylists : []
      );
      setChapterLectures(
        Array.isArray(res?.chapterLectures) ? res.chapterLectures : []
      );
      if (clsList.length > 0) {
        setSelectedClassName((prev) =>
          clsList.some((c) => c.name === prev) ? prev : clsList[0].name
        );
      }
    } catch (err) {
      setError(err.message || 'Could not load recorded lectures right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLectures();
  }, [loadLectures]);

  const activeClassObj = useMemo(
    () => classes.find((c) => c.name === selectedClassName) || classes[0] || null,
    [classes, selectedClassName]
  );

  const classSubjects = useMemo(
    () => (Array.isArray(activeClassObj?.subjects) ? activeClassObj.subjects : []),
    [activeClassObj]
  );

  const activeSubjectObj = useMemo(
    () => classSubjects.find((s) => s.name === selectedSubjectName) || null,
    [classSubjects, selectedSubjectName]
  );

  const subjectBooks = useMemo(
    () => (Array.isArray(activeSubjectObj?.books) ? activeSubjectObj.books : []),
    [activeSubjectObj]
  );

  const resolvedBookName = useMemo(() => {
    if (selectedBookName && subjectBooks.some((b) => b.title === selectedBookName)) {
      return selectedBookName;
    }
    return subjectBooks[0]?.title || '';
  }, [selectedBookName, subjectBooks]);

  const activeBookObj = useMemo(
    () =>
      subjectBooks.find((b) => b.title === resolvedBookName) ||
      subjectBooks[0] ||
      null,
    [subjectBooks, resolvedBookName]
  );

  // Complete Playlists for selected Class + Subject
  const activeCompletePlaylists = useMemo(() => {
    if (!activeClassObj || !activeSubjectObj) return [];
    const subMatches = completePlaylists.filter(
      (p) =>
        p.className === activeClassObj.name &&
        p.subjectName.toLowerCase() === activeSubjectObj.name.toLowerCase()
    );
    if (subjectBooks.length > 1 && resolvedBookName) {
      const exact = subMatches.filter((p) => p.bookName === resolvedBookName);
      return exact.length > 0 ? exact : subMatches;
    }
    return subMatches;
  }, [
    completePlaylists,
    activeClassObj,
    activeSubjectObj,
    subjectBooks.length,
    resolvedBookName,
  ]);

  // Real Chapters of selected Subject + dynamically matched chapter-wise lectures
  const chapterRows = useMemo(() => {
    if (!activeClassObj || !activeSubjectObj) return [];

    const subjectLectures = chapterLectures.filter(
      (l) =>
        l.className === activeClassObj.name &&
        l.subjectName.toLowerCase() === activeSubjectObj.name.toLowerCase()
    );

    const dbChapters = Array.isArray(activeSubjectObj.chapters)
      ? activeSubjectObj.chapters
      : [];

    const targetChapters =
      activeBookObj?.id &&
      dbChapters.some((ch) => ch.bookId && ch.bookId === activeBookObj.id)
        ? dbChapters.filter((ch) => ch.bookId === activeBookObj.id)
        : dbChapters;

    const matchedLectureIds = new Set();

    const rows = targetChapters.map((ch) => {
      const lectures = subjectLectures.filter((l) => {
        if (l.chapterId && l.chapterId === ch.id) return true;
        if (
          typeof l.chapterNumber === 'number' &&
          l.chapterNumber === ch.number
        ) {
          return true;
        }
        if (
          l.chapterName &&
          l.chapterName.trim().toLowerCase() === ch.title.trim().toLowerCase()
        ) {
          return true;
        }
        return false;
      });

      lectures.forEach((l) => matchedLectureIds.add(l.id));

      return {
        key: ch.id,
        number: ch.number,
        title: ch.title,
        lectures,
      };
    });

    const extraGroups = new Map();
    subjectLectures.forEach((l) => {
      if (matchedLectureIds.has(l.id)) return;
      const key = `${l.chapterNumber || 0}-${(l.chapterName || '').toLowerCase()}`;
      if (!extraGroups.has(key)) {
        extraGroups.set(key, {
          key: `extra-${key}`,
          number: l.chapterNumber || rows.length + extraGroups.size + 1,
          title: l.chapterName || 'Chapter Lecture',
          lectures: [],
        });
      }
      extraGroups.get(key).lectures.push(l);
    });

    return [...rows, ...Array.from(extraGroups.values())].sort(
      (a, b) => (a.number || 0) - (b.number || 0)
    );
  }, [activeClassObj, activeSubjectObj, activeBookObj, chapterLectures]);

  const handleSelectSubject = (sub) => {
    setSelectedSubjectName(sub.name);
    setSelectedBookName(sub.books?.[0]?.title || '');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-600 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Video className="w-4 h-4" />
              Recorded Video Lectures
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Complete Subject Playlists &amp; Chapter-Wise Lectures
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 max-w-2xl">
              Select your Class and Subject to watch full textbook YouTube playlists or open individual chapter lectures directly on YouTube.
            </p>
          </div>
          <button
            type="button"
            onClick={loadLectures}
            className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* STEP 1: CLASS SELECTOR (CLASS 9 - CLASS 12) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {classes.map((cls) => {
          const active = cls.name === selectedClassName;
          return (
            <button
              key={cls.id || cls.name}
              type="button"
              onClick={() => {
                setSelectedClassName(cls.name);
                setSelectedSubjectName('');
                setSelectedBookName('');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cls.name}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">
          Loading Recorded Lectures...
        </div>
      ) : !activeSubjectObj ? (
        /* STEP 2: SUBJECT CARDS GRID */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base sm:text-lg text-slate-900">
              {selectedClassName} — Choose a Subject
            </h2>
            <span className="text-xs text-slate-500">
              {classSubjects.length} Subjects Available
            </span>
          </div>

          {classSubjects.length === 0 ? (
            <Card className="p-10 text-center text-xs text-slate-500">
              No subjects found for {selectedClassName}.
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {classSubjects.map((sub, idx) => {
                const playlistCount = completePlaylists.filter(
                  (p) =>
                    p.className === selectedClassName &&
                    p.subjectName.toLowerCase() === sub.name.toLowerCase()
                ).length;

                const chLecCount = chapterLectures.filter(
                  (l) =>
                    l.className === selectedClassName &&
                    l.subjectName.toLowerCase() === sub.name.toLowerCase()
                ).length;

                const gradient = subjectGradients[idx % subjectGradients.length];
                const bookTitle =
                  sub.books?.[0]?.title ||
                  `${selectedClassName} ${sub.name} Textbook`;

                return (
                  <button
                    key={sub.id || sub.name}
                    type="button"
                    onClick={() => handleSelectSubject(sub)}
                    className="text-left group rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      className={`p-5 bg-gradient-to-r ${gradient} text-white flex items-center justify-between`}
                    >
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                          {selectedClassName}
                        </p>
                        <h3 className="text-lg font-extrabold mt-0.5">
                          {sub.name}
                        </h3>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                        <YoutubeIcon className="w-5 h-5 text-white" />
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">{bookTitle}</span>
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {playlistCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold">
                            <ListVideo className="w-3.5 h-3.5" />
                            Complete Playlist
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-semibold">
                            No Full Playlist Yet
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                          <PlayCircle className="w-3.5 h-3.5" />
                          {chLecCount}{' '}
                          {chLecCount === 1
                            ? 'Chapter Lecture'
                            : 'Chapter Lectures'}
                        </span>
                      </div>

                      <div className="pt-1 text-xs font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                        Open Lectures →
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* STEP 3 & 4: BOOK + SECTION A (COMPLETE PLAYLIST) + SECTION B (CHAPTER-WISE LECTURES) */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedSubjectName('');
                setSelectedBookName('');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to {selectedClassName} Subjects
            </button>

            <Badge variant="primary">
              {selectedClassName} • {activeSubjectObj.name}
            </Badge>
          </div>

          {/* Available Book Card */}
          <Card className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Selected Book
                </p>
                <h2 className="font-extrabold text-base text-slate-900">
                  {resolvedBookName ||
                    `${selectedClassName} ${activeSubjectObj.name} Textbook`}
                </h2>
              </div>
            </div>

            {subjectBooks.length > 1 && (
              <select
                value={resolvedBookName}
                onChange={(e) => setSelectedBookName(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {subjectBooks.map((b) => (
                  <option key={b.id || b.title} value={b.title}>
                    {b.title}
                  </option>
                ))}
              </select>
            )}
          </Card>

          {/* SECTION A: COMPLETE SUBJECT PLAYLIST */}
          {activeCompletePlaylists.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <YoutubeIcon className="w-5 h-5 text-rose-600" />
                Complete Subject Playlist
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeCompletePlaylists.map((pl) => (
                  <Card
                    key={pl.id}
                    className="p-5 border-rose-200 bg-gradient-to-br from-white to-rose-50/40 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-extrabold uppercase">
                          Complete Subject Playlist
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {pl.subjectName}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-base text-slate-900">
                        {pl.lectureTitle || pl.playlistTitle}
                      </h3>
                      <p className="text-xs text-slate-500">{pl.bookName}</p>
                    </div>

                    <a
                      href={pl.youtubeUrl || pl.playlistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      <YoutubeIcon className="w-4 h-4" />
                      Watch Complete Playlist
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* SECTION B: CHAPTER-WISE LECTURES */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                  <PlayCircle className="w-5 h-5 text-indigo-600" />
                  Chapter-Wise Lectures
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any lecture button below to open it directly on YouTube.
                </p>
              </div>
              <Badge variant="neutral">
                {chapterRows.length}{' '}
                {chapterRows.length === 1 ? 'Chapter' : 'Chapters'}
              </Badge>
            </div>

            {chapterRows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No chapters found for {selectedClassName}{' '}
                {activeSubjectObj.name} yet.
              </div>
            ) : (
              <div className="space-y-3">
                {chapterRows.map((ch) => (
                  <div
                    key={ch.key}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-sm sm:text-base text-slate-900">
                        Chapter {ch.number}: {ch.title}
                      </h3>
                      {ch.lectures.length > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold">
                          {ch.lectures.length}{' '}
                          {ch.lectures.length === 1 ? 'Lecture' : 'Lectures'}
                        </span>
                      )}
                    </div>

                    {ch.lectures.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        No recorded lecture available for this chapter yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        {ch.lectures.map((lec, idx) => (
                          <a
                            key={lec.id}
                            href={lec.youtubeUrl || lec.playlistUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-indigo-200 hover:border-rose-500 hover:bg-rose-50/50 text-slate-900 text-xs font-bold transition-colors shadow-xs"
                          >
                            <YoutubeIcon className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>
                              Watch Lecture {idx + 1}
                              {lec.lectureTitle &&
                              lec.lectureTitle.toLowerCase() !==
                                `lecture ${idx + 1}`
                                ? ` — ${lec.lectureTitle}`
                                : ''}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}