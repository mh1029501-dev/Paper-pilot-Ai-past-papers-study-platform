'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ExternalLink,
  Play,
  GraduationCap,
  Sparkles,
  Layers,
  CheckCircle2,
  FolderOpen,
  ArrowRight,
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

const DEFAULT_CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];

const SUBJECT_STYLES = {
  Physics: {
    bg: 'from-indigo-600 to-blue-600',
    soft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    desc: 'Mechanics, Waves, Electricity & Modern Physics',
  },
  Biology: {
    bg: 'from-emerald-600 to-teal-600',
    soft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    desc: 'Cells, Genetics, Physiology & Ecology',
  },
  Chemistry: {
    bg: 'from-violet-600 to-purple-600',
    soft: 'bg-violet-50 text-violet-700 border-violet-200',
    desc: 'Atoms, Reactions, Organic & Physical Chemistry',
  },
  Mathematics: {
    bg: 'from-amber-500 to-orange-600',
    soft: 'bg-amber-50 text-amber-700 border-amber-200',
    desc: 'Algebra, Geometry, Trigonometry & Calculus',
  },
  'Computer Science': {
    bg: 'from-sky-600 to-cyan-600',
    soft: 'bg-sky-50 text-sky-700 border-sky-200',
    desc: 'Programming, Logic, Networks & Databases',
  },
  English: {
    bg: 'from-rose-500 to-pink-600',
    soft: 'bg-rose-50 text-rose-700 border-rose-200',
    desc: 'Comprehension, Grammar, Essays & Literature',
  },
  Urdu: {
    bg: 'from-teal-600 to-emerald-700',
    soft: 'bg-teal-50 text-teal-700 border-teal-200',
    desc: 'Poetry, Prose, Tashreeh & Grammar',
  },
  'Pakistan Studies': {
    bg: 'from-green-600 to-emerald-700',
    soft: 'bg-green-50 text-green-700 border-green-200',
    desc: 'History, Ideology, Geography & Civics',
  },
  Islamiat: {
    bg: 'from-slate-700 to-slate-900',
    soft: 'bg-slate-100 text-slate-700 border-slate-300',
    desc: 'Quran, Hadith, Seerah & Islamic Studies',
  },
};

function getSubjectStyle(subjectName) {
  return (
    SUBJECT_STYLES[subjectName] || {
      bg: 'from-indigo-600 to-violet-600',
      soft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      desc: 'Complete syllabus video lectures & board exam preparation',
    }
  );
}

