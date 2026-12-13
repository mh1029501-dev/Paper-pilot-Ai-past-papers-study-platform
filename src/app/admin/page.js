'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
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
  Upload,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  FolderOpen,
  Link2,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
  PlayCircle,
  BookMarked,
} from 'lucide-react';
import {
  apiFetch,
  uploadFileDirectToCloudinary,
} from '@/lib/apiclient';
import { useAuth } from '@/context/authcontext';
import { Card, Badge } from '@/components/ui/uikit';
import AdminPlaylistsManager from '@/components/AdminPlaylistsManager';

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

const adminTabs = [
  { id: 'monitor', name: 'Daily Student Monitor', icon: Activity },
  { id: 'books', name: 'Books Management', icon: BookOpen },
  { id: 'lectures', name: 'Recorded Lectures', icon: Video },
  { id: 'past-papers', name: 'Past Papers (3-Year)', icon: FileText },
  { id: 'ai-papers', name: 'AI Paper Generator', icon: Sparkles },
  { id: 'students', name: 'Student Control', icon: Users },
];

const emptyBookForm = {
  id: '',
  title: '',
  bookType: 'NEW',
  classId: '',
  subjectId: '',
  semester: 'Annual',
  board: 'PTB',
  academicYear: '2025-2026',
  author: '',
  edition: '',
  description: '',
  coverImageUrl: '',
  pdfUrl: '',
  cloudinaryPublicId: '',
  originalFileName: '',
  fileSizeBytes: 0,
  fullPlaylistUrl: '',
  fullPlaylistTitle: '',
  isPublished: true,
};

const emptyChapterForm = {
  id: '',
  number: 1,
  title: '',
  description: '',
  pageRange: '',
  pdfUrl: '',
  notesUrl: '',
  videoLinks: [{ title: '', url: '', duration: '' }],
  resources: [],
  rawText: '',
};

