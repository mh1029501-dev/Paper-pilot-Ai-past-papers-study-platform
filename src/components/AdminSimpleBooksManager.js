'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  BookOpen,
  Upload,
  Trash2,
  Edit3,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Sliders,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { apiFetch, uploadFileDirectToCloudinary } from '@/lib/apiclient';
import { Card, Badge, ProgressBar, Modal } from '@/components/ui/uikit';

const STATUS_BADGES = {
  UPLOADED: { label: 'Uploaded (Not Synced)', variant: 'neutral' },
  PROCESSING: { label: 'Processing...', variant: 'warning' },
  EXTRACTING_PAGES: { label: 'Extracting Pages...', variant: 'warning' },
  DETECTING_CHAPTERS: { label: 'Syncing Chapters...', variant: 'warning' },
  EXTRACTING_TOPICS: { label: 'Chapters Synced (Ready to Index)', variant: 'warning' },
  GENERATING_EMBEDDINGS: { label: 'Deep Indexing & Embeddings...', variant: 'warning' },
  COMPLETED: { label: 'AI Synced & Ready', variant: 'success' },
  FAILED: { label: 'Processing Failed', variant: 'danger' },
};

export default function AdminSimpleBooksManager() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [books, setBooks] = useState([]);
  const [bookStatuses, setBookStatuses] = useState({});
  const [classFilter, setClassFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Upload / Edit Form State
  const [editingId, setEditingId] = useState(null);
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [edition, setEdition] = useState('');
  const [description, setDescription] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);

  // AI Sync & Deep Processing State
  const [processingBookId, setProcessingBookId] = useState(null);
  const [syncingOnlyBookId, setSyncingOnlyBookId] = useState(null);
  const [liveProcessText, setLiveProcessText] = useState('');
  const [liveProcessPct, setLiveProcessPct] = useState(0);

  // Chapter Page-Range Editor Modal
  const [chaptersModalBook, setChaptersModalBook] = useState(null);
  const [modalChapters, setModalChapters] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [savingChapterId, setSavingChapterId] = useState(null);
  const [reExtractingChapterId, setReExtractingChapterId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [metaRes, booksRes] = await Promise.all([
        apiFetch('/books/meta'),
        apiFetch('/books/admin'),
      ]);
      const clsList = metaRes.classes || [];
      setClasses(clsList);
      const bookList = booksRes.books || [];
      setBooks(bookList);

      if (!classId && clsList.length > 0) {
        setClassId(clsList[0].id);
        if (clsList[0].subjects?.length > 0) {
          setSubjectId(clsList[0].subjects[0].id);
        }
      }

      const statusEntries = await Promise.all(
        bookList.map(async (b) => {
          try {
            const st = await apiFetch(
              `/textbook-quiz/admin/books/${encodeURIComponent(b.id)}/status`,
            );
            return [b.id, st.book];
          } catch {
            return [b.id, null];
          }
        }),
      );
      const statusMap = {};
      for (const [id, st] of statusEntries) {
        if (st) statusMap[id] = st;
      }
      setBookStatuses(statusMap);
    } catch (err) {
      setError(err.message || 'Failed to load books.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentSubjects = useMemo(() => {
    const cls = classes.find((c) => c.id === classId);
    return cls?.subjects || [];
  }, [classes, classId]);

  const filteredBooks = useMemo(() => {
    if (classFilter === 'ALL') return books;
    return books.filter((b) => b.className === classFilter);
  }, [books, classFilter]);

  const handleClassChange = (newClsId) => {
    setClassId(newClsId);
    const cls = classes.find((c) => c.id === newClsId);
    setSubjectId(cls?.subjects?.[0]?.id || '');
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAuthor('');
    setEdition('');
    setDescription('');
    setPdfUrl('');
    setPdfFile(null);
    setUploadPct(0);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!classId || !subjectId || !title.trim()) {
      setError('Please select Class, Subject, and enter Book Title.');
      return;
    }

    setSaving(true);
    try {
      let finalPdfUrl = pdfUrl.trim();
      let publicId = '';
      let originalFileName = '';
      let fileSizeBytes = 0;

      if (pdfFile) {
        const uploaded = await uploadFileDirectToCloudinary(pdfFile, {
          folder: 'paperpilot/books',
          resourceType: 'raw',
          onProgress: (p) => setUploadPct(p),
        });
        finalPdfUrl = uploaded.url;
        publicId = uploaded.publicId || '';
        originalFileName = uploaded.originalFilename || pdfFile.name;
        fileSizeBytes = uploaded.bytes || pdfFile.size;
      }

      if (!finalPdfUrl) {
        throw new Error(
          'Please upload a textbook PDF file or paste a valid PDF URL.',
        );
      }

      if (editingId) {
        await apiFetch(`/books/admin/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: title.trim(),
            author: author.trim(),
            edition: edition.trim(),
            description: description.trim(),
            classId,
            subjectId,
            pdfUrl: finalPdfUrl,
            ...(publicId ? { cloudinaryPublicId: publicId } : {}),
            ...(originalFileName ? { originalFileName } : {}),
          }),
        });
        setSuccessMsg(
          'Book updated & chapters synchronized! You can click "Process with AI" anytime to deep-index topics, exercises & embeddings.',
        );
      } else {
        await apiFetch('/books/admin', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            author: author.trim(),
            edition: edition.trim(),
            description: description.trim(),
            classId,
            subjectId,
            pdfUrl: finalPdfUrl,
            cloudinaryPublicId: publicId,
            originalFileName,
            fileSizeBytes,
            isPublished: true,
          }),
        });
        setSuccessMsg(
          'Book uploaded and PDF chapters auto-synced! Click "Process with AI" on the book card to deep-index all topics, exercises, and semantic embeddings.',
        );
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save textbook.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (b) => {
    setEditingId(b.id);
    setClassId(b.classId);
    setSubjectId(b.subjectId);
    setTitle(b.title);
    setAuthor(b.author || '');
    setEdition(b.edition || '');
    setDescription(b.description || '');
    setPdfUrl(b.pdfUrl || '');
    setPdfFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteBook = async (bookId) => {
    setError('');
    try {
      await apiFetch(`/books/admin/${bookId}`, { method: 'DELETE' });
      setSuccessMsg('Book deleted successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete book.');
    }
  };

  // Quick 1-Click PDF Chapter Sync (Detaches old mismatched seeded chapters & reads real PDF TOC)
  const handleSyncChaptersOnly = async (book) => {
    setError('');
    setSuccessMsg('');
    setSyncingOnlyBookId(book.id);
    try {
      const res = await apiFetch(
        `/study-assistant/admin/books/${encodeURIComponent(book.id)}/sync`,
        { method: 'POST' },
      );
      setSuccessMsg(
        `Synced "${book.title}" — ${res.totalChapters || 0} real chapters detected across ${res.totalPages || 0} PDF pages! Books Viewer, Quiz Generator, Lectures & Study Assistant are now synchronized.`,
      );
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to sync PDF chapters.');
    } finally {
      setSyncingOnlyBookId(null);
    }
  };

  // Complete Step-by-Step AI Textbook Sync + Deep Indexing (Zero Serverless Timeouts!)
  const handleProcessBookWithAi = async (book) => {
    setError('');
    setSuccessMsg('');
    setProcessingBookId(book.id);
    setLiveProcessPct(10);
    setLiveProcessText(
      'Step 1: Reading uploaded PDF & synchronizing exact real chapters (detaching stale chapters)...',
    );

    try {
      const structRes = await apiFetch(
        `/study-assistant/admin/books/${encodeURIComponent(book.id)}/sync`,
        { method: 'POST' },
      );

      const detectedChapters = structRes.chapters || [];
      setLiveProcessPct(35);
      setLiveProcessText(
        `Synced ${detectedChapters.length} chapters across ${structRes.totalPages} pages. Deep-indexing topics, exercises & vector embeddings...`,
      );

      for (let i = 0; i < detectedChapters.length; i++) {
        const ch = detectedChapters[i];
        const pct = Math.min(
          95,
          35 +
          Math.round(((i + 1) / Math.max(1, detectedChapters.length)) * 60),
        );
        setLiveProcessText(
          `Deep Indexing Chapter ${ch.number}/${detectedChapters.length}: ${ch.title} (Topics, Exercises & Embeddings)...`,
        );
        setLiveProcessPct(pct);

        await apiFetch(
          `/study-assistant/admin/books/${encodeURIComponent(book.id)}/chapters/${encodeURIComponent(ch.id)}/index`,
          { method: 'POST' },
        );
      }

      setLiveProcessPct(100);
      setLiveProcessText(
        'Completed! Book is now 100% synced across Books Viewer, Quiz Generator, Lectures & AI Study Assistant.',
      );
      setSuccessMsg(
        `"${book.title}" processed completely (${structRes.totalPages} pages, ${detectedChapters.length} chapters with topics, exercises & embeddings)!`,
      );
      await loadData();
    } catch (err) {
      setError(
        err.message ||
        'AI textbook processing encountered an error. You can retry anytime.',
      );
      await loadData();
    } finally {
      setProcessingBookId(null);
    }
  };

  // Open Chapters & Manual Page-Range Editor Modal
  const openChaptersModal = async (book) => {
    setChaptersModalBook(book);
    setModalLoading(true);
    try {
      const res = await apiFetch(
        `/textbook-quiz/admin/books/${encodeURIComponent(book.id)}/status`,
      );
      setModalChapters(res.chapters || []);
    } catch (err) {
      setError(err.message || 'Failed to load chapter page ranges.');
    } finally {
      setModalLoading(false);
    }
  };

  const updateLocalChapterField = (chapterId, field, value) => {
    setModalChapters((prev) =>
      prev.map((ch) => (ch.id === chapterId ? { ...ch, [field]: value } : ch)),
    );
  };

  const handleSaveChapterPages = async (ch) => {
    setSavingChapterId(ch.id);
    setError('');
    try {
      await apiFetch(`/study-assistant/admin/chapters/${ch.id}/mapping`, {
        method: 'PATCH',
        body: JSON.stringify({
          number: Number(ch.number),
          title: ch.title,
          startPdfPage: Number(ch.startPdfPage),
          endPdfPage: Number(ch.endPdfPage),
          printedStartPage: Number(ch.printedStartPage),
          printedEndPage: Number(ch.printedEndPage),
        }),
      });
      setSuccessMsg(
        `Saved verified mapping for Chapter ${ch.number}: ${ch.title}`,
      );
      if (chaptersModalBook) {
        await openChaptersModal(chaptersModalBook);
      }
    } catch (err) {
      setError(err.message || 'Failed to update chapter page range.');
    } finally {
      setSavingChapterId(null);
    }
  };

  const handleReExtractSingleChapter = async (ch) => {
    if (!chaptersModalBook) return;
    setReExtractingChapterId(ch.id);
    setError('');
    try {
      const res = await apiFetch(
        `/study-assistant/admin/books/${encodeURIComponent(chaptersModalBook.id)}/chapters/${encodeURIComponent(ch.id)}/index`,
        { method: 'POST' },
      );
      await openChaptersModal(chaptersModalBook);
      await loadData();
      setSuccessMsg(
        `Deep indexed Chapter ${ch.number}: ${res.topicsCount || 0} topics, ${res.exercisesCount || 0} exercises & embeddings saved!`,
      );
    } catch (err) {
      setError(err.message || 'Failed to deep index chapter.');
    } finally {
      setReExtractingChapterId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Upload / Edit Book Form */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              {editingId
                ? 'Edit Uploaded Textbook'
                : 'Upload New Textbook PDF (Class 9–12)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Uploading a textbook automatically reads its PDF chapters and synchronizes Books Viewer, AI Quiz Generator, Recorded Lectures & AI Study Assistant.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBook} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Class (9–12) *
              </label>
              <select
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                required
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Subject *
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                required
              >
                {currentSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Textbook Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Computer Science 10 (PCTB / FBISE)"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Education Board / Publisher (Optional)
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. PCTB Lahore / FBISE Islamabad / Sindh Board"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Edition / Year (Optional)
              </label>
              <input
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                placeholder="e.g. 2025-26 Revised Edition"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Upload PDF File (Supports Large Books via Vercel Blob)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="w-full text-xs file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
              />
              {uploadPct > 0 && saving && (
                <div className="mt-2">
                  <ProgressBar value={uploadPct} />
                  <p className="text-[11px] text-indigo-600 mt-0.5">
                    Uploading PDF... {uploadPct}%
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Or Existing PDF URL
              </label>
              <input
                type="url"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading & Auto-Syncing Textbook...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                {editingId
                  ? 'Update & Sync Textbook'
                  : 'Upload, Publish & Auto-Sync Textbook'}
              </>
            )}
          </button>
        </form>
      </Card>

      {/* Live AI Processing Progress Banner */}
      {processingBookId && (
        <Card className="p-5 border-indigo-300 bg-indigo-50/70 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
            <span className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              {liveProcessText}
            </span>
            <span>{liveProcessPct}%</span>
          </div>
          <ProgressBar value={liveProcessPct} />
          <p className="text-[11px] text-indigo-700">
            Please keep this tab open while AI reads every chapter, extracts topics, definitions, formulas, exercises, and generates semantic embeddings.
          </p>
        </Card>
      )}

      {/* Uploaded Books List with AI Sync & Processing Controls */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Uploaded Textbooks ({filteredBooks.length})
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 ml-1">
              {['ALL', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map(
                (cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${classFilter === cls
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    {cls === 'ALL' ? 'All Classes' : cls}
                  </button>
                ),
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Loading uploaded books...
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No uploaded textbooks found for this class.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBooks.map((b) => {
              const st = bookStatuses[b.id];
              const procStatus = st?.processingStatus || 'UPLOADED';
              const badgeInfo =
                STATUS_BADGES[procStatus] || STATUS_BADGES.UPLOADED;
              const isThisProcessing = processingBookId === b.id;
              const isThisSyncing = syncingOnlyBookId === b.id;

              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{b.className}</Badge>
                      <Badge variant="neutral">{b.subjectName}</Badge>
                      <Badge variant={badgeInfo.variant}>
                        {badgeInfo.label}
                      </Badge>
                      {b.author && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          {b.author}
                        </span>
                      )}
                      {b.edition && (
                        <span className="text-[11px] text-slate-400">
                          • {b.edition}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 truncate">
                      {b.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {st?.totalPages || b.totalPages || 0} Pages •{' '}
                      {st?.totalChapters || b.totalChapters || 0} Synced
                      Chapters
                      {st?.embeddingsReady ? ' • Embeddings Ready' : ''}
                    </p>
                    {st?.processingMessage && procStatus !== 'COMPLETED' && (
                      <p className="text-[11px] text-amber-700">
                        {st.processingMessage}
                      </p>
                    )}
                    {st?.extractionError && procStatus === 'FAILED' && (
                      <p className="text-[11px] text-rose-600 font-medium">
                        Error: {st.extractionError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(processingBookId || syncingOnlyBookId)}
                      onClick={() => handleSyncChaptersOnly(b)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 disabled:opacity-50"
                      title="Quickly sync real PDF chapters across Books Viewer, Quiz Generator & Study Assistant"
                    >
                      {isThisSyncing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Layers className="w-3.5 h-3.5" />
                      )}
                      {isThisSyncing ? 'Syncing...' : 'Sync PDF Chapters'}
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(processingBookId || syncingOnlyBookId)}
                      onClick={() => handleProcessBookWithAi(b)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 ${procStatus === 'FAILED'
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : procStatus === 'COMPLETED'
                            ? 'bg-slate-700 hover:bg-slate-800'
                            : 'bg-indigo-600 hover:bg-indigo-700'
                        }`}
                    >
                      {isThisProcessing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {procStatus === 'FAILED'
                        ? 'Retry Processing'
                        : procStatus === 'COMPLETED'
                          ? 'Reprocess AI'
                          : 'Process with AI'}
                    </button>

                    {(st?.totalChapters > 0 || b.totalChapters > 0) && (
                      <button
                        type="button"
                        onClick={() => openChaptersModal(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-xs font-semibold text-indigo-700"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        Chapters & Pages
                      </button>
                    )}

                    <a
                      href={b.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                      title="Open Original PDF"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleEditClick(b)}
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                      title="Edit Book"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteBook(b.id)}
                      className="p-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
                      title="Delete Book"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Manual Chapter Page-Range Verification & Deep Indexing Modal */}
      <Modal
        open={Boolean(chaptersModalBook)}
        onClose={() => setChaptersModalBook(null)}
        title={
          chaptersModalBook
            ? `Chapters & PDF Page Ranges — ${chaptersModalBook.title}`
            : 'Chapters & Page Ranges'
        }
      >
        {modalLoading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Loading synchronized chapters...
          </div>
        ) : (
          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            <p className="text-xs text-slate-500">
              Verify auto-detected chapter titles and PDF page ranges below. Any change here updates Books Viewer, AI Quiz Generator, Recorded Lectures & AI Study Assistant simultaneously.
            </p>
            {modalChapters.map((ch) => (
              <div
                key={ch.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-700">
                    Chapter {ch.number} ({ch.topicsCount || 0} indexed topics)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ch.topicsExtracted && (
                      <Badge variant="primary">AI Indexed</Badge>
                    )}
                    {ch.pageRangeVerified && (
                      <Badge variant="success">Verified</Badge>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">
                      Ch #
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ch.number}
                      onChange={(e) =>
                        updateLocalChapterField(ch.id, 'number', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-500">
                      Exact Chapter Title
                    </label>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        updateLocalChapterField(ch.id, 'title', e.target.value)
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">
                      PDF Start Page
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ch.startPdfPage}
                      onChange={(e) =>
                        updateLocalChapterField(
                          ch.id,
                          'startPdfPage',
                          e.target.value,
                        )
                      }
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">
                      PDF End Page
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ch.endPdfPage}
                      onChange={(e) =>
                        updateLocalChapterField(
                          ch.id,
                          'endPdfPage',
                          e.target.value,
                        )
                      }
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">
                      Book Start Page
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ch.printedStartPage}
                      onChange={(e) =>
                        updateLocalChapterField(
                          ch.id,
                          'printedStartPage',
                          e.target.value,
                        )
                      }
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">
                      Book End Page
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ch.printedEndPage}
                      onChange={(e) =>
                        updateLocalChapterField(
                          ch.id,
                          'printedEndPage',
                          e.target.value,
                        )
                      }
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingChapterId === ch.id}
                    onClick={() => handleSaveChapterPages(ch)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold disabled:opacity-50"
                  >
                    {savingChapterId === ch.id
                      ? 'Saving...'
                      : 'Save Chapter Mapping'}
                  </button>
                  <button
                    type="button"
                    disabled={reExtractingChapterId === ch.id}
                    onClick={() => handleReExtractSingleChapter(ch)}
                    className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-[11px] font-semibold text-indigo-700 disabled:opacity-50"
                  >
                    {reExtractingChapterId === ch.id
                      ? 'Deep Indexing...'
                      : 'Deep Index Topics, Exercises & Embeddings'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}