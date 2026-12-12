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
  Upload,
  CheckCircle2,
  Clock,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { apiFetch, uploadFileDirectToCloudinary } from '@/lib/apiclient';
import { useAuth } from '@/context/authcontext';
import { Card, Badge } from '@/components/ui/uikit';

const adminTabs = [
  { id: 'monitor', name: 'Daily Student Monitor', icon: Activity },
  { id: 'books', name: 'Books Management', icon: BookOpen },
  { id: 'lectures', name: 'Recorded Lectures', icon: Video },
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
  const [metaClasses, setMetaClasses] = useState([]);
  const [booksList, setBooksList] = useState([]);
  const [adminLectures, setAdminLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  // ===== TAB 2: BOOKS MANAGEMENT & AI CHAPTER ANALYSIS =====
  const [bookFilterClass, setBookFilterClass] = useState('');
  const [bookFilterSubject, setBookFilterSubject] = useState('');
  const [bookForm, setBookForm] = useState({
    id: '',
    title: '',
    author: '',
    edition: '',
    description: '',
    classId: '',
    subjectId: '',
    pdfUrl: '',
    cloudinaryPublicId: '',
    originalFileName: '',
    fileSizeBytes: 0,
    isPublished: true,
  });
  const [bookFile, setBookFile] = useState(null);
  const [bookUploadPct, setBookUploadPct] = useState(0);
  const [savingBook, setSavingBook] = useState(false);

  // Selected Book -> Chapters & AI Analysis Manager
  const [selectedBookDetail, setSelectedBookDetail] = useState(null);
  const [selectedBookChapters, setSelectedBookChapters] = useState([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [extractingBookId, setExtractingBookId] = useState('');
  const [analyzingChapterId, setAnalyzingChapterId] = useState('');
  const [batchProgress, setBatchProgress] = useState('');
  const [manualChapterForm, setManualChapterForm] = useState({
    number: '',
    title: '',
    rawText: '',
  });

  // Review / Edit / Approve Modal for AI Chapter Analysis
  const [reviewChapter, setReviewChapter] = useState(null);
  const [reviewDraft, setReviewDraft] = useState(null);
  const [savingReview, setSavingReview] = useState(false);

  // ===== TAB 3: RECORDED LECTURES MANAGEMENT =====
  const [newClass, setNewClass] = useState({ name: '', subtitle: '', order: 5 });
  const [bookPlaylistForm, setBookPlaylistForm] = useState({
    subjectId: '',
    playlistUrl: '',
  });
  const [lectureFilterClass, setLectureFilterClass] = useState('');
  const [lectureFilterSubject, setLectureFilterSubject] = useState('');
  const [lectureForm, setLectureForm] = useState({
    id: '',
    title: '',
    description: '',
    videoSource: 'YOUTUBE',
    youtubeUrl: '',
    videoUrl: '',
    cloudinaryPublicId: '',
    playlistUrl: '',
    duration: '30:00',
    instructor: 'PaperPilot Faculty',
    classId: '',
    subjectId: '',
    chapterId: '',
    topic: '',
    notes: '',
    isPublished: true,
  });
  const [lectureVideoFile, setLectureVideoFile] = useState(null);
  const [lectureUploadPct, setLectureUploadPct] = useState(0);
  const [savingLecture, setSavingLecture] = useState(false);

  // ===== TAB 4: PAST PAPERS =====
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

  // ===== TAB 5: AI PAPER GENERATOR =====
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
    teacherPrompt:
      'Include conceptual MCQs, short definitions, and board numericals.',
  });
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [draftPaper, setDraftPaper] = useState(null);
  const [draftValidation, setDraftValidation] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [publishingPaper, setPublishingPaper] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mon, papers, acad, genList, metaRes, booksRes, lecRes] =
        await Promise.all([
          apiFetch('/admin/monitor'),
          apiFetch('/admin/past-papers'),
          apiFetch('/admin/academics'),
          apiFetch('/admin/papers/generated'),
          apiFetch('/books/meta').catch(() => ({ classes: [] })),
          apiFetch('/books/admin').catch(() => ({ books: [] })),
          apiFetch('/lectures/admin').catch(() => ({ lectures: [] })),
        ]);
      setMonitor(mon);
      setPastPapers(Array.isArray(papers) ? papers : []);
      setAcademics(acad);
      setGeneratedPapers(Array.isArray(genList) ? genList : []);
      setMetaClasses(metaRes?.classes || []);
      setBooksList(booksRes?.books || []);
      setAdminLectures(lecRes?.lectures || []);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to load admin data',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadBookChapters = async (bookId) => {
    setLoadingChapters(true);
    try {
      const res = await apiFetch(`/books/admin/${bookId}/chapters`);
      setSelectedBookDetail(res.book);
      setSelectedBookChapters(res.chapters || []);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoadingChapters(false);
    }
  };

  // ===== BOOKS CRUD + PDF DIRECT CLOUDINARY UPLOAD =====
  const resetBookForm = () => {
    setBookForm({
      id: '',
      title: '',
      author: '',
      edition: '',
      description: '',
      classId: '',
      subjectId: '',
      pdfUrl: '',
      cloudinaryPublicId: '',
      originalFileName: '',
      fileSizeBytes: 0,
      isPublished: true,
    });
    setBookFile(null);
    setBookUploadPct(0);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });

    if (!bookForm.classId || !bookForm.subjectId || !bookForm.title.trim()) {
      setNotice({
        type: 'error',
        text: 'Please select Class, Subject, and enter a Book Title.',
      });
      return;
    }

    if (!bookFile && !bookForm.pdfUrl.trim()) {
      setNotice({
        type: 'error',
        text: 'Please choose a PDF file to upload OR paste a direct PDF URL.',
      });
      return;
    }

    setSavingBook(true);
    setBookUploadPct(0);

    try {
      let pdfUrl = bookForm.pdfUrl.trim();
      let cloudinaryPublicId = bookForm.cloudinaryPublicId || '';
      let originalFileName = bookForm.originalFileName || '';
      let fileSizeBytes = bookForm.fileSizeBytes || 0;

      if (bookFile) {
        const uploaded = await uploadFileDirectToCloudinary(
          bookFile,
          'books',
          (pct) => setBookUploadPct(pct)
        );
        pdfUrl = uploaded.url;
        cloudinaryPublicId = uploaded.publicId;
        originalFileName = uploaded.originalFileName;
        fileSizeBytes = uploaded.bytes;
      }

      const payload = {
        title: bookForm.title.trim(),
        author: bookForm.author.trim(),
        edition: bookForm.edition.trim(),
        description: bookForm.description.trim(),
        classId: bookForm.classId,
        subjectId: bookForm.subjectId,
        pdfUrl,
        cloudinaryPublicId,
        originalFileName,
        fileSizeBytes,
        isPublished: bookForm.isPublished,
      };

      let savedBookId = bookForm.id;
      if (bookForm.id) {
        await apiFetch(`/books/admin/${bookForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({ type: 'success', text: 'Book updated successfully!' });
      } else {
        const created = await apiFetch('/books/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        savedBookId = created?.book?._id;
        setNotice({
          type: 'success',
          text: 'Book PDF uploaded! Click "Extract Chapters" to extract chapters & run AI analysis.',
        });
      }

      resetBookForm();
      await loadAll();
      if (savedBookId) {
        await loadBookChapters(savedBookId);
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Book save failed.' });
    } finally {
      setSavingBook(false);
      setBookUploadPct(0);
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Delete this uploaded book?')) return;
    try {
      await apiFetch(`/books/admin/${id}`, { method: 'DELETE' });
      if (selectedBookDetail?.id === id) {
        setSelectedBookDetail(null);
        setSelectedBookChapters([]);
      }
      setNotice({ type: 'success', text: 'Book deleted.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleExtractChapters = async (bookId) => {
    setExtractingBookId(bookId);
    setNotice({ type: '', text: '' });
    try {
      const res = await apiFetch(`/books/admin/${bookId}/extract-chapters`, {
        method: 'POST',
      });
      setNotice({
        type: res.ok ? 'success' : 'error',
        text: res.warning ? `${res.message} (${res.warning})` : res.message,
      });
      await loadAll();
      await loadBookChapters(bookId);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setExtractingBookId('');
    }
  };

  const handleAddManualChapter = async (e) => {
    e.preventDefault();
    if (!selectedBookDetail?.id || !manualChapterForm.title.trim()) return;
    try {
      await apiFetch(`/books/admin/${selectedBookDetail.id}/chapters`, {
        method: 'POST',
        body: JSON.stringify({
          number: manualChapterForm.number
            ? Number(manualChapterForm.number)
            : undefined,
          title: manualChapterForm.title,
          rawText: manualChapterForm.rawText,
        }),
      });
      setManualChapterForm({ number: '', title: '', rawText: '' });
      setNotice({ type: 'success', text: 'Chapter added to book.' });
      await loadBookChapters(selectedBookDetail.id);
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleAnalyzeSingleChapter = async (bookId, chapterId, force = false) => {
    setAnalyzingChapterId(chapterId);
    setNotice({ type: '', text: '' });
    try {
      const res = await apiFetch(
        `/books/admin/${bookId}/chapters/${chapterId}/analyze`,
        {
          method: 'POST',
          body: JSON.stringify({ force }),
        }
      );
      setNotice({ type: 'success', text: res.message });
      await loadBookChapters(bookId);
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setAnalyzingChapterId('');
    }
  };

  // Sequential 1-by-1 chapter analysis (prevents Vercel serverless timeouts)
  const handleAnalyzeAllPendingChapters = async () => {
    if (!selectedBookDetail?.id) return;
    const pending = selectedBookChapters.filter(
      (c) => c.analysisStatus === 'PENDING' || !c.aiAnalysis
    );
    if (pending.length === 0) {
      setNotice({
        type: 'success',
        text: 'All chapters already have AI analysis saved in the database!',
      });
      return;
    }

    for (let i = 0; i < pending.length; i++) {
      const ch = pending[i];
      setBatchProgress(
        `Analyzing Chapter ${ch.number}: ${ch.title} (${i + 1} of ${pending.length})...`
      );
      setAnalyzingChapterId(ch.id);
      try {
        await apiFetch(
          `/books/admin/${selectedBookDetail.id}/chapters/${ch.id}/analyze`,
          {
            method: 'POST',
            body: JSON.stringify({ force: false }),
          }
        );
      } catch (err) {
        setNotice({
          type: 'error',
          text: `Stopped at Chapter ${ch.number}: ${err.message}`,
        });
        break;
      }
    }

    setBatchProgress('');
    setAnalyzingChapterId('');
    setNotice({
      type: 'success',
      text: 'Batch AI chapter analysis finished! Review and approve chapters below to publish for students.',
    });
    await loadBookChapters(selectedBookDetail.id);
    await loadAll();
  };

  const openReviewModal = (ch) => {
    setReviewChapter(ch);
    const a = ch.aiAnalysis || {};
    setReviewDraft({
      title: ch.title || '',
      rawText: ch.rawText || '',
      overview: a.overview || ch.overview || '',
      importantTopicsText: (a.importantTopics || ch.importantTopics || []).join(
        '\n'
      ),
      keyConceptsText: (a.keyConcepts || []).join('\n'),
      shortQuestions: Array.isArray(a.shortQuestions) ? a.shortQuestions : [],
      longQuestions: Array.isArray(a.longQuestions) ? a.longQuestions : [],
      mcqs: Array.isArray(a.mcqs) ? a.mcqs : [],
      definitions: Array.isArray(a.definitions) ? a.definitions : [],
      examPrepMaterial: a.examPrepMaterial || '',
    });
  };

  const handleSaveChapterReview = async (approveAndPublish) => {
    if (!selectedBookDetail?.id || !reviewChapter || !reviewDraft) return;
    setSavingReview(true);
    try {
      const aiAnalysis = {
        overview: reviewDraft.overview,
        importantTopics: reviewDraft.importantTopicsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        keyConcepts: reviewDraft.keyConceptsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        shortQuestions: reviewDraft.shortQuestions,
        longQuestions: reviewDraft.longQuestions,
        mcqs: reviewDraft.mcqs,
        definitions: reviewDraft.definitions,
        examPrepMaterial: reviewDraft.examPrepMaterial,
      };

      await apiFetch(
        `/books/admin/${selectedBookDetail.id}/chapters/${reviewChapter.id}/analysis`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: reviewDraft.title,
            rawText: reviewDraft.rawText,
            overview: reviewDraft.overview,
            aiAnalysis,
            approve: approveAndPublish === true,
            isAnalysisPublished:
              approveAndPublish === true
                ? true
                : approveAndPublish === 'UNPUBLISH'
                ? false
                : reviewChapter.isAnalysisPublished,
          }),
        }
      );

      setNotice({
        type: 'success',
        text:
          approveAndPublish === true
            ? `Chapter ${reviewChapter.number} approved & published for students!`
            : approveAndPublish === 'UNPUBLISH'
            ? `Chapter ${reviewChapter.number} unpublished.`
            : `Chapter ${reviewChapter.number} draft saved.`,
      });
      setReviewChapter(null);
      setReviewDraft(null);
      await loadBookChapters(selectedBookDetail.id);
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSavingReview(false);
    }
  };

  // ===== RECORDED LECTURES MANAGEMENT =====
  const handleApplyBookPlaylist = async (e) => {
    e.preventDefault();
    if (!bookPlaylistForm.subjectId || !bookPlaylistForm.playlistUrl) return;
    try {
      const res = await apiFetch(
        `/admin/books/${bookPlaylistForm.subjectId}/playlist`,
        {
          method: 'PUT',
          body: JSON.stringify({ playlistUrl: bookPlaylistForm.playlistUrl }),
        }
      );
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

  const resetLectureForm = () => {
    setLectureForm({
      id: '',
      title: '',
      description: '',
      videoSource: 'YOUTUBE',
      youtubeUrl: '',
      videoUrl: '',
      cloudinaryPublicId: '',
      playlistUrl: '',
      duration: '30:00',
      instructor: 'PaperPilot Faculty',
      classId: '',
      subjectId: '',
      chapterId: '',
      topic: '',
      notes: '',
      isPublished: true,
    });
    setLectureVideoFile(null);
    setLectureUploadPct(0);
  };

  const handleSaveLecture = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });

    if (
      !lectureForm.classId ||
      !lectureForm.subjectId ||
      !lectureForm.chapterId ||
      !lectureForm.title.trim()
    ) {
      setNotice({
        type: 'error',
        text: 'Please select Class, Subject, Chapter, and enter a Lecture Title.',
      });
      return;
    }

    setSavingLecture(true);
    setLectureUploadPct(0);
    try {
      let videoUrl = lectureForm.videoUrl.trim();
      let youtubeUrl = lectureForm.youtubeUrl.trim();
      let cloudinaryPublicId = lectureForm.cloudinaryPublicId || '';
      let videoSource = lectureForm.videoSource;

      if (lectureVideoFile) {
        const uploaded = await uploadFileDirectToCloudinary(
          lectureVideoFile,
          'lectures',
          (pct) => setLectureUploadPct(pct)
        );
        videoUrl = uploaded.url;
        cloudinaryPublicId = uploaded.publicId;
        videoSource = 'UPLOAD';
      }

      const payload = {
        title: lectureForm.title.trim(),
        description: lectureForm.description.trim(),
        youtubeUrl,
        videoUrl,
        cloudinaryPublicId,
        videoSource,
        playlistUrl: lectureForm.playlistUrl.trim(),
        duration: lectureForm.duration.trim() || '30:00',
        instructor: lectureForm.instructor.trim() || 'PaperPilot Faculty',
        classId: lectureForm.classId,
        subjectId: lectureForm.subjectId,
        chapterId: lectureForm.chapterId,
        topic: lectureForm.topic.trim(),
        notes: lectureForm.notes.trim(),
        isPublished: lectureForm.isPublished,
      };

      if (lectureForm.id) {
        await apiFetch(`/lectures/admin/${lectureForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({ type: 'success', text: 'Recorded lecture updated!' });
      } else {
        await apiFetch('/lectures/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice({ type: 'success', text: 'Recorded lecture added!' });
      }

      resetLectureForm();
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSavingLecture(false);
      setLectureUploadPct(0);
    }
  };

  const handleDeleteLecture = async (id) => {
    if (!window.confirm('Delete this recorded lecture?')) return;
    try {
      await apiFetch(`/lectures/admin/${id}`, { method: 'DELETE' });
      setNotice({ type: 'success', text: 'Recorded lecture deleted.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // ===== PAST PAPERS & AI PAPER GENERATOR =====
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
      await apiFetch(`/admin/students/${id}/toggle-status`, {
        method: 'PATCH',
      });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  // ===== DERIVED DROPDOWN OPTIONS =====
  const selectedBookClassObj = metaClasses.find(
    (c) => c.id === bookForm.classId
  );
  const subjectsForBookForm = selectedBookClassObj?.subjects || [];

  const filterClassObj = metaClasses.find((c) => c.id === bookFilterClass);
  const filterSubjects = filterClassObj?.subjects || [];

  const filteredBooks = booksList.filter((b) => {
    if (bookFilterClass && b.classId !== bookFilterClass) return false;
    if (bookFilterSubject && b.subjectId !== bookFilterSubject) return false;
    return true;
  });

  const lectureClassObj = metaClasses.find((c) => c.id === lectureForm.classId);
  const subjectsForLectureForm = lectureClassObj?.subjects || [];
  const lectureSubjectObj = subjectsForLectureForm.find(
    (s) => s.id === lectureForm.subjectId
  );
  const chaptersForLectureForm = lectureSubjectObj?.chapters || [];

  const lectureFilterClassObj = metaClasses.find(
    (c) => c.id === lectureFilterClass
  );
  const lectureFilterSubjects = lectureFilterClassObj?.subjects || [];
  const filteredAdminLectures = adminLectures.filter((l) => {
    if (lectureFilterClass && l.classId !== lectureFilterClass) return false;
    if (lectureFilterSubject && l.subjectId !== lectureFilterSubject)
      return false;
    return true;
  });

  const filteredStudents = (monitor?.studentRows || []).filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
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
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                notice.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                onClick={() => setNotice({ type: '', text: '' })}
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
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
                      {
                        label: 'Total Students',
                        val: monitor.todayStats.totalStudents,
                      },
                      {
                        label: 'Registered Today',
                        val: monitor.todayStats.todayRegistered,
                      },
                      {
                        label: 'Studied Today',
                        val: monitor.todayStats.activeStudentsToday,
                      },
                      {
                        label: 'Lectures Today',
                        val: monitor.todayStats.todayLecturesWatched,
                      },
                      {
                        label: 'Quizzes Today',
                        val: monitor.todayStats.todayQuizzesAttempted,
                      },
                      {
                        label: 'Papers Today',
                        val: monitor.todayStats.todayPapersAnalyzed,
                      },
                      {
                        label: 'AI Chats Today',
                        val: monitor.todayStats.todayAiChats,
                      },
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
                                <p className="font-bold text-slate-900">
                                  {st.fullName}
                                </p>
                                <p className="text-slate-500">{st.email}</p>
                              </td>
                              <td className="py-3 pr-4">
                                {st.className} • {st.boardName}
                              </td>
                              <td className="py-3 pr-4 font-semibold">
                                {st.lecturesWatched}
                              </td>
                              <td className="py-3 pr-4 font-semibold">
                                {st.quizzesTaken}
                              </td>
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
                              <td className="py-3 pr-4 font-semibold">
                                {st.papersAnalyzed}
                              </td>
                              <td className="py-3">
                                <Badge
                                  variant={
                                    st.studiedToday ? 'success' : 'neutral'
                                  }
                                >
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

              {/* TAB 2: BOOKS MANAGEMENT & AI CHAPTER ANALYSIS */}
              {activeTab === 'books' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Upload / Edit Book Form */}
                    <Card className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-indigo-600" />
                          {bookForm.id
                            ? 'Update Uploaded Book'
                            : 'Upload Complete Book PDF'}
                        </h2>
                        {bookForm.id && (
                          <button
                            onClick={resetBookForm}
                            className="text-xs text-slate-500 hover:text-slate-800"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        Upload complete textbooks (Class 9th–12th, e.g. Class 9
                        English PDF). Large PDFs upload directly to Cloudinary
                        with zero size limit errors.
                      </p>

                      <form onSubmit={handleSaveBook} className="space-y-3.5">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Class (9th–12th)
                            </label>
                            <select
                              value={bookForm.classId}
                              onChange={(e) =>
                                setBookForm({
                                  ...bookForm,
                                  classId: e.target.value,
                                  subjectId: '',
                                })
                              }
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                              required
                            >
                              <option value="">Select Class</option>
                              {metaClasses.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Subject
                            </label>
                            <select
                              value={bookForm.subjectId}
                              onChange={(e) => {
                                const subjId = e.target.value;
                                const subjObj = subjectsForBookForm.find(
                                  (s) => s.id === subjId
                                );
                                setBookForm((prev) => ({
                                  ...prev,
                                  subjectId: subjId,
                                  title:
                                    prev.title ||
                                    (selectedBookClassObj && subjObj
                                      ? `${selectedBookClassObj.name} ${subjObj.name} Textbook`
                                      : ''),
                                }));
                              }}
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                              required
                            >
                              <option value="">Select Subject</option>
                              {subjectsForBookForm.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={bookForm.title}
                          onChange={(e) =>
                            setBookForm({ ...bookForm, title: e.target.value })
                          }
                          placeholder="Book Title (e.g. Class 9 English Textbook)"
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={bookForm.author}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                author: e.target.value,
                              })
                            }
                            placeholder="Board / Publisher (e.g. PTB / FBISE)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="text"
                            value={bookForm.edition}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                edition: e.target.value,
                              })
                            }
                            placeholder="Edition (e.g. 2025-2026)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <div className="p-3.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 space-y-2">
                          <label className="block text-[11px] font-bold text-indigo-800 flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            Upload Complete Book PDF (Direct Cloud Upload)
                          </label>
                          <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={(e) =>
                              setBookFile(e.target.files?.[0] || null)
                            }
                            className="text-xs w-full"
                          />
                          {bookFile && (
                            <p className="text-[11px] text-slate-600">
                              Selected: <strong>{bookFile.name}</strong> (
                              {(bookFile.size / (1024 * 1024)).toFixed(2)} MB)
                            </p>
                          )}
                          {savingBook && bookUploadPct > 0 && (
                            <div className="space-y-1">
                              <div className="w-full bg-indigo-100 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-indigo-600 h-2 transition-all"
                                  style={{ width: `${bookUploadPct}%` }}
                                />
                              </div>
                              <p className="text-[11px] font-semibold text-indigo-700">
                                Uploading PDF to Cloud... {bookUploadPct}%
                              </p>
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            OR Direct PDF Link (Optional if uploading above)
                          </label>
                          <input
                            type="url"
                            value={bookForm.pdfUrl}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                pdfUrl: e.target.value,
                              })
                            }
                            placeholder="https://..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={bookForm.isPublished}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                isPublished: e.target.checked,
                              })
                            }
                          />
                          Publish Book to Student Dashboard
                        </label>

                        <button
                          type="submit"
                          disabled={savingBook}
                          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          {savingBook
                            ? bookUploadPct > 0
                              ? `Uploading PDF (${bookUploadPct}%)...`
                              : 'Saving Book...'
                            : bookForm.id
                            ? 'Update Book'
                            : 'Upload & Save Book'}
                        </button>
                      </form>
                    </Card>

                    {/* Uploaded Books List (Organized by Class & Subject) */}
                    <Card className="p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <h2 className="font-bold text-base text-slate-900">
                          Uploaded Books ({filteredBooks.length})
                        </h2>
                        <div className="flex items-center gap-2">
                          <select
                            value={bookFilterClass}
                            onChange={(e) => {
                              setBookFilterClass(e.target.value);
                              setBookFilterSubject('');
                            }}
                            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                          >
                            <option value="">All Classes</option>
                            {metaClasses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={bookFilterSubject}
                            onChange={(e) =>
                              setBookFilterSubject(e.target.value)
                            }
                            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                          >
                            <option value="">All Subjects</option>
                            {filterSubjects.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {filteredBooks.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-500">
                          No books uploaded yet. Upload Class 9 English PDF on
                          the left to begin!
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                          {filteredBooks.map((book) => (
                            <div
                              key={book.id}
                              className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                                selectedBookDetail?.id === book.id
                                  ? 'bg-indigo-50/60 border-indigo-400'
                                  : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-bold text-sm text-slate-900">
                                    {book.title}
                                  </p>
                                  <p className="text-xs text-slate-600">
                                    {book.className} • {book.subjectName}
                                    {book.totalPages
                                      ? ` • ${book.totalPages} pages`
                                      : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <Badge
                                    variant={
                                      book.extractionStatus === 'EXTRACTED'
                                        ? 'success'
                                        : book.extractionStatus === 'FAILED'
                                        ? 'danger'
                                        : 'warning'
                                    }
                                  >
                                    {book.extractionStatus}
                                  </Badge>
                                  <a
                                    href={book.pdfUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Open PDF"
                                    className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-lg"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    onClick={() =>
                                      setBookForm({
                                        id: book.id,
                                        title: book.title,
                                        author: book.author || '',
                                        edition: book.edition || '',
                                        description: book.description || '',
                                        classId: book.classId,
                                        subjectId: book.subjectId,
                                        pdfUrl: book.pdfUrl,
                                        cloudinaryPublicId:
                                          book.cloudinaryPublicId || '',
                                        originalFileName:
                                          book.originalFileName || '',
                                        fileSizeBytes: book.fileSizeBytes || 0,
                                        isPublished: book.isPublished,
                                      })
                                    }
                                    title="Edit Book"
                                    className="p-1.5 text-slate-600 hover:bg-slate-200 rounded-lg"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBook(book.id)}
                                    title="Delete Book"
                                    className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                <span className="text-[11px] font-medium text-slate-600">
                                  {book.totalChapters} Chapters •{' '}
                                  {book.analyzedChapters} AI Analyzed •{' '}
                                  {book.approvedChapters} Approved
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() =>
                                      handleExtractChapters(book.id)
                                    }
                                    disabled={extractingBookId === book.id}
                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-50 text-[11px] font-semibold disabled:opacity-50"
                                  >
                                    {extractingBookId === book.id
                                      ? 'Extracting...'
                                      : 'Extract Chapters'}
                                  </button>
                                  <button
                                    onClick={() => loadBookChapters(book.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold"
                                  >
                                    Manage Chapters &amp; AI
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>

                  {/* CHAPTERS & AI ANALYSIS MANAGER FOR SELECTED BOOK */}
                  {selectedBookDetail && (
                    <Card className="p-6 space-y-5 border-indigo-200">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div>
                          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-indigo-600" />
                            {selectedBookDetail.title} — Chapters &amp; AI
                            Analysis
                          </h2>
                          <p className="text-xs text-slate-500">
                            {selectedBookDetail.className} •{' '}
                            {selectedBookDetail.subjectName} •{' '}
                            {selectedBookChapters.length} chapters found
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() =>
                              handleExtractChapters(selectedBookDetail.id)
                            }
                            disabled={
                              extractingBookId === selectedBookDetail.id
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {extractingBookId === selectedBookDetail.id
                              ? 'Extracting PDF...'
                              : 'Re-Extract PDF'}
                          </button>
                          <button
                            onClick={handleAnalyzeAllPendingChapters}
                            disabled={Boolean(batchProgress)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {batchProgress
                              ? 'Analyzing...'
                              : 'AI Analyze All Pending Chapters'}
                          </button>
                        </div>
                      </div>

                      {batchProgress && (
                        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-800">
                          {batchProgress}
                        </div>
                      )}

                      {loadingChapters ? (
                        <p className="text-xs text-slate-500 py-8 text-center">
                          Loading chapters...
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-slate-500">
                                <th className="py-2.5 pr-3">#</th>
                                <th className="py-2.5 pr-3">Chapter Title</th>
                                <th className="py-2.5 pr-3">Extracted Text</th>
                                <th className="py-2.5 pr-3">AI Status</th>
                                <th className="py-2.5 pr-3">Lectures</th>
                                <th className="py-2.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {selectedBookChapters.map((ch) => (
                                <tr key={ch.id}>
                                  <td className="py-3 pr-3 font-bold text-slate-700">
                                    Ch {ch.number}
                                  </td>
                                  <td className="py-3 pr-3">
                                    <p className="font-bold text-slate-900">
                                      {ch.title}
                                    </p>
                                    {ch.overview && (
                                      <p className="text-[11px] text-slate-500 line-clamp-1 max-w-md">
                                        {ch.overview}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-3 pr-3 text-slate-600">
                                    {ch.rawTextLength > 0
                                      ? `${ch.rawTextLength.toLocaleString()} chars`
                                      : 'No text yet'}
                                  </td>
                                  <td className="py-3 pr-3">
                                    {ch.analysisStatus === 'APPROVED' &&
                                    ch.isAnalysisPublished ? (
                                      <Badge variant="success">
                                        Approved &amp; Live
                                      </Badge>
                                    ) : ch.analysisStatus === 'DRAFT' ? (
                                      <Badge variant="warning">
                                        Draft — Review Needed
                                      </Badge>
                                    ) : (
                                      <Badge variant="neutral">Pending</Badge>
                                    )}
                                  </td>
                                  <td className="py-3 pr-3 font-semibold text-slate-700">
                                    {ch.lecturesCount || 0}
                                  </td>
                                  <td className="py-3 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        onClick={() =>
                                          handleAnalyzeSingleChapter(
                                            selectedBookDetail.id,
                                            ch.id,
                                            Boolean(ch.aiAnalysis)
                                          )
                                        }
                                        disabled={analyzingChapterId === ch.id}
                                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold disabled:opacity-50"
                                      >
                                        {analyzingChapterId === ch.id
                                          ? 'Analyzing...'
                                          : ch.aiAnalysis
                                          ? 'Re-Analyze AI'
                                          : 'Analyze with AI'}
                                      </button>
                                      <button
                                        onClick={() => openReviewModal(ch)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-600 text-white font-semibold"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        Review &amp; Approve
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Add Manual Chapter Fallback */}
                      <form
                        onSubmit={handleAddManualChapter}
                        className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
                      >
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Ch #
                          </label>
                          <input
                            type="number"
                            value={manualChapterForm.number}
                            onChange={(e) =>
                              setManualChapterForm({
                                ...manualChapterForm,
                                number: e.target.value,
                              })
                            }
                            placeholder="Auto"
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Add Manual Chapter Title
                          </label>
                          <input
                            type="text"
                            value={manualChapterForm.title}
                            onChange={(e) =>
                              setManualChapterForm({
                                ...manualChapterForm,
                                title: e.target.value,
                              })
                            }
                            placeholder="e.g. Unit 1: The Saviour of Mankind"
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            required
                          />
                        </div>
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Chapter Text (Optional)
                          </label>
                          <input
                            type="text"
                            value={manualChapterForm.rawText}
                            onChange={(e) =>
                              setManualChapterForm({
                                ...manualChapterForm,
                                rawText: e.target.value,
                              })
                            }
                            placeholder="Paste chapter content if PDF was scanned..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="w-full py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold"
                          >
                            + Add Chapter
                          </button>
                        </div>
                      </form>
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 3: RECORDED LECTURES MANAGEMENT */}
              {activeTab === 'lectures' && (
                <div className="space-y-6">
                  {/* Bulk Apply Playlist */}
                  <Card className="p-6 space-y-3 border-indigo-200">
                    <h2 className="font-bold text-sm text-slate-900">
                      Quick Action: Apply One YouTube Playlist to an Entire
                      Subject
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
                        <option value="">Select Class &amp; Subject</option>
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

                  {/* Upload / Add / Edit Recorded Lecture per Class -> Subject -> Chapter */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                          <Video className="w-5 h-5 text-indigo-600" />
                          {lectureForm.id
                            ? 'Edit Recorded Lecture'
                            : 'Add Recorded Lecture (Upload Video or URL)'}
                        </h2>
                        {lectureForm.id && (
                          <button
                            onClick={resetLectureForm}
                            className="text-xs text-slate-500 hover:text-slate-800"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>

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
                            required
                          >
                            <option value="">Class</option>
                            {metaClasses.map((c) => (
                              <option key={c.id} value={c.id}>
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
                            required
                          >
                            <option value="">Subject</option>
                            {subjectsForLectureForm.map((s) => (
                              <option key={s.id} value={s.id}>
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
                            required
                          >
                            <option value="">Chapter</option>
                            {chaptersForLectureForm.map((ch) => (
                              <option key={ch.id} value={ch.id}>
                                Ch {ch.number}: {ch.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <input
                          type="text"
                          value={lectureForm.title}
                          onChange={(e) =>
                            setLectureForm({
                              ...lectureForm,
                              title: e.target.value,
                            })
                          }
                          placeholder="Lecture Title (e.g. Unit 1 Complete Explanation)"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          required
                        />

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={lectureForm.instructor}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                instructor: e.target.value,
                              })
                            }
                            placeholder="Instructor Name"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="text"
                            value={lectureForm.duration}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                duration: e.target.value,
                              })
                            }
                            placeholder="Duration (e.g. 25:00)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <div className="p-3 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 space-y-2">
                          <label className="block text-[11px] font-bold text-indigo-800 flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            Upload Recorded Lecture Video (MP4 / WEBM / MOV)
                          </label>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            onChange={(e) =>
                              setLectureVideoFile(e.target.files?.[0] || null)
                            }
                            className="text-xs w-full"
                          />
                          {savingLecture && lectureUploadPct > 0 && (
                            <div className="space-y-1">
                              <div className="w-full bg-indigo-100 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-indigo-600 h-2 transition-all"
                                  style={{ width: `${lectureUploadPct}%` }}
                                />
                              </div>
                              <p className="text-[11px] font-semibold text-indigo-700">
                                Uploading Video... {lectureUploadPct}%
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="url"
                            value={lectureForm.youtubeUrl}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                youtubeUrl: e.target.value,
                                videoSource: 'YOUTUBE',
                              })
                            }
                            placeholder="OR YouTube Video URL"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="url"
                            value={lectureForm.videoUrl}
                            onChange={(e) =>
                              setLectureForm({
                                ...lectureForm,
                                videoUrl: e.target.value,
                                videoSource: 'URL',
                              })
                            }
                            placeholder="OR Direct MP4 / Video URL"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={lectureForm.description}
                          onChange={(e) =>
                            setLectureForm({
                              ...lectureForm,
                              description: e.target.value,
                            })
                          }
                          placeholder="Short description / lecture notes (optional)"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        />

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
                          disabled={savingLecture}
                          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          {savingLecture
                            ? lectureUploadPct > 0
                              ? `Uploading Video (${lectureUploadPct}%)...`
                              : 'Saving Lecture...'
                            : lectureForm.id
                            ? 'Update Recorded Lecture'
                            : 'Save Recorded Lecture'}
                        </button>
                      </form>
                    </Card>

                    {/* Recorded Lectures List */}
                    <Card className="p-6 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <h2 className="font-bold text-base text-slate-900">
                          Recorded Lectures ({filteredAdminLectures.length})
                        </h2>
                        <div className="flex items-center gap-2">
                          <select
                            value={lectureFilterClass}
                            onChange={(e) => {
                              setLectureFilterClass(e.target.value);
                              setLectureFilterSubject('');
                            }}
                            className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                          >
                            <option value="">All Classes</option>
                            {metaClasses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={lectureFilterSubject}
                            onChange={(e) =>
                              setLectureFilterSubject(e.target.value)
                            }
                            className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                          >
                            <option value="">All Subjects</option>
                            {lectureFilterSubjects.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
                        {filteredAdminLectures.map((lec) => (
                          <div
                            key={lec.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {lec.title}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {lec.className} • {lec.subjectName} • Ch{' '}
                                {lec.chapterNumber}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1">
                                <Badge
                                  variant={
                                    lec.hasVideoLink ? 'success' : 'neutral'
                                  }
                                >
                                  {lec.videoUrl
                                    ? 'Uploaded / Direct Video'
                                    : lec.youtubeUrl || lec.playlistUrl
                                    ? 'YouTube Linked'
                                    : 'No Video Yet'}
                                </Badge>
                                <span className="text-[11px] text-slate-500">
                                  {lec.duration}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() =>
                                  setLectureForm({
                                    id: lec.id,
                                    title: lec.title,
                                    description: lec.description || '',
                                    videoSource: lec.videoSource || 'YOUTUBE',
                                    youtubeUrl: lec.youtubeUrl || '',
                                    videoUrl: lec.videoUrl || '',
                                    cloudinaryPublicId:
                                      lec.cloudinaryPublicId || '',
                                    playlistUrl: lec.playlistUrl || '',
                                    duration: lec.duration || '30:00',
                                    instructor:
                                      lec.instructor || 'PaperPilot Faculty',
                                    classId: lec.classId || '',
                                    subjectId: lec.subjectId || '',
                                    chapterId: lec.chapterId || '',
                                    topic: lec.topic || '',
                                    notes: lec.notes || '',
                                    isPublished: lec.isPublished,
                                  })
                                }
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteLecture(lec.id)}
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

                  {/* Active Classes */}
                  <Card className="p-5 space-y-3">
                    <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      Active Classes
                    </h2>
                    <form
                      onSubmit={handleAddClass}
                      className="flex flex-wrap gap-2"
                    >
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
                      Upload previous 3 years (2024, 2025, 2026) or 2027 papers.
                      Gemini AI automatically extracts repeated questions &amp;
                      topics—previous years never get deleted.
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
                            setPaperForm({
                              ...paperForm,
                              boardId: e.target.value,
                            })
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
                          <option value="">Select Subject</option>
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
                            setPaperForm({
                              ...paperForm,
                              examType: e.target.value,
                            })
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
                            <p className="font-bold text-slate-900">
                              {p.title}
                            </p>
                            <p className="text-slate-500">
                              {p.classId?.name} • {p.boardId?.shortName} •{' '}
                              {p.subjectId?.name}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="primary">{p.examYear}</Badge>
                            {p.aiAnalysis && (
                              <Badge variant="success">AI Ready</Badge>
                            )}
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

              {/* TAB 5: AI PAPER GENERATION & PUBLISH */}
              {activeTab === 'ai-papers' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="p-6 space-y-4">
                      <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-indigo-600" />
                        AI Paper Generator (Teacher Pattern)
                      </h2>
                      <form
                        onSubmit={handleGenerateAiPaper}
                        className="space-y-3"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={genForm.className}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                className: e.target.value,
                              })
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
                              setGenForm({
                                ...genForm,
                                boardName: e.target.value,
                              })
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
                              setGenForm({
                                ...genForm,
                                subjectName: e.target.value,
                              })
                            }
                            placeholder="Subject (e.g. Physics)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <input
                            type="text"
                            value={genForm.chapters}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                chapters: e.target.value,
                              })
                            }
                            placeholder="Chapters (e.g. Ch 1 to 3 or All Chapters)"
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                          <select
                            value={genForm.category}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                category: e.target.value,
                              })
                            }
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                          >
                            <option value="BOARD_PATTERN">
                              Category: Board Pattern
                            </option>
                            <option value="SHORT_SYLLABUS">
                              Category: Short Syllabus
                            </option>
                            <option value="CHAPTER_WISE">
                              Category: Chapter-Wise
                            </option>
                            <option value="WEAK_TOPICS_FOCUS">
                              Category: Weak Topics Focus
                            </option>
                            <option value="FULL_BOOK_MOCK">
                              Category: Full Book Mock
                            </option>
                          </select>
                          <select
                            value={genForm.difficulty}
                            onChange={(e) =>
                              setGenForm({
                                ...genForm,
                                difficulty: e.target.value,
                              })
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

                    <Card className="p-6 space-y-4">
                      <h2 className="font-bold text-base text-slate-900">
                        Review &amp; Publish Paper
                      </h2>
                      {!draftPaper ? (
                        <p className="text-xs text-slate-500 py-10 text-center">
                          Fill the pattern on the left and click Generate Exam
                          Paper to preview &amp; publish here.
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
                              Section A: MCQs (
                              {draftPaper.sectionA_mcqs?.length || 0})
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
                              Section B: Short Questions (
                              {draftPaper.sectionB_short?.length || 0})
                            </p>
                            {(draftPaper.sectionB_short || []).map((q, i) => (
                              <p key={i}>
                                {i + 1}. {q.question} ({q.marks} Marks)
                                {q.topic ? ` [${q.chapter} • ${q.topic}]` : ''}
                              </p>
                            ))}

                            <p className="font-bold text-indigo-700 pt-2">
                              Section C: Long Questions (
                              {draftPaper.sectionC_long?.length || 0})
                            </p>
                            {(draftPaper.sectionC_long || []).map((q, i) => (
                              <p key={i}>
                                {i + 1}. {q.question} ({q.marks} Marks)
                                {q.topic ? ` [${q.chapter} • ${q.topic}]` : ''}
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
                            <p className="font-bold text-slate-900">
                              {gp.title}
                            </p>
                            <p className="text-slate-500">
                              {gp.className} • {gp.subjectName} •{' '}
                              {gp.totalMarks} Marks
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
                              <p className="font-bold text-slate-900">
                                {st.fullName}
                              </p>
                              <p className="text-slate-500">{st.email}</p>
                            </td>
                            <td className="py-3 pr-4">
                              {st.className} • {st.boardName}
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {new Date(st.joinedAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge
                                variant={st.isActive ? 'success' : 'danger'}
                              >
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

      {/* ADMIN REVIEW / EDIT / APPROVE AI CHAPTER ANALYSIS MODAL */}
      {reviewChapter && reviewDraft && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Review &amp; Approve — Ch {reviewChapter.number}:{' '}
                  {reviewChapter.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Edit AI-generated learning material before publishing to
                  students.
                </p>
              </div>
              <button
                onClick={() => {
                  setReviewChapter(null);
                  setReviewDraft(null);
                }}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Chapter Title
                  </label>
                  <input
                    type="text"
                    value={reviewDraft.title}
                    onChange={(e) =>
                      setReviewDraft({ ...reviewDraft, title: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Chapter Summary / Overview
                  </label>
                  <textarea
                    rows={2}
                    value={reviewDraft.overview}
                    onChange={(e) =>
                      setReviewDraft({
                        ...reviewDraft,
                        overview: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Important Topics (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={reviewDraft.importantTopicsText}
                    onChange={(e) =>
                      setReviewDraft({
                        ...reviewDraft,
                        importantTopicsText: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Key Concepts (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={reviewDraft.keyConceptsText}
                    onChange={(e) =>
                      setReviewDraft({
                        ...reviewDraft,
                        keyConceptsText: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Short Questions Preview & Edit */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">
                    Important Short Questions (
                    {reviewDraft.shortQuestions.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewDraft({
                        ...reviewDraft,
                        shortQuestions: [
                          ...reviewDraft.shortQuestions,
                          { question: '', answer: '' },
                        ],
                      })
                    }
                    className="text-indigo-600 font-semibold"
                  >
                    + Add Short Q
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {reviewDraft.shortQuestions.map((sq, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <input
                        type="text"
                        value={sq.question}
                        onChange={(e) => {
                          const next = [...reviewDraft.shortQuestions];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setReviewDraft({
                            ...reviewDraft,
                            shortQuestions: next,
                          });
                        }}
                        placeholder="Question"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={sq.answer}
                        onChange={(e) => {
                          const next = [...reviewDraft.shortQuestions];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setReviewDraft({
                            ...reviewDraft,
                            shortQuestions: next,
                          });
                        }}
                        placeholder="Answer"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Long Questions Preview & Edit */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">
                    Important Long Questions ({reviewDraft.longQuestions.length}
                    )
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setReviewDraft({
                        ...reviewDraft,
                        longQuestions: [
                          ...reviewDraft.longQuestions,
                          { question: '', outline: '' },
                        ],
                      })
                    }
                    className="text-indigo-600 font-semibold"
                  >
                    + Add Long Q
                  </button>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {reviewDraft.longQuestions.map((lq, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <input
                        type="text"
                        value={lq.question}
                        onChange={(e) => {
                          const next = [...reviewDraft.longQuestions];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setReviewDraft({
                            ...reviewDraft,
                            longQuestions: next,
                          });
                        }}
                        placeholder="Long Question"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={lq.outline}
                        onChange={(e) => {
                          const next = [...reviewDraft.longQuestions];
                          next[idx] = { ...next[idx], outline: e.target.value };
                          setReviewDraft({
                            ...reviewDraft,
                            longQuestions: next,
                          });
                        }}
                        placeholder="Answer Outline"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* MCQs Summary */}
              <div className="space-y-2">
                <label className="font-bold text-slate-800 block">
                  MCQs ({reviewDraft.mcqs.length})
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {reviewDraft.mcqs.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                    >
                      <p className="font-semibold text-slate-900">
                        {idx + 1}. {m.question}
                      </p>
                      <p className="text-slate-600">
                        Options: {(m.options || []).join(' | ')}
                      </p>
                      <p className="text-emerald-700 font-semibold">
                        Correct: {m.correctAnswer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Definitions */}
              <div className="space-y-2">
                <label className="font-bold text-slate-800 block">
                  Important Definitions ({reviewDraft.definitions.length})
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {reviewDraft.definitions.map((d, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <p className="font-bold text-slate-900">{d.term}</p>
                      <p className="text-slate-600">{d.definition}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Exam Prep Material */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Exam Preparation Material
                </label>
                <textarea
                  rows={4}
                  value={reviewDraft.examPrepMaterial}
                  onChange={(e) =>
                    setReviewDraft({
                      ...reviewDraft,
                      examPrepMaterial: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {/* Raw Chapter Text (Editable for Scanned PDFs) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Extracted Textbook Content (Editable if PDF was scanned)
                </label>
                <textarea
                  rows={4}
                  value={reviewDraft.rawText}
                  onChange={(e) =>
                    setReviewDraft({ ...reviewDraft, rawText: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                {reviewChapter.isAnalysisPublished ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Currently Published
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                    <Clock className="w-4 h-4" /> Not Published Yet
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {reviewChapter.isAnalysisPublished && (
                  <button
                    onClick={() => handleSaveChapterReview('UNPUBLISH')}
                    disabled={savingReview}
                    className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                  >
                    Unpublish
                  </button>
                )}
                <button
                  onClick={() => handleSaveChapterReview(false)}
                  disabled={savingReview}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
                >
                  {savingReview ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  onClick={() => handleSaveChapterReview(true)}
                  disabled={savingReview}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {savingReview
                    ? 'Publishing...'
                    : 'Approve & Publish to Students'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}