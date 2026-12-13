'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  ExternalLink,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  apiFetch,
  uploadFileDirectToCloudinary,
} from '@/lib/apiclient';
import { Card } from '@/components/ui/uikit';

const ALLOWED_CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];

const normalizeClassName = (name) => {
  const clean = String(name || '').trim();
  const match = clean.match(/(\d+)/);
  if (match && ['9', '10', '11', '12'].includes(match[1])) {
    return `Class ${match[1]}`;
  }
  return clean;
};

export default function AdminSimpleBooksManager() {
  const [booksMeta, setBooksMeta] = useState({ classes: [] });
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('Class 9');
  const [uploadingSubjectId, setUploadingSubjectId] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });

  const loadBooks = useCallback(async () => {
    setLoading(true);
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
        text: err.message || 'Failed to load books data.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const classOptions = useMemo(() => {
    const raw = Array.isArray(booksMeta?.classes) ? booksMeta.classes : [];
    return ALLOWED_CLASSES.map((clsName) => {
      const found = raw.find((c) => normalizeClassName(c.name) === clsName);
      return found
        ? { ...found, name: clsName }
        : { id: '', name: clsName, subjects: [] };
    });
  }, [booksMeta]);

  const activeClassObj = useMemo(
    () =>
      classOptions.find((c) => c.name === selectedClass) || classOptions[0],
    [classOptions, selectedClass]
  );

  const subjectRows = useMemo(() => {
    if (!activeClassObj) return [];
    const clsSubjects = Array.isArray(activeClassObj.subjects)
      ? activeClassObj.subjects
      : [];

    return clsSubjects.map((sub) => {
      const uploadedBook = books.find(
        (b) =>
          (b.subjectId && b.subjectId === sub.id) ||
          (normalizeClassName(b.className) === activeClassObj.name &&
            String(b.subjectName || '').toLowerCase() ===
              String(sub.name || '').toLowerCase())
      );

      const hasBook = Boolean(
        uploadedBook?.pdfUrl || sub.bookPdfUrl || uploadedBook
      );

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        hasBook,
        book: uploadedBook || null,
        pdfUrl: uploadedBook?.pdfUrl || sub.bookPdfUrl || '',
      };
    });
  }, [activeClassObj, books]);

  const uploadedCount = useMemo(
    () => subjectRows.filter((r) => r.hasBook).length,
    [subjectRows]
  );

  const handleUpload = async (row, file) => {
    if (!file || !activeClassObj?.id) return;
    setUploadingSubjectId(row.subjectId);
    setUploadProgress(1);
    setNotice({ type: '', text: '' });

    try {
      const uploaded = await uploadFileDirectToCloudinary(file, {
        folder: 'paperpilot/books',
        resourceType: 'raw',
        onProgress: (pct) => setUploadProgress(pct),
      });

      const payload = {
        title: `${activeClassObj.name} ${row.subjectName} Textbook`,
        classId: activeClassObj.id,
        subjectId: row.subjectId,
        pdfUrl: uploaded.url,
        cloudinaryPublicId: uploaded.publicId || '',
        originalFileName: uploaded.originalFilename || file.name,
        fileSizeBytes: uploaded.bytes || file.size,
        isPublished: true,
      };

      if (row.book?.id) {
        await apiFetch(`/books/admin/${row.book.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: `${activeClassObj.name} ${row.subjectName} book updated!`,
        });
      } else {
        await apiFetch('/books/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: `${activeClassObj.name} ${row.subjectName} book uploaded!`,
        });
      }

      await loadBooks();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || `Failed to upload ${row.subjectName} book.`,
      });
    } finally {
      setUploadingSubjectId('');
      setUploadProgress(0);
    }
  };

  const handleRemove = async (bookId, subjectName) => {
    try {
      await apiFetch(`/books/admin/${bookId}`, { method: 'DELETE' });
      setConfirmDeleteBookId('');
      setNotice({ type: 'success', text: `${subjectName} book removed.` });
      await loadBooks();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Delete failed.' });
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {notice.text && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 ${
            notice.type === 'error'
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button
            type="button"
            onClick={() => setNotice({ type: '', text: '' })}
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Class Selector (Only Class 9, Class 10, Class 11, Class 12) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-slate-900">Select Class</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a class to view subject book upload status or upload a PDF book.
            </p>
          </div>
          <button
            type="button"
            onClick={loadBooks}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ALLOWED_CLASSES.map((clsName) => {
            const active = selectedClass === clsName;
            return (
              <button
                key={clsName}
                type="button"
                onClick={() => {
                  setSelectedClass(clsName);
                  setConfirmDeleteBookId('');
                }}
                className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {clsName}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Subjects & Status List */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              {selectedClass} — Subjects
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {uploadedCount} of {subjectRows.length} books uploaded
            </p>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Book Uploaded
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              Not Uploaded
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Loading subjects...
          </div>
        ) : subjectRows.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No subjects found for {selectedClass}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {subjectRows.map((row) => {
              const isUploading = uploadingSubjectId === row.subjectId;
              return (
                <div
                  key={row.subjectId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  {/* Left: Subject Name */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        row.hasBook
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {row.subjectName}
                      </p>
                      {isUploading && (
                        <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                          Uploading PDF... {uploadProgress}%
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Green / Grey Status Indicator + Upload/Replace */}
                  <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                    {row.hasBook ? (
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Book Uploaded
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                        Not Uploaded
                      </span>
                    )}

                    {row.pdfUrl && (
                      <a
                        href={row.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-indigo-600"
                      >
                        PDF
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <label
                      className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        isUploading
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : row.hasBook
                          ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isUploading
                        ? `${uploadProgress}%`
                        : row.hasBook
                        ? 'Replace PDF'
                        : 'Upload Book'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="hidden"
                        disabled={Boolean(uploadingSubjectId)}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUpload(row, f);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    {row.book?.id &&
                      (confirmDeleteBookId === row.book.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleRemove(row.book.id, row.subjectName)
                            }
                            className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBookId('')}
                            className="px-1.5 py-0.5 text-slate-600 text-[10px] font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBookId(row.book.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Remove uploaded book"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}