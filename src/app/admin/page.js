'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Shield,
  Users,
  Activity,
  Video,
  FileText,
  BookOpen,
  Sparkles,
  Search,
  Check,
  X,
  LogOut,
  Menu,
  Trash2,
  ExternalLink,
  Plus,
  Edit3,
  Layers,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { useAuth } from '@/context/authcontext';
import { Card, Badge } from '@/components/ui/uikit';

const adminTabs = [
  { id: 'monitor', name: 'Daily Student Monitor', icon: Activity },
  { id: 'books', name: 'Books & AI Extract', icon: BookOpen },
  { id: 'lectures', name: 'Lectures & Playlists', icon: Video },
  { id: 'past-papers', name: 'Past Papers (3-Year)', icon: FileText },
  { id: 'ai-papers', name: 'AI Paper Generator', icon: Sparkles },
  { id: 'students', name: 'Student Control', icon: Users },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('monitor');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [monitor, setMonitor] = useState(null);
  const [search, setSearch] = useState('');
  const [pastPapers, setPastPapers] = useState([]);
  const [generatedPapers, setGeneratedPapers] = useState([]);
  const [academics, setAcademics] = useState({
    classes: [],
    boards: [],
    subjects: [],
    chapters: [],
    lectures: [],
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  // Tab 2: Book Upload / Unlimited Drive Link + AI Extract
  const [bookForm, setBookForm] = useState({
    className: 'Class 9',
    subjectName: '',
    externalPdfUrl: '',
    youtubePlaylistUrl: '',
    description: '',
  });
  const [bookFile, setBookFile] = useState(null);
  const [extractingBook, setExtractingBook] = useState(false);

  // Tab 3: Playlist / Lecture / Class Manager
  const [newClass, setNewClass] = useState({ name: '', subtitle: '', order: 5 });
  const [bookPlaylistForm, setBookPlaylistForm] = useState({
    subjectId: '',
    playlistUrl: '',
  });
  const [lectureForm, setLectureForm] = useState({
    id: '',
    title: '',
    youtubeUrl: '',
    playlistUrl: '',
    duration: '30:00',
    instructor: 'PaperPilot Faculty',
    classId: '',
    subjectId: '',
    chapterId: '',
    notes: '',
    isPublished: true,
  });

  // Tab 4: Past Papers
  const [paperForm, setPaperForm] = useState({
    title: '',
    classId: '',
    boardId: '',
    subjectId: '',
    examYear: 2026,
    examType: 'Annual',
    totalMarks: 65,
  });
  const [paperFile, setPaperFile] = useState(null);
  const [uploadingPaper, setUploadingPaper] = useState(false);

  // Tab 5: AI Paper Generator
  const [genForm, setGenForm] = useState({
    className: 'Class 9',
    boardName: 'FBISE',
    subjectName: 'Physics',
    category: 'BOARD_PATTERN',
    difficulty: 'MEDIUM',
    chapters: 'Chapters 1 to 4',
    totalMarks: 65,
    timeAllowed: '2 Hours 30 Mins',
    mcqCount: 12,
    shortCount: 8,
    longCount: 3,
    teacherPrompt: 'Include conceptual MCQs, short definitions, and board numericals.',
  });
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [draftPaper, setDraftPaper] = useState(null);
  const [draftValidation, setDraftValidation] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [publishingPaper, setPublishingPaper] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mon, papers, acad, genList] = await Promise.all([
        apiFetch('/admin/monitor'),
        apiFetch('/admin/past-papers'),
        apiFetch('/admin/academics'),
        apiFetch('/admin/papers/generated'),
      ]);
      setMonitor(mon);
      setPastPapers(Array.isArray(papers) ? papers : []);
      setAcademics(acad);
      setGeneratedPapers(Array.isArray(genList) ? genList : []);
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Failed to load admin data' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBookExtract = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    if (!bookForm.subjectName.trim()) {
      setNotice({ type: 'error', text: 'Please enter Book / Subject name.' });
      return;
    }
    setExtractingBook(true);
    try {
      const fd = new FormData();
      if (bookFile) fd.append('file', bookFile);
      fd.append('className', bookForm.className);
      fd.append('subjectName', bookForm.subjectName);
      fd.append('externalPdfUrl', bookForm.externalPdfUrl);
      fd.append('youtubePlaylistUrl', bookForm.youtubePlaylistUrl);
      fd.append('description', bookForm.description);

      const res = await apiFetch('/admin/books/upload-extract', {
        method: 'POST',
        body: fd,
      });
      setNotice({ type: 'success', text: res.message });
      setBookFile(null);
      setBookForm({
        className: bookForm.className,
        subjectName: '',
        externalPdfUrl: '',
        youtubePlaylistUrl: '',
        description: '',
      });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setExtractingBook(false);
    }
  };

  const handleApplyBookPlaylist = async (e) => {
    e.preventDefault();
    if (!bookPlaylistForm.subjectId || !bookPlaylistForm.playlistUrl) return;
    try {
      const res = await apiFetch(`/admin/books/${bookPlaylistForm.subjectId}/playlist`, {
        method: 'PUT',
        body: JSON.stringify({ playlistUrl: bookPlaylistForm.playlistUrl }),
      });
      setNotice({ type: 'success', text: res.message });
      setBookPlaylistForm({ subjectId: '', playlistUrl: '' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleAddClass = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/classes', {
        method: 'POST',
        body: JSON.stringify(newClass),
      });
      setNewClass({ name: '', subtitle: '', order: 5 });
      setNotice({ type: 'success', text: 'Class added successfully.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteClass = async (id) => {
    try {
      await apiFetch(`/admin/classes/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleSaveLecture = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(lectureForm).forEach(([k, v]) => fd.append(k, String(v)));
      await apiFetch('/admin/lectures', { method: 'POST', body: fd });
      setNotice({
        type: 'success',
        text: lectureForm.id ? 'Lecture updated!' : 'Lecture saved!',
      });
      setLectureForm({
        id: '',
        title: '',
        youtubeUrl: '',
        playlistUrl: '',
        duration: '30:00',
        instructor: 'PaperPilot Faculty',
        classId: '',
        subjectId: '',
        chapterId: '',
        notes: '',
        isPublished: true,
      });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleDeleteLecture = async (id) => {
    try {
      await apiFetch(`/admin/lectures/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleUploadPaper = async (e) => {
    e.preventDefault();
    if (!paperFile) {
      setNotice({ type: 'error', text: 'Select a PDF or image file first.' });
      return;
    }
    setUploadingPaper(true);
    try {
      const fd = new FormData();
      fd.append('file', paperFile);
      Object.entries(paperForm).forEach(([k, v]) => fd.append(k, String(v)));
      await apiFetch('/admin/past-papers', { method: 'POST', body: fd });
      setNotice({
        type: 'success',
        text: `Past paper (${paperForm.examYear}) uploaded & analyzed automatically by AI!`,
      });
      setPaperFile(null);
      setPaperForm((p) => ({ ...p, title: '' }));
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setUploadingPaper(false);
    }
  };

  const handleDeletePaper = async (id) => {
    try {
      await apiFetch(`/admin/past-papers/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleGenerateAiPaper = async (e) => {
    e.preventDefault();
    setGeneratingPaper(true);
    setNotice({ type: '', text: '' });
    try {
      const res = await apiFetch('/admin/papers/generate', {
        method: 'POST',
        body: JSON.stringify(genForm),
      });
      setDraftPaper(res.paperContent);
      setDraftValidation(res.syllabusValidation || null);
      setDraftTitle(
        res.paperContent?.title ||
          `${genForm.className} ${genForm.subjectName} (${genForm.boardName}) AI Paper`
      );
      setNotice({
        type: 'success',
        text: 'Syllabus-grounded AI Paper generated! Review below and click Publish to Student Portal.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setGeneratingPaper(false);
    }
  };

  const handlePublishDraftPaper = async () => {
    if (!draftPaper) return;
    setPublishingPaper(true);
    try {
      await apiFetch('/admin/papers/publish', {
        method: 'POST',
        body: JSON.stringify({
          ...genForm,
          title: draftTitle,
          paperContent: draftPaper,
          syllabusValidation: draftValidation,
          isPublished: true,
        }),
      });
      setNotice({
        type: 'success',
        text: 'Paper published! Now visible on Student Dashboard.',
      });
      setDraftPaper(null);
      setDraftValidation(null);
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setPublishingPaper(false);
    }
  };

  const toggleStudentActive = async (id) => {
    try {
      await apiFetch(`/admin/students/${id}/toggle-status`, { method: 'PATCH' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const filteredStudents = (monitor?.studentRows || []).filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  const subjectsForLectureClass = (academics.subjects || []).filter(
    (s) =>
      !lectureForm.classId ||
      s.classId?._id === lectureForm.classId ||
      s.classId === lectureForm.classId
  );
  const chaptersForLectureSubject = (academics.chapters || []).filter(
    (c) => !lectureForm.subjectId || c.subjectId === lectureForm.subjectId
  );
  const subjectsForPaperClass = (academics.subjects || []).filter(
    (s) =>
      !paperForm.classId ||
      s.classId?._id === paperForm.classId ||
      s.classId === paperForm.classId
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {mobileMenu && (
        <div
          onClick={() => setMobileMenu(false)}
          className="lg:hidden fixed inset-0 z-30 bg-slate-900/50"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 text-slate-300 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white">
            <Shield className="w-6 h-6 text-indigo-400" />
            <div>
              <span className="font-bold text-base block leading-tight">
                PaperPilot
              </span>
              <span className="text-[11px] text-indigo-400">Admin Console</span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenu(false)}
            className="lg:hidden text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3.5 space-y-1.5 overflow-y-auto">
          {adminTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTab(t.id);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.name}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/dashboard"
            className="block text-center py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
          >
            Open Student View
          </Link>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-950/50"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      <div className="lg:pl-64 min-h-screen flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-slate-900 text-base sm:text-lg">
              {adminTabs.find((x) => x.id === activeTab)?.name}
            </h1>
          </div>
          <Badge variant="primary">Admin: {user?.fullName}</Badge>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {notice.text && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold ${
                notice.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading Admin Data...
            </div>
          ) : (
            <>
              {/* TAB 1: DAILY STUDENT MONITOR */}
              {activeTab === 'monitor' && monitor && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
                    {[
                      { label: 'Total Students', val: monitor.todayStats.totalStudents },
                      { label: 'Registered Today', val: monitor.todayStats.todayRegistered },
                      { label: 'Studied Today', val: monitor.todayStats.activeStudentsToday },
                      { label: 'Lectures Today', val: monitor.todayStats.todayLecturesWatched },
                      { label: 'Quizzes Today', val: monitor.todayStats.todayQuizzesAttempted },
                      { label: 'Papers Today', val: monitor.todayStats.todayPapersAnalyzed },
                      { label: 'AI Chats Today', val: monitor.todayStats.todayAiChats },
                    ].map((s) => (
                      <Card key={s.label} className="p-4">
                        <p className="text-[11px] font-medium text-slate-500">
                          {s.label}
                        </p>
                        <p className="text-2xl font-bold text-slate-900 mt-1">
                          {s.val}
                        </p>
                      </Card>
                    ))}
                  </div>

                  <Card className="p-6 space-y-4">
                    <h2 className="font-bold text-base text-slate-900">
                      Student Preparation &amp; Activity Overview
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pr-4">Student</th>
                            <th className="py-2.5 pr-4">Class &amp; Board</th>
                            <th className="py-2.5 pr-4">Lectures</th>
                            <th className="py-2.5 pr-4">Quizzes</th>
                            <th className="py-2.5 pr-4">Avg Score</th>
                            <th className="py-2.5 pr-4">Papers</th>
                            <th className="py-2.5">Today</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {monitor.studentRows.map((st) => (
                            <tr key={st.id}>
                              <td className="py-3 pr-4">
                                <p className="font-bold text-slate-900">{st.fullName}</p>
                                <p className="text-slate-500">{st.email}</p>
                              </td>
                              <td className="py-3 pr-4">
                                {st.className} • {st.boardName}
                              </td>
                              <td className="py-3 pr-4 font-semibold">{st.lecturesWatched}</td>
                              <td className="py-3 pr-4 font-semibold">{st.quizzesTaken}</td>
                              <td className="py-3 pr-4">
                                <Badge
                                  variant={
                                    st.avgQuizScore >= 70
                                      ? 'success'
                                      : st.avgQuizScore > 0
                                      ? 'warning'
                                      : 'neutral'
                                  }
                                >
                                  {st.avgQuizScore}%
                                </Badge>
                              </td>
                              <td className="py-3 pr-4 font-semibold">{st.papersAnalyzed}</td>
                              <td className="py-3">
                                <Badge variant={st.studiedToday ? 'success' : 'neutral'}>
                                  {st.studiedToday ? 'Active Today' : 'Idle'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 2: BOOKS & AI CHAPTER EXTRACTION (Unlimited Link or PDF) */}
              {activeTab === 'books' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="p-6 space-y-4">
                    <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-indigo-600" />
                      Add Book &amp; Auto-Extract Chapters + Important Topics (AI)
                    </h2>
                    <p className="text-xs text-slate-600">
                      For textbooks larger than 10 MB, paste your Google Drive / Direct PDF link (no size limit!), or upload a PDF under 10 MB. AI automatically extracts all chapters &amp; important topics for students.
                    </p>
                    <form onSubmit={handleBookExtract} className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          value={bookForm.className}
                          onChange={(e) =>
                            setBookForm({ ...bookForm, className: e.target.value })
                          }
                          className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                        >
                          <option>Class 9</option>
                          <option>Class 10</option>
                          <option>Class 11</option>
                          <option>Class 12</option>
                        </select>
                        <input
                          type="text"
                          value={bookForm.subjectName}
                          onChange={(e) =>
                            setBookForm({ ...bookForm, subjectName: e.target.value })
                          }
                          placeholder="Book Name (e.g. Physics)"
                          className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Google Drive / External Book PDF Link (Unlimited Size)
                        </label>
                        <input
                          type="url"
                          value={bookForm.externalPdfUrl}
                          onChange={(e) =>
                            setBookForm({
                              ...bookForm,
                              externalPdfUrl: e.target.value,
                            })
                          }
                          placeholder="https://drive.google.com/file/d/..."
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          OR Upload Book PDF / Index Pages (Max 10 MB)
                        </label>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => setBookFile(e.target.files?.[0] || null)}
                          className="text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Default YouTube Playlist Link for Book (Optional)
                        </label>
                        <input
                          type="url"
                          value={bookForm.youtubePlaylistUrl}
                          onChange={(e) =>
                            setBookForm({
                              ...bookForm,
                              youtubePlaylistUrl: e.target.value,
                            })
                          }
                          placeholder="https://www.youtube.com/playlist?list=..."
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={extractingBook}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold"
                      >
                        {extractingBook
                          ? 'AI Extracting Chapters & Important Topics...'
                          : 'Save Book & Extract Chapters (AI)'}
                      </button>
                    </form>
                  </Card>

                  <Card className="p-6 space-y-3">
                    <h2 className="font-bold text-base text-slate-900">
                      Uploaded Books ({academics.subjects.length})
                    </h2>
                    <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
                      {academics.subjects.map((sub) => (
                        <div
                          key={sub._id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {sub.classId?.name} • {sub.name}
                            </p>
                            <p className="text-slate-500">
                              {
                                academics.chapters.filter(
                                  (c) => c.subjectId === sub._id
                                ).length
                              }{' '}
                              Chapters Ready
                            </p>
                          </div>
                          {sub.bookPdfUrl ? (
                            <a
                              href={sub.bookPdfUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-600 font-semibold inline-flex items-center gap-1"
                            >
                              Book PDF <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <Badge variant="neutral">Curriculum Ready</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 3: LECTURES, PLAYLISTS & CLASSES */}
              {activeTab === 'lectures' && (
                <div className="space-y-6">
                  {/* Bulk Apply Playlist to Whole Book */}
                  <Card className="p-6 space-y-3 border-indigo-200">
                    <h2 className="font-bold text-sm text-slate-900">
                      Quick Action: Apply One YouTube Playlist to an Entire Book
                    </h2>
                    <form
                      onSubmit={handleApplyBookPlaylist}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                    >
                      <select
                        value={bookPlaylistForm.subjectId}
                        onChange={(e) =>
                          setBookPlaylistForm({
                            ...bookPlaylistForm,
                            subjectId: e.target.value,
                          })
                        }
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        required
                      >
                        <option value="">Select Class &amp; Book</option>
                        {academics.subjects.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.classId?.name} • {s.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="url"
                        value={bookPlaylistForm.playlistUrl}
                        onChange={(e) =>
                          setBookPlaylistForm({
                            ...bookPlaylistForm,
                            playlistUrl: e.target.value,
                          })
                        }
                        placeholder="YouTube Playlist URL (playlist?list=...)"
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        required
                      />
                      <button
                        type="submit"
                        className="bg-indigo-600 text-white rounded-xl text-xs font-semibold py-2"
                      >
                        Apply Playlist to All Chapters
                      </button>
                    </form>
                  </Card>

                  {/* Per-Chapter Video / Playlist Editor */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6 space-y-3">
                      <h2 className="font-bold text-base text-slate-900">
                        {lectureForm.id
                          ? 'Edit Chapter YouTube Link'
                          : 'Attach YouTube Link per Chapter'}
                      </h2>
                      <form onSubmit={handleSaveLecture} className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          <select
                            value={lectureForm.classId}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                classId: e.target.value,
                                subjectId: '',
                                chapterId: '',
                              })
                            }
                            className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          >
                            <option value="">Class</option>
                            {academics.classes.map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={lectureForm.subjectId}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                subjectId: e.target.value,
                                chapterId: '',
                              })
                            }
                            className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          >
                            <option value="">Book</option>
                            {subjectsForLectureClass.map((s) => (
                              <option key={s._id} value={s._id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={lectureForm.chapterId}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                chapterId: e.target.value,
                              })
                            }
                            className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          >
                            <option value="">Chapter</option>
                            {chaptersForLectureSubject.map((ch) => (
                              <option key={ch._id} value={ch._id}>
                                Ch {ch.number}: {ch.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          value={lectureForm.title}
                          onChange={(e) =>
                            setLectureForm({ ...lectureForm, title: e.target.value })
                          }
                          placeholder="Lecture Title"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="url"
                            value={lectureForm.youtubeUrl}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                youtubeUrl: e.target.value,
                              })
                            }
                            placeholder="YouTube Video URL"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="url"
                            value={lectureForm.playlistUrl}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                playlistUrl: e.target.value,
                              })
                            }
                            placeholder="YouTube Playlist URL"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>
                        <label className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={lectureForm.isPublished}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                isPublished: e.target.checked,
                              })
                            }
                          />
                          Published (Visible to Students)
                        </label>
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold"
                        >
                          {lectureForm.id ? 'Update Chapter Lecture' : 'Save Lecture'}
                        </button>
                      </form>
                    </Card>

                    <Card className="p-6 space-y-3">
                      <h2 className="font-bold text-base text-slate-900">
                        Chapter Lectures ({academics.lectures.length})
                      </h2>
                      <div className="space-y-2 max-h-[360px] overflow-y-auto">
                        {academics.lectures.map((lec) => (
                          <div
                            key={lec._id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {lec.title}
                              </p>
                              <p className="text-slate-500">
                                {lec.youtubeUrl || lec.playlistUrl
                                  ? 'YouTube Linked'
                                  : 'No Video Link Yet'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() =>
                                  setLectureForm({
                                    id: lec._id,
                                    title: lec.title,
                                    youtubeUrl: lec.youtubeUrl || '',
                                    playlistUrl: lec.playlistUrl || '',
                                    duration: lec.duration || '30:00',
                                    instructor: lec.instructor || '',
                                    classId: lec.classId?._id || '',
                                    subjectId: lec.subjectId?._id || '',
                                    chapterId: lec.chapterId?._id || '',
                                    notes: lec.notes || '',
                                    isPublished: lec.isPublished,
                                  })
                                }
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteLecture(lec._id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  {/* Classes List */}
                  <Card className="p-5 space-y-3">
                    <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Active Classes
                    </h2>
                    <form onSubmit={handleAddClass} className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={newClass.name}
                        onChange={(e) =>
                          setNewClass({ ...newClass, name: e.target.value })
                        }
                        placeholder="Class Name"
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Class
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {academics.classes.map((c) => (
                        <span
                          key={c._id}
                          className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-xl text-xs font-semibold"
                        >
                          {c.name}
                          <button
                            onClick={() => handleDeleteClass(c._id)}
                            className="text-rose-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 4: PAST PAPERS (3-Year Archive + Auto AI Analysis) */}
              {activeTab === 'past-papers' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="p-6 space-y-4">
                    <h2 className="font-bold text-base text-slate-900">
                      Upload Official Past Paper (AI Auto-Analyzes on Upload)
                    </h2>
                    <p className="text-xs text-slate-600">
                      Upload previous 3 years (2024, 2025, 2026) or 2027 papers. Gemini AI automatically extracts repeated questions &amp; topics—previous years never get deleted.
                    </p>
                    <form onSubmit={handleUploadPaper} className="space-y-3">
                      <input
                        type="text"
                        value={paperForm.title}
                        onChange={(e) =>
                          setPaperForm({ ...paperForm, title: e.target.value })
                        }
                        placeholder="Paper Title (e.g. Physics Class 9 Annual 2026)"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        required
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          value={paperForm.classId}
                          onChange={(e) =>
                            setPaperForm({
                              ...paperForm,
                              classId: e.target.value,
                              subjectId: '',
                            })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        >
                          <option value="">Select Class</option>
                          {academics.classes.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={paperForm.boardId}
                          onChange={(e) =>
                            setPaperForm({ ...paperForm, boardId: e.target.value })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        >
                          <option value="">Select Board</option>
                          {academics.boards.map((b) => (
                            <option key={b._id} value={b._id}>
                              {b.shortName}
                            </option>
                          ))}
                        </select>
                        <select
                          value={paperForm.subjectId}
                          onChange={(e) =>
                            setPaperForm({
                              ...paperForm,
                              subjectId: e.target.value,
                            })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        >
                          <option value="">Select Book</option>
                          {subjectsForPaperClass.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={paperForm.examYear}
                          onChange={(e) =>
                            setPaperForm({
                              ...paperForm,
                              examYear: Number(e.target.value),
                            })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />
                        <select
                          value={paperForm.examType}
                          onChange={(e) =>
                            setPaperForm({ ...paperForm, examType: e.target.value })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="Annual">Annual</option>
                          <option value="Supplementary">Supplementary</option>
                        </select>
                        <input
                          type="number"
                          value={paperForm.totalMarks}
                          onChange={(e) =>
                            setPaperForm({
                              ...paperForm,
                              totalMarks: Number(e.target.value),
                            })
                          }
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={(e) =>
                          setPaperFile(e.target.files?.[0] || null)
                        }
                        className="text-xs"
                      />
                      <button
                        type="submit"
                        disabled={uploadingPaper}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                      >
                        {uploadingPaper
                          ? 'Uploading & Running AI Analysis...'
                          : 'Upload & Auto-Analyze Paper'}
                      </button>
                    </form>
                  </Card>

                  <Card className="p-6 space-y-3">
                    <h2 className="font-bold text-base text-slate-900">
                      Historical Papers ({pastPapers.length})
                    </h2>
                    <div className="space-y-2.5 max-h-[450px] overflow-y-auto">
                      {pastPapers.map((p) => (
                        <div
                          key={p._id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{p.title}</p>
                            <p className="text-slate-500">
                              {p.classId?.name} • {p.boardId?.shortName} •{' '}
                              {p.subjectId?.name}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="primary">{p.examYear}</Badge>
                            {p.aiAnalysis && <Badge variant="success">AI Ready</Badge>}
                            <a
                              href={p.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-600"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              onClick={() => handleDeletePaper(p._id)}
                              className="text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 5: NEW FEATURE — AI PAPER GENERATION & PUBLISH */}
              {activeTab === 'ai-papers' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6 space-y-4">
                      <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-indigo-600" />
                        AI Paper Generator (Teacher Pattern)
                      </h2>
                      <form onSubmit={handleGenerateAiPaper} className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={genForm.className}
                            onChange={(e) =>
                              setGenForm({ ...genForm, className: e.target.value })
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          >
                            <option>Class 9</option>
                            <option>Class 10</option>
                            <option>Class 11</option>
                            <option>Class 12</option>
                          </select>
                          <select
                            value={genForm.boardName}
                            onChange={(e) =>
                              setGenForm({ ...genForm, boardName: e.target.value })
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          >
                            <option>FBISE</option>
                            <option>BISE Lahore</option>
                            <option>Karachi Board</option>
                            <option>BISE Rawalpindi</option>
                          </select>
                          <input
                            type="text"
                            value={genForm.subjectName}
                            onChange={(e) =>
                              setGenForm({ ...genForm, subjectName: e.target.value })
                            }
                            placeholder="Subject (e.g. Physics)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="text"
                            value={genForm.chapters}
                            onChange={(e) =>
                              setGenForm({ ...genForm, chapters: e.target.value })
                            }
                            placeholder="Chapters (e.g. Ch 1 to 3 or All Chapters)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <select
                            value={genForm.category}
                            onChange={(e) =>
                              setGenForm({ ...genForm, category: e.target.value })
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          >
                            <option value="BOARD_PATTERN">Category: Board Pattern</option>
                            <option value="SHORT_SYLLABUS">Category: Short Syllabus</option>
                            <option value="CHAPTER_WISE">Category: Chapter-Wise</option>
                            <option value="WEAK_TOPICS_FOCUS">Category: Weak Topics Focus</option>
                            <option value="FULL_BOOK_MOCK">Category: Full Book Mock</option>
                          </select>
                          <select
                            value={genForm.difficulty}
                            onChange={(e) =>
                              setGenForm({ ...genForm, difficulty: e.target.value })
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          >
                            <option value="EASY">Difficulty: Easy</option>
                            <option value="MEDIUM">Difficulty: Medium</option>
                            <option value="HARD">Difficulty: Hard</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              MCQs Count
                            </label>
                            <input
                              type="number"
                              value={genForm.mcqCount}
                              onChange={(e) =>
                                setGenForm({
                                  ...genForm,
                                  mcqCount: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Short Qs Count
                            </label>
                            <input
                              type="number"
                              value={genForm.shortCount}
                              onChange={(e) =>
                                setGenForm({
                                  ...genForm,
                                  shortCount: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Long Qs Count
                            </label>
                            <input
                              type="number"
                              value={genForm.longCount}
                              onChange={(e) =>
                                setGenForm({
                                  ...genForm,
                                  longCount: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            type="number"
                            value={genForm.totalMarks}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                totalMarks: Number(e.target.value),
                              })
                            }
                            placeholder="Total Marks"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="text"
                            value={genForm.timeAllowed}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                timeAllowed: e.target.value,
                              })
                            }
                            placeholder="Time Allowed"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <textarea
                          rows={3}
                          value={genForm.teacherPrompt}
                          onChange={(e) =>
                            setGenForm({
                              ...genForm,
                              teacherPrompt: e.target.value,
                            })
                          }
                          placeholder="Teacher prompt / special instructions..."
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />

                        <button
                          type="submit"
                          disabled={generatingPaper}
                          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          {generatingPaper
                            ? 'Gemini AI Generating Exam Paper...'
                            : 'Generate Exam Paper with AI'}
                        </button>
                      </form>
                    </Card>

                    {/* Review & Publish Generated Paper */}
                    <Card className="p-6 space-y-4">
                      <h2 className="font-bold text-base text-slate-900">
                        Review &amp; Publish Paper
                      </h2>
                      {!draftPaper ? (
                        <p className="text-xs text-slate-500 py-10 text-center">
                          Fill the pattern on the left and click Generate Exam Paper to preview &amp; publish here.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Paper Title (Editable)
                            </label>
                            <input
                              type="text"
                              value={draftTitle}
                              onChange={(e) => setDraftTitle(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                            />
                          </div>

                          <div className="max-h-72 overflow-y-auto space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                            <p className="font-bold text-indigo-700">
                              Section A: MCQs ({draftPaper.sectionA_mcqs?.length || 0})
                            </p>
                            {(draftPaper.sectionA_mcqs || []).map((m, i) => (
                              <div key={i}>
                                <p className="font-semibold">
                                  {i + 1}. {m.question}
                                </p>
                                <p className="text-slate-500">
                                  Options: {(m.options || []).join(' | ')}
                                </p>
                                {(m.chapter || m.topic) && (
                                  <p className="text-[11px] text-indigo-600">
                                    Syllabus Tag: {m.chapter} • {m.topic}
                                  </p>
                                )}
                              </div>
                            ))}

                            <p className="font-bold text-indigo-700 pt-2">
                              Section B: Short Questions ({draftPaper.sectionB_short?.length || 0})
                            </p>
                            {(draftPaper.sectionB_short || []).map((q, i) => (
                              <p key={i}>
                                {i + 1}. {q.question} ({q.marks} Marks){q.topic ? ` [${q.chapter} • ${q.topic}]` : ''}
                              </p>
                            ))}

                            <p className="font-bold text-indigo-700 pt-2">
                              Section C: Long Questions ({draftPaper.sectionC_long?.length || 0})
                            </p>
                            {(draftPaper.sectionC_long || []).map((q, i) => (
                              <p key={i}>
                                {i + 1}. {q.question} ({q.marks} Marks){q.topic ? ` [${q.chapter} • ${q.topic}]` : ''}
                              </p>
                            ))}
                          </div>

                          <button
                            onClick={handlePublishDraftPaper}
                            disabled={publishingPaper}
                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            {publishingPaper
                              ? 'Publishing...'
                              : 'Publish Paper to Student Dashboard'}
                          </button>
                        </div>
                      )}
                    </Card>
                  </div>

                  <Card className="p-6 space-y-3">
                    <h2 className="font-bold text-base text-slate-900">
                      Published AI Papers ({generatedPapers.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {generatedPapers.map((gp) => (
                        <div
                          key={gp._id}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{gp.title}</p>
                            <p className="text-slate-500">
                              {gp.className} • {gp.subjectName} • {gp.totalMarks} Marks
                            </p>
                          </div>
                          <button
                            onClick={async () => {
                              await apiFetch(`/admin/papers/${gp._id}`, {
                                method: 'DELETE',
                              });
                              await loadAll();
                            }}
                            className="text-rose-600 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* TAB 6: STUDENT CONTROL */}
              {activeTab === 'students' && (
                <Card className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h2 className="font-bold text-base text-slate-900">
                      Registered Students ({filteredStudents.length})
                    </h2>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-4">Name &amp; Email</th>
                          <th className="py-2.5 pr-4">Class &amp; Board</th>
                          <th className="py-2.5 pr-4">Joined</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5">Control</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((st) => (
                          <tr key={st.id}>
                            <td className="py-3 pr-4">
                              <p className="font-bold text-slate-900">{st.fullName}</p>
                              <p className="text-slate-500">{st.email}</p>
                            </td>
                            <td className="py-3 pr-4">
                              {st.className} • {st.boardName}
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {new Date(st.joinedAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge variant={st.isActive ? 'success' : 'danger'}>
                                {st.isActive ? 'Active' : 'Deactivated'}
                              </Badge>
                            </td>
                            <td className="py-3">
                              <button
                                onClick={() => toggleStudentActive(st.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold"
                              >
                                {st.isActive ? (
                                  <>
                                    <X className="w-3.5 h-3.5 text-rose-600" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    Activate
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}