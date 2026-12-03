'use client';

import { useState } from 'react';
import {
  Video,
  Search,
  Play,
  Pause,
  Clock,
  BookOpen,
  Check,
  ArrowLeft,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  LECTURES_DATA,
  CLASSES_LIST,
  SUBJECTS_BY_CLASS,
} from '../../data/mockdata';
import { Card, Badge, ProgressBar } from '../../components/ui/uikit';

export default function LecturesPage() {
  const [lectures, setLectures] = useState(LECTURES_DATA);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [chapterFilter, setChapterFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('');

  const [selectedLectureId, setSelectedLectureId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  const availableSubjects =
    classFilter === 'All'
      ? ['Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'Urdu']
      : SUBJECTS_BY_CLASS[classFilter] || [];

  const availableChapters = Array.from(new Set(lectures.map((l) => l.chapter)));

  const filteredLectures = lectures.filter((lec) => {
    const matchSearch =
      lec.title.toLowerCase().includes(search.toLowerCase()) ||
      lec.instructor.toLowerCase().includes(search.toLowerCase()) ||
      lec.topic.toLowerCase().includes(search.toLowerCase());
    const matchClass = classFilter === 'All' || lec.classId === classFilter;
    const matchSubject =
      subjectFilter === 'All' || lec.subject === subjectFilter;
    const matchChapter =
      chapterFilter === 'All' || lec.chapter === chapterFilter;
    const matchTopic =
      !topicFilter.trim() ||
      lec.topic.toLowerCase().includes(topicFilter.toLowerCase());

    return (
      matchSearch &&
      matchClass &&
      matchSubject &&
      matchChapter &&
      matchTopic
    );
  });

  const activeLecture = lectures.find((l) => l.id === selectedLectureId);

  const toggleCompleted = (id) => {
    setLectures((prev) =>
      prev.map((lec) =>
        lec.id === id
          ? {
              ...lec,
              completed: !lec.completed,
              progress: !lec.completed ? 100 : 50,
            }
          : lec
      )
    );
  };

  // DETAIL PLAYER VIEW
  if (activeLecture) {
    const relatedLectures = lectures
      .filter((l) => l.id !== activeLecture.id)
      .slice(0, 3);

    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setSelectedLectureId(null);
            setIsPlaying(false);
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Lectures
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Video Player Placeholder */}
            <div className="bg-slate-950 rounded-2xl overflow-hidden aspect-video relative flex flex-col items-center justify-center text-white p-6">
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="text-xs font-semibold bg-indigo-600 px-3 py-1 rounded-full">
                  Class {activeLecture.classId} • {activeLecture.subject}
                </span>
              </div>
              <span className="absolute top-4 right-4 text-xs bg-white/15 px-3 py-1 rounded-full flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {activeLecture.pastPaperTag}
              </span>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                aria-label="Play or Pause"
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 text-white" />
                ) : (
                  <Play className="w-7 h-7 text-white ml-1" />
                )}
              </button>

              <p className="mt-4 font-bold text-center text-base sm:text-lg max-w-lg">
                {activeLecture.title}
              </p>
              <p className="text-xs text-slate-300 mt-1">
                {isPlaying
                  ? `Playing: ${activeLecture.chapters[activeChapterIdx]?.label}`
                  : 'Frontend Video Player Placeholder (Ready for video URL)'}
              </p>

              <div className="absolute bottom-0 inset-x-0 bg-slate-900/90 px-4 py-3 flex items-center gap-3">
                <span className="text-xs font-mono text-slate-300">
                  {activeLecture.chapters[activeChapterIdx]?.time || '00:00'}
                </span>
                <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 transition-all"
                    style={{
                      width: `${
                        ((activeChapterIdx + 1) / activeLecture.chapters.length) *
                        100
                      }%`,
                    }}
                  />
                </div>
                <span className="text-xs font-mono text-slate-300">
                  {activeLecture.duration}
                </span>
              </div>
            </div>

            {/* Lecture Info + Mark Complete */}
            <Card className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <Badge variant="primary">{activeLecture.chapter}</Badge>
                    <Badge variant="neutral">Topic: {activeLecture.topic}</Badge>
                  </div>
                  <h1 className="text-xl font-bold text-slate-900">
                    {activeLecture.title}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Teacher: <span className="font-semibold text-slate-800">{activeLecture.instructor}</span> • Duration: {activeLecture.duration}
                  </p>
                </div>

                <button
                  onClick={() => toggleCompleted(activeLecture.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    activeLecture.completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 hover:bg-indigo-600 text-white'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  {activeLecture.completed ? 'Completed' : 'Mark as Completed'}
                </button>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {activeLecture.description}
              </p>

              {/* Timestamps */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2.5 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  Chapter Timestamps
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeLecture.chapters.map((ch, idx) => (
                    <button
                      key={ch.time}
                      onClick={() => {
                        setActiveChapterIdx(idx);
                        setIsPlaying(true);
                      }}
                      className={`text-left p-3 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                        activeChapterIdx === idx
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-900 font-semibold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="truncate pr-2">{ch.label}</span>
                      <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                        {ch.time}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes Section */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  Lecture Notes &amp; Exam Formula Sheet
                </h3>
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {activeLecture.notes}
                </p>
              </div>
            </Card>
          </div>

          {/* Related Lectures */}
          <Card className="p-5 h-fit space-y-4">
            <h3 className="font-bold text-slate-900">Related Lectures</h3>
            <div className="space-y-3">
              {relatedLectures.map((rel) => (
                <button
                  key={rel.id}
                  onClick={() => {
                    setSelectedLectureId(rel.id);
                    setActiveChapterIdx(0);
                    setIsPlaying(false);
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-all"
                >
                  <span className="text-[11px] font-semibold text-indigo-600">
                    Class {rel.classId} • {rel.subject}
                  </span>
                  <h4 className="font-semibold text-sm text-slate-900 mt-1 line-clamp-2">
                    {rel.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {rel.instructor} • {rel.duration}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // LISTING PAGE VIEW
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Video className="w-6 h-6 text-indigo-600" />
          Recorded Lectures (Class 9th–12th)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Search and filter board-aligned video lectures by class, subject, chapter, and topic.
        </p>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lectures..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setSubjectFilter('All');
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
        >
          <option value="All">All Classes (9th–12th)</option>
          {CLASSES_LIST.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
        >
          <option value="All">All Subjects</option>
          {availableSubjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={chapterFilter}
          onChange={(e) => setChapterFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
        >
          <option value="All">All Chapters</option>
          {availableChapters.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          placeholder="Filter by topic..."
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </Card>

      {/* Lectures Grid */}
      {filteredLectures.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          No lectures match these filters. Try resetting your filter selection.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLectures.map((lec) => (
            <Card
              key={lec.id}
              className="overflow-hidden flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div>
                {/* Thumbnail Placeholder */}
                <button
                  onClick={() => setSelectedLectureId(lec.id)}
                  className="w-full aspect-video bg-slate-900 relative flex items-center justify-center group"
                >
                  <span className="absolute top-3 left-3 text-[11px] font-semibold bg-indigo-600 text-white px-2.5 py-0.5 rounded-full">
                    Class {lec.classId} • {lec.subject}
                  </span>
                  <span className="absolute bottom-3 right-3 text-[11px] font-mono bg-black/75 text-white px-2 py-0.5 rounded">
                    {lec.duration}
                  </span>
                  <div className="w-12 h-12 rounded-full bg-white/90 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </button>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-indigo-600 truncate">
                      {lec.chapter}
                    </span>
                    {lec.completed && <Badge variant="success">Completed</Badge>}
                  </div>
                  <h3 className="font-bold text-slate-900 text-base line-clamp-2">
                    {lec.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lec.instructor} • Topic: {lec.topic}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Progress</span>
                    <span>{lec.progress}%</span>
                  </div>
                  <ProgressBar
                    value={lec.progress}
                    colorClass={
                      lec.completed ? 'bg-emerald-600' : 'bg-indigo-600'
                    }
                  />
                </div>
                <button
                  onClick={() => setSelectedLectureId(lec.id)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors"
                >
                  Watch Lecture &amp; Notes
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}