export default function RecordedLecturesPage() {
  const [classes, setClasses] = useState(DEFAULT_CLASSES);
  const [subjects, setSubjects] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedClass, setSelectedClass] = useState('Class 9');
  const [selectedSubject, setSelectedSubject] = useState('');

  const loadPlaylists = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/playlists');
      const clsList = res?.classes?.length ? res.classes : DEFAULT_CLASSES;
      const subList = res?.subjects || [];
      const plList = res?.playlists || [];

      setClasses(clsList);
      setSubjects(subList);
      setPlaylists(plList);

      const defaultClass = res?.activeClassName || 'Class 9';
      setSelectedClass(defaultClass);

      const firstPlaylistInClass = plList.find(
        (p) => p.className?.toLowerCase() === defaultClass.toLowerCase(),
      );
      if (firstPlaylistInClass) {
        setSelectedSubject(firstPlaylistInClass.subjectName);
      } else if (subList.length > 0) {
        setSelectedSubject(subList[0]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load recorded lecture playlists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlaylists();
  }, [loadPlaylists]);

  const classPlaylists = useMemo(() => {
    return playlists.filter(
      (p) => p.className?.toLowerCase() === selectedClass.toLowerCase(),
    );
  }, [playlists, selectedClass]);

  const subjectPlaylistCounts = useMemo(() => {
    const counts = {};
    classPlaylists.forEach((p) => {
      counts[p.subjectName] = (counts[p.subjectName] || 0) + 1;
    });
    return counts;
  }, [classPlaylists]);

  const selectedSubjectPlaylists = useMemo(() => {
    if (!selectedSubject) return [];
    return classPlaylists.filter(
      (p) => p.subjectName?.toLowerCase() === selectedSubject.toLowerCase(),
    );
  }, [classPlaylists, selectedSubject]);

  const handleClassChange = (cls) => {
    setSelectedClass(cls);
    const firstInNewClass = playlists.find(
      (p) => p.className?.toLowerCase() === cls.toLowerCase(),
    );
    if (firstInNewClass) {
      setSelectedSubject(firstInNewClass.subjectName);
    } else if (subjects.length > 0) {
      setSelectedSubject(subjects[0]);
    } else {
      setSelectedSubject('');
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading Recorded Lecture YouTube Playlists...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm">
              <YoutubeIcon className="w-5 h-5" />
            </span>
            Recorded Lectures (YouTube Playlists)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Select your class and subject to access complete chapter-wise YouTube lecture playlists for each textbook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {classes.map((cls) => {
            const active = selectedClass === cls;
            const count = playlists.filter(
              (p) => p.className?.toLowerCase() === cls.toLowerCase(),
            ).length;
            return (
              <button
                key={cls}
                onClick={() => handleClassChange(cls)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-indigo-300'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                {cls}
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            Select Subject for {selectedClass}
          </h2>
          <Link
            href="/books"
            className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
          >
            Open Books &amp; AI Notes <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {subjects.map((subjectName) => {
            const count = subjectPlaylistCounts[subjectName] || 0;
            const isSelected = selectedSubject === subjectName;
            const style = getSubjectStyle(subjectName);
            return (
              <button
                key={subjectName}
                onClick={() => setSelectedSubject(subjectName)}
                className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-200'
                    : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 text-indigo-600'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                  </div>
                  {count > 0 ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? 'bg-emerald-400/25 text-emerald-100'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {count} Ready
                    </span>
                  ) : (
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? 'text-indigo-200' : 'text-slate-400'
                      }`}
                    >
                      Coming soon
                    </span>
                  )}
                </div>

                <div>
                  <p className="font-bold text-sm leading-tight truncate">
                    {subjectName}
                  </p>
                  <p
                    className={`text-[11px] mt-1 line-clamp-1 ${
                      isSelected ? 'text-indigo-100' : 'text-slate-500'
                    }`}
                  >
                    {style.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedSubject && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedClass} • {selectedSubject} Playlists
              </h2>
              <p className="text-xs text-slate-500">
                Click &ldquo;Watch Playlist&rdquo; to open the full YouTube lecture series in a new tab.
              </p>
            </div>
            <Badge variant="primary">
              {selectedSubjectPlaylists.length} Playlist
              {selectedSubjectPlaylists.length === 1 ? '' : 's'} Available
            </Badge>
          </div>

          {selectedSubjectPlaylists.length === 0 ? (
            <Card className="p-12 text-center space-y-3 border-dashed">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <FolderOpen className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                No playlist available for this subject yet. Please check back later.
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Our instructors are organizing verified YouTube lecture playlists for{' '}
                <span className="font-semibold text-slate-700">
                  {selectedClass} {selectedSubject}
                </span>
                . Meanwhile, explore our AI Study Assistant or Books section!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Link
                  href="/books"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Browse Books
                </Link>
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask AI Tutor
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {selectedSubjectPlaylists.map((item) => {
                const style = getSubjectStyle(item.subjectName);
                return (
                  <Card
                    key={item.id}
                    className="overflow-hidden border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div
                      className={`relative bg-gradient-to-br ${style.bg} p-6 text-white`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-bold">
                          <YoutubeIcon className="w-3.5 h-3.5" />
                          Complete YouTube Playlist
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-black/25 text-[11px] font-semibold">
                          {item.className}
                        </span>
                      </div>

                      <div className="mt-6 flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-red-600 shadow-lg flex items-center justify-center shrink-0 ring-4 ring-white/20">
                          <Play className="w-7 h-7 text-white fill-white ml-0.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white/80">
                            {item.subjectName} • Official Course Series
                          </p>
                          <h3 className="text-lg font-bold leading-snug mt-0.5">
                            {item.playlistTitle}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 space-y-4 bg-white">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-slate-700">
                          <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="font-semibold">Book:</span>
                          <span className="truncate">{item.bookName}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="primary">{item.className}</Badge>
                          <Badge variant="success">{item.subjectName}</Badge>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                        <a
                          href={item.playlistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                        >
                          <YoutubeIcon className="w-4 h-4" />
                          Watch Playlist
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        {item.bookPdfUrl && (
                          <a
                            href={item.bookPdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors"
                          >
                            <BookOpen className="w-4 h-4" />
                            Book PDF
                          </a>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}