const formatChapterNum = (num) => String(num || 0).padStart(2, '0');

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
};

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('monitor');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Core Admin Data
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

  // ===== TAB 2: BOOKS & CHAPTER-WISE CMS STATE =====
  const [booksMeta, setBooksMeta] = useState({ classes: [] });
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [savingBook, setSavingBook] = useState(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState(0);
  const [uploadingBookPdf, setUploadingBookPdf] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [extractingBookId, setExtractingBookId] = useState('');
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState('');

  // Book Library Filters
  const [bookFilters, setBookFilters] = useState({
    search: '',
    classId: '',
    subjectId: '',
    bookType: '',
    semester: '',
    academicYear: '',
  });

  // Chapter-Wise Management State
  const [selectedBook, setSelectedBook] = useState(null);
  const [bookChapters, setBookChapters] = useState([]);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [expandedChapterId, setExpandedChapterId] = useState('');
  const [showChapterForm, setShowChapterForm] = useState(false);
  const [chapterForm, setChapterForm] = useState(emptyChapterForm);
  const [savingChapter, setSavingChapter] = useState(false);
  const [uploadingChapterPdf, setUploadingChapterPdf] = useState(false);
  const [chapterPdfProgress, setChapterPdfProgress] = useState(0);
  const [reorderingChapters, setReorderingChapters] = useState(false);
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState('');
  const [analyzingChapterId, setAnalyzingChapterId] = useState('');

  // AI Chapter Review & Approve Modal State
  const [reviewModal, setReviewModal] = useState(null);
  const [savingReview, setSavingReview] = useState(false);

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

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const loadBooksData = useCallback(async () => {
    setBooksLoading(true);
    try {
      const [metaRes, booksRes] = await Promise.all([
        apiFetch('/books/meta'),
        apiFetch('/books/admin'),
      ]);
      setBooksMeta(metaRes || { classes: [] });
      setBooks(Array.isArray(booksRes?.books) ? booksRes.books : []);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to load books catalog.',
      });
    } finally {
      setBooksLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mon, papers, acad, genList, metaRes, booksRes] =
        await Promise.all([
          apiFetch('/admin/monitor'),
          apiFetch('/admin/past-papers'),
          apiFetch('/admin/academics'),
          apiFetch('/admin/papers/generated'),
          apiFetch('/books/meta'),
          apiFetch('/books/admin'),
        ]);
      setMonitor(mon);
      setPastPapers(Array.isArray(papers) ? papers : []);
      setAcademics(acad);
      setGeneratedPapers(Array.isArray(genList) ? genList : []);
      setBooksMeta(metaRes || { classes: [] });
      setBooks(Array.isArray(booksRes?.books) ? booksRes.books : []);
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

  // Derived Book dropdowns & filters
  const subjectsForBookClass = useMemo(() => {
    const cls = (booksMeta.classes || []).find((c) => c.id === bookForm.classId);
    return cls ? cls.subjects || [] : [];
  }, [booksMeta.classes, bookForm.classId]);

  const subjectsForBookFilterClass = useMemo(() => {
    if (!bookFilters.classId) {
      const map = new Map();
      (booksMeta.classes || []).forEach((c) =>
        (c.subjects || []).forEach((s) => map.set(s.id, `${c.name} • ${s.name}`))
      );
      return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
    }
    const cls = (booksMeta.classes || []).find(
      (c) => c.id === bookFilters.classId
    );
    return (cls?.subjects || []).map((s) => ({ id: s.id, label: s.name }));
  }, [booksMeta.classes, bookFilters.classId]);

  const uniqueSemesters = useMemo(() => {
    const set = new Set(
      books.map((b) => (b.semester || '').trim()).filter(Boolean)
    );
    return Array.from(set).sort();
  }, [books]);

  const uniqueAcademicYears = useMemo(() => {
    const set = new Set(
      books.map((b) => (b.academicYear || '').trim()).filter(Boolean)
    );
    return Array.from(set).sort().reverse();
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (bookFilters.classId && b.classId !== bookFilters.classId) return false;
      if (bookFilters.subjectId && b.subjectId !== bookFilters.subjectId)
        return false;
      if (bookFilters.bookType && (b.bookType || 'NEW') !== bookFilters.bookType)
        return false;
      if (bookFilters.semester && (b.semester || '') !== bookFilters.semester)
        return false;
      if (
        bookFilters.academicYear &&
        (b.academicYear || '') !== bookFilters.academicYear
      )
        return false;
      if (bookFilters.search.trim()) {
        const q = bookFilters.search.trim().toLowerCase();
        const hay = `${b.title} ${b.subjectName} ${b.className} ${b.board || ''} ${b.semester || ''} ${b.academicYear || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [books, bookFilters]);

  // ===== BOOK HANDLERS =====
  const handleBookCoverUpload = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    setNotice({ type: '', text: '' });
    try {
      const uploaded = await uploadFileDirectToCloudinary(file, {
        folder: 'paperpilot/covers',
        resourceType: 'image',
      });
      setBookForm((prev) => ({ ...prev, coverImageUrl: uploaded.url }));
      showNotice('success', 'Book cover image uploaded successfully.');
    } catch (err) {
      showNotice('error', err.message || 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleBookPdfUpload = async (file) => {
    if (!file) return;
    setUploadingBookPdf(true);
    setPdfUploadProgress(1);
    setNotice({ type: '', text: '' });
    try {
      const uploaded = await uploadFileDirectToCloudinary(file, {
        folder: 'paperpilot/books',
        resourceType: 'raw',
        onProgress: (pct) => setPdfUploadProgress(pct),
      });
      setBookForm((prev) => ({
        ...prev,
        pdfUrl: uploaded.url,
        cloudinaryPublicId: uploaded.publicId || '',
        originalFileName: uploaded.originalFilename || file.name,
        fileSizeBytes: uploaded.bytes || file.size,
      }));
      showNotice(
        'success',
        `Book PDF uploaded (${formatFileSize(uploaded.bytes || file.size)})! Now click Save Book.`
      );
    } catch (err) {
      showNotice('error', err.message || 'Book PDF upload failed.');
    } finally {
      setUploadingBookPdf(false);
    }
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });
    if (!bookForm.title.trim() || !bookForm.classId || !bookForm.subjectId) {
      showNotice('error', 'Book Title, Class, and Subject are required.');
      return;
    }

    setSavingBook(true);
    try {
      const payload = {
        title: bookForm.title.trim(),
        bookType: bookForm.bookType || 'NEW',
        classId: bookForm.classId,
        subjectId: bookForm.subjectId,
        semester: bookForm.semester.trim(),
        board: bookForm.board.trim(),
        academicYear: bookForm.academicYear.trim(),
        author: bookForm.author.trim(),
        edition: bookForm.edition.trim(),
        description: bookForm.description.trim(),
        coverImageUrl: bookForm.coverImageUrl.trim(),
        pdfUrl: bookForm.pdfUrl.trim(),
        cloudinaryPublicId: bookForm.cloudinaryPublicId || '',
        originalFileName: bookForm.originalFileName || '',
        fileSizeBytes: Number(bookForm.fileSizeBytes || 0),
        fullPlaylistUrl: bookForm.fullPlaylistUrl.trim(),
        fullPlaylistTitle: bookForm.fullPlaylistTitle.trim(),
        isPublished: Boolean(bookForm.isPublished),
      };

      if (bookForm.id) {
        await apiFetch(`/books/admin/${bookForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showNotice('success', `Book "${payload.title}" updated successfully!`);
      } else {
        await apiFetch('/books/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice(
          'success',
          `Book "${payload.title}" created! Click "Manage Chapters" to add chapters & resources.`
        );
      }

      setBookForm(emptyBookForm);
      setPdfUploadProgress(0);
      await loadBooksData();
      if (selectedBook && bookForm.id === selectedBook.id) {
        await openManageChapters(selectedBook.id);
      }
    } catch (err) {
      showNotice('error', err.message || 'Failed to save book.');
    } finally {
      setSavingBook(false);
    }
  };

  const handleEditBook = (book) => {
    setBookForm({
      id: book.id,
      title: book.title || '',
      bookType: book.bookType || 'NEW',
      classId: book.classId || '',
      subjectId: book.subjectId || '',
      semester: book.semester || 'Annual',
      board: book.board || 'PTB',
      academicYear: book.academicYear || '',
      author: book.author || '',
      edition: book.edition || '',
      description: book.description || '',
      coverImageUrl: book.coverImageUrl || '',
      pdfUrl: book.pdfUrl || '',
      cloudinaryPublicId: book.cloudinaryPublicId || '',
      originalFileName: book.originalFileName || '',
      fileSizeBytes: book.fileSizeBytes || 0,
      fullPlaylistUrl: book.fullPlaylistUrl || '',
      fullPlaylistTitle: book.fullPlaylistTitle || '',
      isPublished: book.isPublished !== false,
    });
    setPdfUploadProgress(0);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteBook = async (bookId) => {
    try {
      await apiFetch(`/books/admin/${bookId}`, { method: 'DELETE' });
      setConfirmDeleteBookId('');
      if (selectedBook?.id === bookId) {
        setSelectedBook(null);
        setBookChapters([]);
      }
      showNotice('success', 'Book deleted successfully.');
      await loadBooksData();
    } catch (err) {
      showNotice('error', err.message || 'Failed to delete book.');
    }
  };

  const handleExtractChapters = async (book) => {
    setExtractingBookId(book.id);
    setNotice({ type: '', text: '' });
    try {
      const res = await apiFetch(`/books/admin/${book.id}/extract-chapters`, {
        method: 'POST',
      });
      showNotice(
        res.ok === false ? 'error' : 'success',
        res.message || 'Chapter extraction completed!'
      );
      await loadBooksData();
      if (selectedBook?.id === book.id) {
        await openManageChapters(book.id);
      }
    } catch (err) {
      showNotice('error', err.message || 'Chapter extraction failed.');
    } finally {
      setExtractingBookId('');
    }
  };

  // ===== CHAPTER-WISE MANAGEMENT HANDLERS =====
  const openManageChapters = async (bookId) => {
    setChaptersLoading(true);
    setShowChapterForm(false);
    setConfirmDeleteChapterId('');
    try {
      const res = await apiFetch(`/books/admin/${bookId}/chapters`);
      setSelectedBook(res.book);
      const list = Array.isArray(res.chapters) ? res.chapters : [];
      setBookChapters(list);
      if (list.length > 0 && !expandedChapterId) {
        setExpandedChapterId(list[0].id);
      }
    } catch (err) {
      showNotice('error', err.message || 'Failed to load book chapters.');
    } finally {
      setChaptersLoading(false);
    }
  };

  const openNewChapterForm = () => {
    const nextNum =
      bookChapters.length > 0
        ? Math.max(...bookChapters.map((c) => Number(c.number || 0))) + 1
        : 1;
    setChapterForm({
      ...emptyChapterForm,
      number: nextNum,
      videoLinks: [{ title: '', url: '', duration: '' }],
      resources: [],
    });
    setChapterPdfProgress(0);
    setShowChapterForm(true);
  };

  const openEditChapterForm = (ch) => {
    setChapterForm({
      id: ch.id,
      number: ch.number || 1,
      title: ch.title || '',
      description: ch.description || ch.overview || '',
      pageRange: ch.pageRange || '',
      pdfUrl: ch.pdfUrl || '',
      notesUrl: ch.notesUrl || '',
      videoLinks:
        Array.isArray(ch.videoLinks) && ch.videoLinks.length > 0
          ? ch.videoLinks.map((v) => ({
              title: v.title || '',
              url: v.url || '',
              duration: v.duration || '',
            }))
          : [{ title: '', url: '', duration: '' }],
      resources: Array.isArray(ch.resources)
        ? ch.resources.map((r) => ({
            title: r.title || '',
            url: r.url || '',
            type: r.type || 'PDF',
          }))
        : [],
      rawText: ch.rawText || '',
    });
    setChapterPdfProgress(0);
    setShowChapterForm(true);
  };

  const handleChapterPdfUpload = async (file) => {
    if (!file) return;
    setUploadingChapterPdf(true);
    setChapterPdfProgress(1);
    try {
      const uploaded = await uploadFileDirectToCloudinary(file, {
        folder: 'paperpilot/chapters',
        resourceType: 'raw',
        onProgress: (pct) => setChapterPdfProgress(pct),
      });
      setChapterForm((prev) => ({ ...prev, pdfUrl: uploaded.url }));
      showNotice('success', 'Chapter PDF uploaded! Click Save Chapter.');
    } catch (err) {
      showNotice('error', err.message || 'Chapter PDF upload failed.');
    } finally {
      setUploadingChapterPdf(false);
    }
  };

  const handleSaveChapter = async (e) => {
    e.preventDefault();
    if (!selectedBook?.id) return;
    if (!chapterForm.title.trim()) {
      showNotice('error', 'Chapter Title is required.');
      return;
    }

    setSavingChapter(true);
    try {
      const payload = {
        number: Number(chapterForm.number || 1),
        title: chapterForm.title.trim(),
        description: chapterForm.description.trim(),
        pageRange: chapterForm.pageRange.trim(),
        pdfUrl: chapterForm.pdfUrl.trim(),
        notesUrl: chapterForm.notesUrl.trim(),
        videoLinks: (chapterForm.videoLinks || []).filter(
          (v) => v.url && v.url.trim()
        ),
        resources: (chapterForm.resources || []).filter(
          (r) => r.url && r.url.trim()
        ),
        rawText: chapterForm.rawText || '',
      };

      if (chapterForm.id) {
        await apiFetch(
          `/books/admin/${selectedBook.id}/chapters/${chapterForm.id}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        );
        showNotice(
          'success',
          `Chapter ${formatChapterNum(payload.number)} updated successfully!`
        );
      } else {
        await apiFetch(`/books/admin/${selectedBook.id}/chapters`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice(
          'success',
          `Chapter ${formatChapterNum(payload.number)} added to "${selectedBook.title}"!`
        );
      }

      setShowChapterForm(false);
      setChapterForm(emptyChapterForm);
      await openManageChapters(selectedBook.id);
      await loadBooksData();
    } catch (err) {
      showNotice('error', err.message || 'Failed to save chapter.');
    } finally {
      setSavingChapter(false);
    }
  };

  const handleDeleteChapter = async (chapterId) => {
    if (!selectedBook?.id) return;
    try {
      await apiFetch(`/books/admin/${selectedBook.id}/chapters/${chapterId}`, {
        method: 'DELETE',
      });
      setConfirmDeleteChapterId('');
      showNotice('success', 'Chapter deleted.');
      await openManageChapters(selectedBook.id);
      await loadBooksData();
    } catch (err) {
      showNotice('error', err.message || 'Failed to delete chapter.');
    }
  };

  const handleMoveChapter = async (index, direction) => {
    if (!selectedBook?.id) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= bookChapters.length) return;

    const updated = [...bookChapters];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    setBookChapters(updated);

    setReorderingChapters(true);
    try {
      await apiFetch(`/books/admin/${selectedBook.id}/chapters/reorder`, {
        method: 'PATCH',
        body: JSON.stringify({
          orderedChapterIds: updated.map((c) => c.id),
        }),
      });
      showNotice('success', 'Chapter order saved!');
      await openManageChapters(selectedBook.id);
    } catch (err) {
      showNotice('error', err.message || 'Failed to reorder chapters.');
      await openManageChapters(selectedBook.id);
    } finally {
      setReorderingChapters(false);
    }
  };

  const handleAnalyzeChapter = async (chapterId, force = false) => {
    if (!selectedBook?.id) return;
    setAnalyzingChapterId(chapterId);
    try {
      const res = await apiFetch(
        `/books/admin/${selectedBook.id}/chapters/${chapterId}/analyze`,
        {
          method: 'POST',
          body: JSON.stringify({ force }),
        }
      );
      showNotice('success', res.message || 'AI Analysis generated!');
      await openManageChapters(selectedBook.id);
      await loadBooksData();
    } catch (err) {
      showNotice('error', err.message || 'AI analysis failed.');
    } finally {
      setAnalyzingChapterId('');
    }
  };

  const openAiReviewModal = (ch) => {
    setReviewModal({
      chapterId: ch.id,
      number: ch.number,
      title: ch.title || '',
      overview: ch.overview || ch.aiAnalysis?.overview || '',
      rawText: ch.rawText || '',
      isAnalysisPublished: Boolean(ch.isAnalysisPublished),
      aiAnalysisJson: JSON.stringify(ch.aiAnalysis || {}, null, 2),
    });
  };

  const handleSaveAiReview = async (approve) => {
    if (!selectedBook?.id || !reviewModal) return;
    let parsedAi = null;
    try {
      parsedAi = reviewModal.aiAnalysisJson.trim()
        ? JSON.parse(reviewModal.aiAnalysisJson)
        : null;
    } catch {
      showNotice(
        'error',
        'AI Analysis JSON has a syntax error. Please check quotes/commas.'
      );
      return;
    }

    setSavingReview(true);
    try {
      await apiFetch(
        `/books/admin/${selectedBook.id}/chapters/${reviewModal.chapterId}/analysis`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: reviewModal.title,
            overview: reviewModal.overview,
            rawText: reviewModal.rawText,
            aiAnalysis: parsedAi,
            approve,
            isAnalysisPublished: approve ? true : reviewModal.isAnalysisPublished,
          }),
        }
      );
      showNotice(
        'success',
        approve
          ? 'Chapter AI Study Material approved & published to Students!'
          : 'Chapter AI draft saved.'
      );
      setReviewModal(null);
      await openManageChapters(selectedBook.id);
      await loadBooksData();
    } catch (err) {
      showNotice('error', err.message || 'Failed to save chapter review.');
    } finally {
      setSavingReview(false);
    }
  };

  // Video & Resource Array Helpers for Chapter Form
  const addVideoRow = () => {
    setChapterForm((prev) => ({
      ...prev,
      videoLinks: [...prev.videoLinks, { title: '', url: '', duration: '' }],
    }));
  };

  const updateVideoRow = (idx, field, value) => {
    setChapterForm((prev) => ({
      ...prev,
      videoLinks: prev.videoLinks.map((v, i) =>
        i === idx ? { ...v, [field]: value } : v
      ),
    }));
  };

  const removeVideoRow = (idx) => {
    setChapterForm((prev) => ({
      ...prev,
      videoLinks: prev.videoLinks.filter((_, i) => i !== idx),
    }));
  };

  const addResourceRow = () => {
    setChapterForm((prev) => ({
      ...prev,
      resources: [...prev.resources, { title: '', type: 'PDF', url: '' }],
    }));
  };

  const updateResourceRow = (idx, field, value) => {
    setChapterForm((prev) => ({
      ...prev,
      resources: prev.resources.map((r, i) =>
        i === idx ? { ...r, [field]: value } : r
      ),
    }));
  };

  const removeResourceRow = (idx) => {
    setChapterForm((prev) => ({
      ...prev,
      resources: prev.resources.filter((_, i) => i !== idx),
    }));
  };

  // ===== PAST PAPERS / AI PAPERS / STUDENTS HANDLERS (EXISTING) =====
  const handleUploadPaper = async (e) => {
    e.preventDefault();
    if (!paperFile) {
      showNotice('error', 'Select a PDF or image file first.');
      return;
    }
    setUploadingPaper(true);
    try {
      const fd = new FormData();
      fd.append('file', paperFile);
      Object.entries(paperForm).forEach(([k, v]) => fd.append(k, String(v)));
      await apiFetch('/admin/past-papers', { method: 'POST', body: fd });
      showNotice(
        'success',
        `Past paper (${paperForm.examYear}) uploaded & analyzed automatically by AI!`
      );
      setPaperFile(null);
      setPaperForm((p) => ({ ...p, title: '' }));
      await loadAll();
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setUploadingPaper(false);
    }
  };

  const handleDeletePaper = async (id) => {
    try {
      await apiFetch(`/admin/past-papers/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      showNotice('error', err.message);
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
      showNotice(
        'success',
        'Syllabus-grounded AI Paper generated! Review below and click Publish to Student Portal.'
      );
    } catch (err) {
      showNotice('error', err.message);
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
      showNotice('success', 'Paper published! Now visible on Student Dashboard.');
      setDraftPaper(null);
      setDraftValidation(null);
      await loadAll();
    } catch (err) {
      showNotice('error', err.message);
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
      showNotice('error', err.message);
    }
  };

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

      {/* SIDEBAR */}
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

      {/* MAIN AREA */}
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
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 ${
                notice.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                onClick={() => setNotice({ type: '', text: '' })}
                className="shrink-0 opacity-70 hover:opacity-100"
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

              {/* TAB 2: UPGRADED BOOKS & CHAPTER-WISE CONTENT MANAGEMENT SYSTEM */}
              {activeTab === 'books' && (
                <div className="space-y-6">
                  {/* TOP ROW: ADD / EDIT BOOK + ORGANIZED BOOKS LIBRARY */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    {/* LEFT: ADD / EDIT BOOK FORM */}
                    <Card className="p-6 space-y-4 xl:col-span-5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-indigo-600" />
                          {bookForm.id ? 'Edit Book Details' : 'Add New or Old Book'}
                        </h2>
                        {bookForm.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setBookForm(emptyBookForm);
                              setPdfUploadProgress(0);
                            }}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>

                      <form onSubmit={handleSaveBook} className="space-y-3.5">
                        {/* New Book vs Old Book Toggle */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                            Book Edition Type *
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { val: 'NEW', label: 'New Book (Latest Syllabus)' },
                              { val: 'OLD', label: 'Old Book (Previous Edition)' },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() =>
                                  setBookForm((prev) => ({
                                    ...prev,
                                    bookType: opt.val,
                                  }))
                                }
                                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                                  bookForm.bookType === opt.val
                                    ? opt.val === 'NEW'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Book Title */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Book Title *
                          </label>
                          <input
                            type="text"
                            value={bookForm.title}
                            onChange={(e) =>
                              setBookForm({ ...bookForm, title: e.target.value })
                            }
                            placeholder="e.g. Computer Science Class 9 (New Course)"
                            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            required
                          />
                        </div>

                        {/* Class & Subject */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Class *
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
                              {(booksMeta.classes || []).map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Subject *
                            </label>
                            <select
                              value={bookForm.subjectId}
                              onChange={(e) =>
                                setBookForm({
                                  ...bookForm,
                                  subjectId: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                              required
                              disabled={!bookForm.classId}
                            >
                              <option value="">Select Subject</option>
                              {subjectsForBookClass.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Board, Semester, Academic Year */}
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Board
                            </label>
                            <input
                              type="text"
                              value={bookForm.board}
                              onChange={(e) =>
                                setBookForm({ ...bookForm, board: e.target.value })
                              }
                              placeholder="PTB / FBISE"
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Semester / Part
                            </label>
                            <input
                              type="text"
                              value={bookForm.semester}
                              onChange={(e) =>
                                setBookForm({
                                  ...bookForm,
                                  semester: e.target.value,
                                })
                              }
                              placeholder="Annual / Sem 1"
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Academic Year
                            </label>
                            <input
                              type="text"
                              value={bookForm.academicYear}
                              onChange={(e) =>
                                setBookForm({
                                  ...bookForm,
                                  academicYear: e.target.value,
                                })
                              }
                              placeholder="2025-2026"
                              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                            />
                          </div>
                        </div>

                        {/* Description */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Description (Optional)
                          </label>
                          <textarea
                            rows={2}
                            value={bookForm.description}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                description: e.target.value,
                              })
                            }
                            placeholder="Short overview of this textbook, syllabus coverage, or edition notes..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        {/* Cover Image URL + Direct Upload */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                              Book Cover Image (Optional)
                            </label>
                            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-indigo-600">
                              <Upload className="w-3 h-3" />
                              {uploadingCover ? 'Uploading...' : 'Upload Image'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingCover}
                                onChange={(e) =>
                                  handleBookCoverUpload(e.target.files?.[0])
                                }
                              />
                            </label>
                          </div>
                          <input
                            type="url"
                            value={bookForm.coverImageUrl}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                coverImageUrl: e.target.value,
                              })
                            }
                            placeholder="Or paste cover image URL (https://...)"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          {bookForm.coverImageUrl && (
                            <div className="flex items-center gap-3 pt-1">
                              <img
                                src={bookForm.coverImageUrl}
                                alt="Book cover preview"
                                className="w-12 h-16 object-cover rounded-lg border border-slate-200"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setBookForm((p) => ({
                                    ...p,
                                    coverImageUrl: '',
                                  }))
                                }
                                className="text-[11px] font-semibold text-rose-600 hover:underline"
                              >
                                Remove Cover
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Book PDF Direct Upload OR External Link */}
                        <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-indigo-600" />
                              Complete Book PDF (Upload or Download Link)
                            </label>
                            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-[11px] font-semibold text-white">
                              <Upload className="w-3 h-3" />
                              {uploadingBookPdf ? 'Uploading...' : 'Upload PDF'}
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                className="hidden"
                                disabled={uploadingBookPdf}
                                onChange={(e) =>
                                  handleBookPdfUpload(e.target.files?.[0])
                                }
                              />
                            </label>
                          </div>

                          {uploadingBookPdf && (
                            <div className="space-y-1">
                              <div className="h-2 w-full bg-indigo-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-indigo-600 transition-all"
                                  style={{ width: `${pdfUploadProgress}%` }}
                                />
                              </div>
                              <p className="text-[11px] font-semibold text-indigo-700">
                                Uploading PDF... {pdfUploadProgress}%
                              </p>
                            </div>
                          )}

                          <input
                            type="url"
                            value={bookForm.pdfUrl}
                            onChange={(e) =>
                              setBookForm({ ...bookForm, pdfUrl: e.target.value })
                            }
                            placeholder="https://... (Auto-filled after upload or paste Drive/PDF URL)"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>

                        {/* Complete Book YouTube Playlist Option */}
                        <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200 space-y-2">
                          <label className="text-[11px] font-semibold text-rose-800 flex items-center gap-1.5">
                            <YoutubeIcon className="w-3.5 h-3.5 text-rose-600" />
                            Full Book YouTube Playlist (Optional)
                          </label>
                          <input
                            type="url"
                            value={bookForm.fullPlaylistUrl}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                fullPlaylistUrl: e.target.value,
                              })
                            }
                            placeholder="https://www.youtube.com/playlist?list=..."
                            className="w-full px-3 py-2 bg-white border border-rose-200 rounded-lg text-xs"
                          />
                          <input
                            type="text"
                            value={bookForm.fullPlaylistTitle}
                            onChange={(e) =>
                              setBookForm({
                                ...bookForm,
                                fullPlaylistTitle: e.target.value,
                              })
                            }
                            placeholder="Playlist Title (e.g. Complete Book Video Lectures)"
                            className="w-full px-3 py-2 bg-white border border-rose-200 rounded-lg text-xs"
                          />
                          <p className="text-[10px] text-rose-700">
                            You can attach a complete book playlist, individual chapter videos, or both together!
                          </p>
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
                            className="rounded border-slate-300"
                          />
                          Published (Visible to Students in Books Portal)
                        </label>

                        <button
                          type="submit"
                          disabled={savingBook || uploadingBookPdf || uploadingCover}
                          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                        >
                          {savingBook
                            ? 'Saving Book...'
                            : bookForm.id
                            ? 'Update Book'
                            : 'Save Book to Library'}
                        </button>
                      </form>
                    </Card>

                    {/* RIGHT: BOOKS CATALOG WITH FILTERS & MANAGE CHAPTERS */}
                    <Card className="p-6 space-y-4 xl:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-base text-slate-900">
                            Uploaded Books Library ({filteredBooks.length})
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            Organize New &amp; Old books and click &quot;Manage Chapters&quot; inside any book.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={loadBooksData}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${booksLoading ? 'animate-spin' : ''}`}
                          />
                          Refresh
                        </button>
                      </div>

                      {/* Filters Bar */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <div className="relative col-span-2 sm:col-span-3">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={bookFilters.search}
                            onChange={(e) =>
                              setBookFilters({
                                ...bookFilters,
                                search: e.target.value,
                              })
                            }
                            placeholder="Search books by title, subject, board..."
                            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                          />
                        </div>

                        <select
                          value={bookFilters.classId}
                          onChange={(e) =>
                            setBookFilters({
                              ...bookFilters,
                              classId: e.target.value,
                              subjectId: '',
                            })
                          }
                          className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="">All Classes</option>
                          {(booksMeta.classes || []).map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>

                        <select
                          value={bookFilters.subjectId}
                          onChange={(e) =>
                            setBookFilters({
                              ...bookFilters,
                              subjectId: e.target.value,
                            })
                          }
                          className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="">All Subjects</option>
                          {subjectsForBookFilterClass.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>

                        <select
                          value={bookFilters.bookType}
                          onChange={(e) =>
                            setBookFilters({
                              ...bookFilters,
                              bookType: e.target.value,
                            })
                          }
                          className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="">All Books (New &amp; Old)</option>
                          <option value="NEW">New Books Only</option>
                          <option value="OLD">Old Books Only</option>
                        </select>

                        <select
                          value={bookFilters.semester}
                          onChange={(e) =>
                            setBookFilters({
                              ...bookFilters,
                              semester: e.target.value,
                            })
                          }
                          className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="">All Semesters / Parts</option>
                          {uniqueSemesters.map((sem) => (
                            <option key={sem} value={sem}>
                              {sem}
                            </option>
                          ))}
                        </select>

                        <select
                          value={bookFilters.academicYear}
                          onChange={(e) =>
                            setBookFilters({
                              ...bookFilters,
                              academicYear: e.target.value,
                            })
                          }
                          className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <option value="">All Academic Years</option>
                          {uniqueAcademicYears.map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>

                        {(bookFilters.search ||
                          bookFilters.classId ||
                          bookFilters.subjectId ||
                          bookFilters.bookType ||
                          bookFilters.semester ||
                          bookFilters.academicYear) && (
                          <button
                            type="button"
                            onClick={() =>
                              setBookFilters({
                                search: '',
                                classId: '',
                                subjectId: '',
                                bookType: '',
                                semester: '',
                                academicYear: '',
                              })
                            }
                            className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Reset Filters
                          </button>
                        )}
                      </div>

                      {/* Books List */}
                      <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
                        {filteredBooks.length === 0 ? (
                          <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
                            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-slate-600">
                              No books match your filters yet.
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Add a new or old book using the form on the left.
                            </p>
                          </div>
                        ) : (
                          filteredBooks.map((book) => {
                            const isSelected = selectedBook?.id === book.id;
                            return (
                              <div
                                key={book.id}
                                className={`p-4 rounded-2xl border transition-all ${
                                  isSelected
                                    ? 'bg-indigo-50/70 border-indigo-400 shadow-sm'
                                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-start gap-3.5">
                                  {/* Cover Thumbnail */}
                                  {book.coverImageUrl ? (
                                    <img
                                      src={book.coverImageUrl}
                                      alt={book.title}
                                      className="w-14 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex flex-col items-center justify-center shrink-0">
                                      <BookMarked className="w-5 h-5" />
                                      <span className="text-[9px] font-bold mt-1 uppercase">
                                        {book.bookType || 'NEW'}
                                      </span>
                                    </div>
                                  )}

                                  {/* Info */}
                                  <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                          book.bookType === 'OLD'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-emerald-100 text-emerald-800'
                                        }`}
                                      >
                                        {book.bookType === 'OLD'
                                          ? 'Old Book'
                                          : 'New Book'}
                                      </span>
                                      <Badge variant="primary">
                                        {book.className} • {book.subjectName}
                                      </Badge>
                                      {book.board && (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[10px] font-semibold">
                                          {book.board}
                                        </span>
                                      )}
                                      {book.semester && (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[10px] font-semibold">
                                          {book.semester}
                                        </span>
                                      )}
                                      {book.academicYear && (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[10px] font-semibold">
                                          {book.academicYear}
                                        </span>
                                      )}
                                      {!book.isPublished && (
                                        <Badge variant="warning">Hidden</Badge>
                                      )}
                                    </div>

                                    <h3 className="font-bold text-sm text-slate-900 leading-snug">
                                      {book.title}
                                    </h3>

                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                                      <span className="font-semibold text-indigo-700">
                                        {book.totalChapters || 0} Chapters
                                      </span>
                                      {book.approvedChapters > 0 && (
                                        <span className="text-emerald-700 font-semibold">
                                          {book.approvedChapters} AI Approved
                                        </span>
                                      )}
                                      {book.fullPlaylistUrl && (
                                        <a
                                          href={book.fullPlaylistUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-rose-600 font-semibold hover:underline"
                                        >
                                          <YoutubeIcon className="w-3.5 h-3.5" />
                                          Full Playlist
                                        </a>
                                      )}
                                      {book.pdfUrl && (
                                        <a
                                          href={book.pdfUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
                                        >
                                          Book PDF
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>

                                    {/* Actions Row */}
                                    <div className="flex flex-wrap items-center gap-2 pt-2">
                                      <button
                                        type="button"
                                        onClick={() => openManageChapters(book.id)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold"
                                      >
                                        <FolderOpen className="w-3.5 h-3.5" />
                                        Manage Chapters
                                      </button>

                                      {book.pdfUrl && (
                                        <button
                                          type="button"
                                          disabled={extractingBookId === book.id}
                                          onClick={() =>
                                            handleExtractChapters(book)
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold disabled:opacity-50"
                                        >
                                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                                          {extractingBookId === book.id
                                            ? 'Extracting...'
                                            : 'Extract PDF'}
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => handleEditBook(book)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        Edit
                                      </button>

                                      {confirmDeleteBookId === book.id ? (
                                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                                          <span className="text-[10px] font-bold text-rose-700">
                                            Delete?
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteBook(book.id)
                                            }
                                            className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-bold"
                                          >
                                            Yes
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setConfirmDeleteBookId('')
                                            }
                                            className="px-2 py-0.5 rounded-lg bg-white text-slate-600 text-[10px] font-semibold"
                                          >
                                            No
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setConfirmDeleteBookId(book.id)
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-[11px] font-semibold"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </Card>
                  </div>

                  {/* BOTTOM FULL-WIDTH PANEL: CHAPTER-WISE MANAGEMENT FOR SELECTED BOOK */}
                  {selectedBook && (
                    <Card className="p-6 space-y-5 border-2 border-indigo-200">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary">Manage Chapters</Badge>
                            <span className="text-xs font-semibold text-slate-500">
                              {selectedBook.className} • {selectedBook.subjectName}
                            </span>
                            {selectedBook.board && (
                              <span className="text-xs text-slate-400">
                                ({selectedBook.board})
                              </span>
                            )}
                          </div>
                          <h2 className="font-bold text-lg text-slate-900 mt-1">
                            {selectedBook.title}
                          </h2>
                          {selectedBook.fullPlaylistUrl && (
                            <a
                              href={selectedBook.fullPlaylistUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline mt-1"
                            >
                              <YoutubeIcon className="w-4 h-4" />
                              Full Book Playlist:{' '}
                              {selectedBook.fullPlaylistTitle ||
                                'Watch Complete Playlist'}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={openNewChapterForm}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                          >
                            <Plus className="w-4 h-4" />
                            Add New Chapter
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBook(null);
                              setBookChapters([]);
                              setShowChapterForm(false);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-600"
                          >
                            <X className="w-4 h-4" />
                            Close
                          </button>
                        </div>
                      </div>

                      {/* ADD / EDIT CHAPTER FORM */}
                      {showChapterForm && (
                        <form
                          onSubmit={handleSaveChapter}
                          className="p-5 rounded-2xl bg-slate-50 border border-indigo-200 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-sm text-slate-900">
                              {chapterForm.id
                                ? `Edit Chapter ${formatChapterNum(chapterForm.number)}`
                                : 'Add Individual Chapter & Study Resources'}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setShowChapterForm(false)}
                              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Chapter # *
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={chapterForm.number}
                                onChange={(e) =>
                                  setChapterForm({
                                    ...chapterForm,
                                    number: Number(e.target.value),
                                  })
                                }
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                                required
                              />
                            </div>
                            <div className="sm:col-span-7">
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Chapter Title *
                              </label>
                              <input
                                type="text"
                                value={chapterForm.title}
                                onChange={(e) =>
                                  setChapterForm({
                                    ...chapterForm,
                                    title: e.target.value,
                                  })
                                }
                                placeholder="e.g. Introduction to Computer Science"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                                required
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Page Range (Optional)
                              </label>
                              <input
                                type="text"
                                value={chapterForm.pageRange}
                                onChange={(e) =>
                                  setChapterForm({
                                    ...chapterForm,
                                    pageRange: e.target.value,
                                  })
                                }
                                placeholder="e.g. Pages 1 - 24"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Chapter Description (Optional)
                            </label>
                            <textarea
                              rows={2}
                              value={chapterForm.description}
                              onChange={(e) =>
                                setChapterForm({
                                  ...chapterForm,
                                  description: e.target.value,
                                })
                              }
                              placeholder="Key learning goals or topics covered in this chapter..."
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                            />
                          </div>

                          {/* Chapter PDF & Notes Links */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-[11px] font-semibold text-slate-700">
                                  Chapter PDF Link
                                </label>
                                <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-bold hover:bg-indigo-100">
                                  <Upload className="w-3 h-3" />
                                  {uploadingChapterPdf
                                    ? `${chapterPdfProgress}%`
                                    : 'Upload PDF'}
                                  <input
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    className="hidden"
                                    disabled={uploadingChapterPdf}
                                    onChange={(e) =>
                                      handleChapterPdfUpload(e.target.files?.[0])
                                    }
                                  />
                                </label>
                              </div>
                              <input
                                type="url"
                                value={chapterForm.pdfUrl}
                                onChange={(e) =>
                                  setChapterForm({
                                    ...chapterForm,
                                    pdfUrl: e.target.value,
                                  })
                                }
                                placeholder="https://... (Chapter PDF link)"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                              />
                            </div>

                            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                              <label className="block text-[11px] font-semibold text-slate-700">
                                Chapter Notes Link (Optional)
                              </label>
                              <input
                                type="url"
                                value={chapterForm.notesUrl}
                                onChange={(e) =>
                                  setChapterForm({
                                    ...chapterForm,
                                    notesUrl: e.target.value,
                                  })
                                }
                                placeholder="https://... (PDF / Google Drive Notes link)"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                              />
                            </div>
                          </div>

                          {/* Multiple YouTube Video Links */}
                          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <YoutubeIcon className="w-4 h-4 text-rose-600" />
                                Chapter YouTube Videos (Add 1 or Multiple)
                              </label>
                              <button
                                type="button"
                                onClick={addVideoRow}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Video Link
                              </button>
                            </div>

                            {chapterForm.videoLinks.length === 0 ? (
                              <p className="text-[11px] text-slate-400">
                                No chapter videos added. Click &quot;Add Video Link&quot; to attach YouTube lectures.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {chapterForm.videoLinks.map((vid, idx) => (
                                  <div
                                    key={idx}
                                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                  >
                                    <input
                                      type="text"
                                      value={vid.title}
                                      onChange={(e) =>
                                        updateVideoRow(
                                          idx,
                                          'title',
                                          e.target.value
                                        )
                                      }
                                      placeholder={`Part ${idx + 1} Title (e.g. Lecture 1)`}
                                      className="sm:col-span-4 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                    />
                                    <input
                                      type="url"
                                      value={vid.url}
                                      onChange={(e) =>
                                        updateVideoRow(idx, 'url', e.target.value)
                                      }
                                      placeholder="https://www.youtube.com/watch?v=..."
                                      className="sm:col-span-5 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                    />
                                    <input
                                      type="text"
                                      value={vid.duration}
                                      onChange={(e) =>
                                        updateVideoRow(
                                          idx,
                                          'duration',
                                          e.target.value
                                        )
                                      }
                                      placeholder="25:00"
                                      className="sm:col-span-2 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeVideoRow(idx)}
                                      className="sm:col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg flex justify-center"
                                      title="Remove video"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Additional Study Resources */}
                          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <Link2 className="w-4 h-4 text-indigo-600" />
                                Additional Study Resources (Slides, Worksheets, Links)
                              </label>
                              <button
                                type="button"
                                onClick={addResourceRow}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Resource
                              </button>
                            </div>

                            {chapterForm.resources.length === 0 ? (
                              <p className="text-[11px] text-slate-400">
                                Optional: Add extra PDFs, worksheets, presentation slides, or helpful study links.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {chapterForm.resources.map((res, idx) => (
                                  <div
                                    key={idx}
                                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                  >
                                    <input
                                      type="text"
                                      value={res.title}
                                      onChange={(e) =>
                                        updateResourceRow(
                                          idx,
                                          'title',
                                          e.target.value
                                        )
                                      }
                                      placeholder="Resource Title (e.g. Solved Exercise)"
                                      className="sm:col-span-4 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                    />
                                    <select
                                      value={res.type}
                                      onChange={(e) =>
                                        updateResourceRow(
                                          idx,
                                          'type',
                                          e.target.value
                                        )
                                      }
                                      className="sm:col-span-2 px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                                    >
                                      <option value="PDF">PDF</option>
                                      <option value="NOTES">Notes</option>
                                      <option value="SLIDES">Slides</option>
                                      <option value="WORKSHEET">Worksheet</option>
                                      <option value="LINK">Link</option>
                                    </select>
                                    <input
                                      type="url"
                                      value={res.url}
                                      onChange={(e) =>
                                        updateResourceRow(
                                          idx,
                                          'url',
                                          e.target.value
                                        )
                                      }
                                      placeholder="https://..."
                                      className="sm:col-span-5 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeResourceRow(idx)}
                                      className="sm:col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg flex justify-center"
                                      title="Remove resource"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Optional Raw Chapter Text for AI */}
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Chapter Raw Text for AI Study Guide (Optional)
                            </label>
                            <textarea
                              rows={2}
                              value={chapterForm.rawText}
                              onChange={(e) =>
                                setChapterForm({
                                  ...chapterForm,
                                  rawText: e.target.value,
                                })
                              }
                              placeholder="Optional textbook content snippet to improve AI-generated MCQs and summaries..."
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              disabled={savingChapter || uploadingChapterPdf}
                              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
                            >
                              {savingChapter
                                ? 'Saving Chapter...'
                                : chapterForm.id
                                ? 'Update Chapter'
                                : 'Save Chapter'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowChapterForm(false)}
                              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {/* CHAPTER ACCORDION LIST */}
                      {chaptersLoading ? (
                        <div className="py-10 text-center text-xs text-slate-500">
                          Loading chapters...
                        </div>
                      ) : bookChapters.length === 0 ? (
                        <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
                          <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-bold text-slate-700">
                            No chapters added to this book yet
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Click &quot;Add New Chapter&quot; above to create Chapter 01, Chapter 02, and attach videos, PDFs, notes, or resources.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                            <span>
                              Total Chapters: <strong>{bookChapters.length}</strong> (Use arrows to reorder chapters)
                            </span>
                            {reorderingChapters && (
                              <span className="text-indigo-600 font-semibold">
                                Saving new order...
                              </span>
                            )}
                          </div>

                          {bookChapters.map((ch, idx) => {
                            const isOpen = expandedChapterId === ch.id;
                            const videos = Array.isArray(ch.videoLinks)
                              ? ch.videoLinks
                              : [];
                            const resources = Array.isArray(ch.resources)
                              ? ch.resources
                              : [];
                            const hasAnyResource =
                              videos.length > 0 ||
                              Boolean(ch.pdfUrl) ||
                              Boolean(ch.notesUrl) ||
                              resources.length > 0;

                            return (
                              <div
                                key={ch.id}
                                className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                              >
                                {/* Accordion Row Header */}
                                <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-slate-50/70">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedChapterId(isOpen ? '' : ch.id)
                                    }
                                    className="flex items-center gap-3 text-left flex-1 min-w-0"
                                  >
                                    <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                      {formatChapterNum(ch.number)}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="font-bold text-sm text-slate-900 truncate">
                                        Chapter {formatChapterNum(ch.number)} –{' '}
                                        {ch.title}
                                      </p>
                                      <div className="flex flex-wrap items-center gap-2 mt-1">
                                        {videos.length > 0 && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                                            <YoutubeIcon className="w-3 h-3" />
                                            {videos.length}{' '}
                                            {videos.length === 1
                                              ? 'Video'
                                              : 'Videos'}
                                          </span>
                                        )}
                                        {ch.pdfUrl && (
                                          <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                                            PDF
                                          </span>
                                        )}
                                        {ch.notesUrl && (
                                          <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-700 text-[10px] font-bold">
                                            Notes
                                          </span>
                                        )}
                                        {resources.length > 0 && (
                                          <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 text-[10px] font-bold">
                                            +{resources.length} Resources
                                          </span>
                                        )}
                                        {ch.isAnalysisPublished ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                            <CheckCircle2 className="w-3 h-3" />
                                            AI Approved
                                          </span>
                                        ) : ch.analysisStatus === 'DRAFT' ? (
                                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 text-[10px] font-bold">
                                            AI Draft
                                          </span>
                                        ) : null}
                                      </div>
                                    </div>
                                  </button>

                                  {/* Row Actions */}
                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={idx === 0 || reorderingChapters}
                                      onClick={() => handleMoveChapter(idx, -1)}
                                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30"
                                      title="Move chapter up"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        idx === bookChapters.length - 1 ||
                                        reorderingChapters
                                      }
                                      onClick={() => handleMoveChapter(idx, 1)}
                                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30"
                                      title="Move chapter down"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      disabled={analyzingChapterId === ch.id}
                                      onClick={() =>
                                        handleAnalyzeChapter(
                                          ch.id,
                                          Boolean(ch.aiAnalysis)
                                        )
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 text-[11px] font-semibold disabled:opacity-50"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      {analyzingChapterId === ch.id
                                        ? 'AI Working...'
                                        : ch.aiAnalysis
                                        ? 'Re-Analyze'
                                        : 'AI Analyze'}
                                    </button>

                                    {ch.aiAnalysis && (
                                      <button
                                        type="button"
                                        onClick={() => openAiReviewModal(ch)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-semibold"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Review AI
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => openEditChapterForm(ch)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      Edit
                                    </button>

                                    {confirmDeleteChapterId === ch.id ? (
                                      <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleDeleteChapter(ch.id)
                                          }
                                          className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setConfirmDeleteChapterId('')
                                          }
                                          className="px-1.5 py-0.5 text-slate-600 text-[10px] font-semibold"
                                        >
                                          No
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDeleteChapterId(ch.id)
                                        }
                                        className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
                                        title="Delete chapter"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedChapterId(isOpen ? '' : ch.id)
                                      }
                                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                                    >
                                      {isOpen ? (
                                        <ChevronUp className="w-4 h-4" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4" />
                                      )}
                                    </button>
                                  </div>
                                </div>

                                {/* Expanded Chapter Content Preview */}
                                {isOpen && (
                                  <div className="p-4 border-t border-slate-200 bg-white space-y-3 text-xs">
                                    {(ch.description || ch.overview) && (
                                      <p className="text-slate-600 leading-relaxed">
                                        {ch.description || ch.overview}
                                      </p>
                                    )}

                                    {!hasAnyResource ? (
                                      <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 flex items-center justify-between gap-2">
                                        <span>
                                          No videos, PDFs, notes, or additional resources attached to this chapter yet.
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => openEditChapterForm(ch)}
                                          className="text-indigo-600 font-bold hover:underline shrink-0"
                                        >
                                          + Add Resources
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {/* Chapter Videos */}
                                        {videos.length > 0 && (
                                          <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 space-y-2">
                                            <p className="font-bold text-rose-800 flex items-center gap-1.5">
                                              <YoutubeIcon className="w-3.5 h-3.5" />
                                              YouTube Video Lectures ({videos.length})
                                            </p>
                                            <div className="space-y-1.5">
                                              {videos.map((v, vIdx) => (
                                                <a
                                                  key={vIdx}
                                                  href={v.url}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-rose-100 hover:border-rose-300"
                                                >
                                                  <span className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                                                    <PlayCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                                    {v.title ||
                                                      `Video Lecture ${vIdx + 1}`}
                                                  </span>
                                                  <span className="text-[10px] text-slate-500 shrink-0">
                                                    {v.duration || 'Watch'}
                                                  </span>
                                                </a>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        {/* PDF, Notes & Resources */}
                                        {(ch.pdfUrl ||
                                          ch.notesUrl ||
                                          resources.length > 0) && (
                                          <div className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100 space-y-2">
                                            <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                                              <FileText className="w-3.5 h-3.5" />
                                              PDFs, Notes &amp; Study Files
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                              {ch.pdfUrl && (
                                                <a
                                                  href={ch.pdfUrl}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                                                >
                                                  Chapter PDF
                                                  <ExternalLink className="w-3 h-3" />
                                                </a>
                                              )}
                                              {ch.notesUrl && (
                                                <a
                                                  href={ch.notesUrl}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold hover:bg-sky-700"
                                                >
                                                  Chapter Notes
                                                  <ExternalLink className="w-3 h-3" />
                                                </a>
                                              )}
                                              {resources.map((r, rIdx) => (
                                                <a
                                                  key={rIdx}
                                                  href={r.url}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold hover:border-indigo-300"
                                                >
                                                  <span className="text-[10px] uppercase text-indigo-600 font-bold">
                                                    [{r.type || 'LINK'}]
                                                  </span>
                                                  {r.title ||
                                                    `Resource ${rIdx + 1}`}
                                                  <ExternalLink className="w-3 h-3" />
                                                </a>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 3: RECORDED LECTURES (YOUTUBE PLAYLISTS) */}
              {activeTab === 'lectures' && <AdminPlaylistsManager />}

              {/* TAB 4: PAST PAPERS (3-YEAR ARCHIVE + AUTO AI ANALYSIS) */}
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
                            <p className="font-bold text-slate-900">{p.title}</p>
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

              {/* TAB 5: AI PAPER GENERATOR */}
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

      {/* AI CHAPTER REVIEW & APPROVE MODAL */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Review &amp; Approve AI Study Material — Chapter{' '}
                  {formatChapterNum(reviewModal.number)}
                </h3>
                <p className="text-xs text-slate-500">
                  Approve karne ke baad Students ko AI Summary, Q&amp;A aur Practice MCQs dikh jayenge.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Chapter Title
                </label>
                <input
                  type="text"
                  value={reviewModal.title}
                  onChange={(e) =>
                    setReviewModal({ ...reviewModal, title: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Chapter Overview
                </label>
                <textarea
                  rows={2}
                  value={reviewModal.overview}
                  onChange={(e) =>
                    setReviewModal({ ...reviewModal, overview: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  AI Generated Content (Editable JSON)
                </label>
                <textarea
                  rows={12}
                  value={reviewModal.aiAnalysisJson}
                  onChange={(e) =>
                    setReviewModal({
                      ...reviewModal,
                      aiAnalysisJson: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-950 text-emerald-300 font-mono text-[11px] rounded-xl"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingReview}
                onClick={() => handleSaveAiReview(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold disabled:opacity-50"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={savingReview}
                onClick={() => handleSaveAiReview(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {savingReview ? 'Saving...' : 'Approve & Publish to Students'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}