'use client';

import { useState } from 'react';
import {
  Play,
  Pause,
  Clock,
  Search,
  Video,
  BookOpen,
  Check,
  Sparkles,
} from 'lucide-react';

const lecturesData = [
  {
    id: 'lec-1',
    title: 'Deadlocks, Coffman Conditions & Banker Algorithm',
    subject: 'Operating Systems',
    instructor: 'Dr. Usman Tariq',
    duration: '38:20',
    pastPaperTag: 'Asked in 2021, 2023, 2024',
    summary:
      'Complete breakdown of deadlock prevention, avoidance using safe-sequence matrix calculations, and resource allocation graphs.',
    chapters: [
      { time: '00:00', label: 'What is a Deadlock?' },
      { time: '08:45', label: '4 Necessary Conditions' },
      { time: '18:10', label: 'Banker Algorithm Past Paper Numerical' },
      { time: '31:00', label: 'Exam Marking Tips' },
    ],
  },
  {
    id: 'lec-2',
    title: 'Database Normalization: 1NF, 2NF, 3NF & BCNF',
    subject: 'Database Systems',
    instructor: 'Prof. Ayesha Siddiqui',
    duration: '44:15',
    pastPaperTag: 'Asked in 2022, 2023, 2025',
    summary:
      'Step-by-step table decomposition examples taken directly from past final exams, focusing on partial and transitive dependencies.',
    chapters: [
      { time: '00:00', label: 'Functional Dependencies' },
      { time: '12:30', label: '1NF to 2NF Conversion' },
      { time: '24:50', label: '3NF vs BCNF Edge Cases' },
      { time: '36:20', label: 'Past Paper Schema Walkthrough' },
    ],
  },
  {
    id: 'lec-3',
    title: 'Binary Search Trees, AVL Rotations & B+ Trees',
    subject: 'Data Structures',
    instructor: 'Dr. Hamza Malik',
    duration: '51:10',
    pastPaperTag: 'Asked in 2020, 2022, 2024',
    summary:
      'Visual dry-runs of LL, RR, LR, and RL rotations along with B+ Tree insertion questions common in long-answer sections.',
    chapters: [
      { time: '00:00', label: 'BST Time Complexity' },
      { time: '14:00', label: 'AVL Balance Factor & Rotations' },
      { time: '33:40', label: 'B+ Tree Indexing for Exams' },
    ],
  },
  {
    id: 'lec-4',
    title: 'CPU Scheduling: SJF, SRTF & Round Robin',
    subject: 'Operating Systems',
    instructor: 'Dr. Usman Tariq',
    duration: '34:50',
    pastPaperTag: 'Asked in 2022, 2024, 2025',
    summary:
      'How to draw Gantt charts accurately and calculate Average Waiting Time & Turnaround Time without calculation errors.',
    chapters: [
      { time: '00:00', label: 'Preemptive vs Non-Preemptive' },
      { time: '11:20', label: 'Round Robin Quantum Selection' },
      { time: '25:00', label: '2024 Past Paper Numerical' },
    ],
  },
];

const subjects = ['All', 'Operating Systems', 'Database Systems', 'Data Structures'];

export default function LecturesPage() {
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLecture, setActiveLecture] = useState(lecturesData[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  const filteredLectures = lecturesData.filter((lec) => {
    const matchesSubject =
      selectedSubject === 'All' || lec.subject === selectedSubject;
    const matchesSearch =
      lec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lec.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Video className="w-5 h-5" />
            </span>
            Recorded Lectures
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Watch exam-focused lectures linked directly to past paper questions.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search topic or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((subj) => (
          <button
            key={subj}
            onClick={() => setSelectedSubject(subj)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
              selectedSubject === subj
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {subj}
          </button>
        ))}
      </div>

      {/* Player + Playlist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Modern Video Stage */}
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 rounded-3xl overflow-hidden aspect-video relative flex flex-col items-center justify-center text-white p-6 shadow-xl">
            <span className="absolute top-4 left-4 text-xs font-semibold bg-indigo-600 px-3 py-1 rounded-full shadow">
              {activeLecture.subject}
            </span>
            <span className="absolute top-4 right-4 text-xs font-medium bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              {activeLecture.pastPaperTag}
            </span>

            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`w-18 h-18 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-2xl shadow-indigo-500/40 transition-all duration-300 hover:scale-110 ${
                isPlaying ? 'ring-8 ring-indigo-500/25' : ''
              }`}
              aria-label="Play or Pause Video"
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 text-white" />
              ) : (
                <Play className="w-8 h-8 text-white ml-1" />
              )}
            </button>

            <p className="mt-5 font-bold text-center text-base sm:text-xl max-w-lg">
              {activeLecture.title}
            </p>
            <p className="text-xs text-indigo-200 mt-1.5">
              {isPlaying
                ? `Now Playing: ${activeLecture.chapters[activeChapter]?.label}`
                : 'Click Play to preview lecture stage (Ready for Cloudinary/YouTube URL)'}
            </p>

            {/* Bottom Controls Bar */}
            <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 backdrop-blur-md px-5 py-3.5 flex items-center gap-3">
              <span className="text-xs font-mono text-slate-300">
                {activeLecture.chapters[activeChapter]?.time || '00:00'}
              </span>
              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-400 transition-all duration-500 ease-out rounded-full"
                  style={{
                    width: `${
                      ((activeChapter + 1) / activeLecture.chapters.length) * 100
                    }%`,
                  }}
                />
              </div>
              <span className="text-xs font-mono text-slate-300">
                {activeLecture.duration}
              </span>
            </div>
          </div>

          {/* Details & Chapters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <span className="font-semibold text-indigo-600">
                  {activeLecture.instructor}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {activeLecture.duration}
                </span>
                <span>•</span>
                <span className="text-emerald-600 font-semibold">
                  {activeLecture.pastPaperTag}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {activeLecture.title}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {activeLecture.summary}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                Jump to Past-Paper Chapter
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeLecture.chapters.map((ch, idx) => (
                  <button
                    key={ch.time}
                    onClick={() => {
                      setActiveChapter(idx);
                      setIsPlaying(true);
                    }}
                    className={`text-left p-3.5 rounded-xl border text-sm flex items-center justify-between transition-all duration-200 ${
                      activeChapter === idx
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="font-medium truncate pr-2">{ch.label}</span>
                    <span className="text-xs font-mono bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {ch.time}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Playlist Sidebar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit shadow-xs">
          <h3 className="font-bold text-slate-900 mb-4">
            Course Playlist ({filteredLectures.length})
          </h3>
          <div className="space-y-3">
            {filteredLectures.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No lectures match your search.
              </p>
            ) : (
              filteredLectures.map((lec) => {
                const isSelected = lec.id === activeLecture.id;
                return (
                  <button
                    key={lec.id}
                    onClick={() => {
                      setActiveLecture(lec);
                      setActiveChapter(0);
                      setIsPlaying(false);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-indigo-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold text-indigo-600 uppercase">
                        {lec.subject}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-sm text-slate-900 mt-1 line-clamp-2">
                      {lec.title}
                    </h4>
                    <div className="flex items-center justify-between text-xs text-slate-500 mt-2.5">
                      <span>{lec.instructor}</span>
                      <span className="font-mono">{lec.duration}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}