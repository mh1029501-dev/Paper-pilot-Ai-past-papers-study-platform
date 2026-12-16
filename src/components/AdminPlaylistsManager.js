'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  ExternalLink,
  Edit3,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  ListVideo,
  PlayCircle,
  RefreshCw,
  Upload,
  Video,
  FileVideo,
  Loader2,
} from 'lucide-react';
import { apiFetch, uploadFileDirectToCloudinary } from '@/lib/apiclient';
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

const emptyForm = {
  id: '',
  className: 'Class 9',
  subjectName: '',
  bookId: '',
  bookName: '',
  linkType: 'uploaded_video',
  chapterId: '',
  chapterNumber: '',
  chapterName: '',
  topic: '',
  description: '',
  lectureTitle: '',
  youtubeUrl: '',
  videoUrl: '',
  fileName: '',
  cloudinaryPublicId: '',
};

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminPlaylistsManager() {
  const [classes, setClasses] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);
  const [previewVideoItem, setPreviewVideoItem] = useState(null);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(emptyForm);

  // Filters
  const [filterClass, setFilterClass] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterLinkType, setFilterLinkType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/playlists/admin');
      const clsList = Array.isArray(res?.classes) ? res.classes : [];
      const savedList = Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res?.playlists)
          ? res.playlists
          : [];
      setClasses(clsList);
      setItems(savedList);

      setForm((prev) => {
        if (prev.subjectName || clsList.length === 0) return prev;
        const firstClass =
          clsList.find((c) => c.hasUploadedBooks) || clsList[0];
        const firstSub =
          firstClass?.subjects?.find((s) => s.hasUploadedBooks) ||
          firstClass?.subjects?.[0];
        const firstBook = firstSub?.books?.[0];
        return {
          ...prev,
          className: firstClass?.name || 'Class 9',
          subjectName: firstSub?.name || '',
          bookId: firstBook?.id || '',
          bookName: firstBook?.title || '',
        };
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to load recorded lectures.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedClassObj = useMemo(
    () => classes.find((c) => c.name === form.className) || classes[0] || null,
    [classes, form.className],
  );

  const formSubjects = useMemo(
    () =>
      Array.isArray(selectedClassObj?.subjects)
        ? selectedClassObj.subjects
        : [],
    [selectedClassObj],
  );

  const selectedSubjectObj = useMemo(
    () => formSubjects.find((s) => s.name === form.subjectName) || null,
    [formSubjects, form.subjectName],
  );

  const formBooks = useMemo(
    () =>
      Array.isArray(selectedSubjectObj?.books) ? selectedSubjectObj.books : [],
    [selectedSubjectObj],
  );

  const selectedBookObj = useMemo(
    () =>
      formBooks.find(
        (b) =>
          (form.bookId && b.id === form.bookId) || b.title === form.bookName,
      ) ||
      formBooks[0] ||
      null,
    [formBooks, form.bookId, form.bookName],
  );

  // Automatically display actual synced chapters from the selected textbook
  const formChapters = useMemo(() => {
    if (
      Array.isArray(selectedBookObj?.chapters) &&
      selectedBookObj.chapters.length > 0
    ) {
      return selectedBookObj.chapters;
    }
    const subChapters = Array.isArray(selectedSubjectObj?.chapters)
      ? selectedSubjectObj.chapters
      : [];
    if (form.bookId) {
      const bookSpecific = subChapters.filter(
        (ch) => ch.bookId === form.bookId,
      );
      if (bookSpecific.length > 0) return bookSpecific;
    }
    return subChapters;
  }, [selectedBookObj, selectedSubjectObj, form.bookId]);

  const filterSubjects = useMemo(() => {
    if (!filterClass) {
      const set = new Set();
      classes.forEach((c) =>
        (c.subjects || []).forEach((s) => set.add(s.name)),
      );
      return Array.from(set).sort();
    }
    const cls = classes.find((c) => c.name === filterClass);
    return (cls?.subjects || []).map((s) => s.name);
  }, [classes, filterClass]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterClass && item.className !== filterClass) return false;
      if (filterSubject && item.subjectName !== filterSubject) return false;
      if (filterLinkType && item.linkType !== filterLinkType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay =
          `${item.className} ${item.subjectName} ${item.bookName} ${item.chapterName || ''} ${item.topic || ''} ${item.description || ''} ${item.lectureTitle || item.playlistTitle || ''} ${item.youtubeUrl || item.videoUrl || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterClass, filterSubject, filterLinkType, searchQuery]);

  const handleClassChange = (newClassName) => {
    const cls = classes.find((c) => c.name === newClassName);
    const firstSub =
      cls?.subjects?.find((s) => s.hasUploadedBooks) || cls?.subjects?.[0];
    const firstBook = firstSub?.books?.[0];
    setForm((prev) => ({
      ...prev,
      className: newClassName,
      subjectName: firstSub?.name || '',
      bookId: firstBook?.id || '',
      bookName: firstBook?.title || '',
      chapterId: '',
      chapterNumber: '',
      chapterName: '',
    }));
  };

  const handleSubjectChange = (newSubjectName) => {
    const sub = formSubjects.find((s) => s.name === newSubjectName);
    const firstBook = sub?.books?.[0];
    setForm((prev) => ({
      ...prev,
      subjectName: newSubjectName,
      bookId: firstBook?.id || '',
      bookName: firstBook?.title || '',
      chapterId: '',
      chapterNumber: '',
      chapterName: '',
    }));
  };

  const handleBookChange = (newBookTitle) => {
    const bk = formBooks.find((b) => b.title === newBookTitle);
    setForm((prev) => ({
      ...prev,
      bookId: bk?.id || '',
      bookName: newBookTitle,
      chapterId: '',
      chapterNumber: '',
      chapterName: '',
    }));
  };

  const handleChapterSelect = (chapterId) => {
    const ch = formChapters.find((c) => c.id === chapterId);
    setForm((prev) => ({
      ...prev,
      chapterId: ch?.id || '',
      chapterNumber: ch ? ch.number : '',
      chapterName: ch ? ch.title : '',
    }));
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedVideoFile(null);
      return;
    }
    const maxBytes = 1024 * 1024 * 1024; // 1 GB
    if (file.size > maxBytes) {
      setNotice({
        type: 'error',
        text: 'Video file size must be 1 GB or smaller.',
      });
      e.target.value = '';
      return;
    }
    setSelectedVideoFile(file);
    setNotice({ type: '', text: '' });
  };

  const resetFormFields = () => {
    setSelectedVideoFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setForm((prev) => ({
      ...prev,
      id: '',
      topic: '',
      description: '',
      lectureTitle: '',
      youtubeUrl: '',
      videoUrl: '',
      fileName: '',
      cloudinaryPublicId: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });

    if (!form.className || !form.subjectName) {
      setNotice({ type: 'error', text: 'Please select a Class and Subject.' });
      return;
    }

    if (
      (form.linkType === 'chapter_wise' ||
        form.linkType === 'uploaded_video') &&
      !form.chapterName.trim()
    ) {
      setNotice({
        type: 'error',
        text: 'Please select a Chapter from the textbook.',
      });
      return;
    }

    if (form.linkType === 'uploaded_video') {
      if (!selectedVideoFile && !form.videoUrl.trim()) {
        setNotice({
          type: 'error',
          text: 'Please choose a lecture video file to upload.',
        });
        return;
      }
      if (!form.topic.trim()) {
        setNotice({
          type: 'error',
          text: 'Please enter the Topic manually for this lecture video.',
        });
        return;
      }
    } else if (!form.youtubeUrl.trim()) {
      setNotice({ type: 'error', text: 'Please paste a valid YouTube URL.' });
      return;
    }

    setSaving(true);
    setUploadProgress(0);

    try {
      let finalVideoUrl = form.videoUrl.trim();
      let finalFileName = form.fileName.trim();
      let finalPublicId = form.cloudinaryPublicId.trim();

      if (form.linkType === 'uploaded_video' && selectedVideoFile) {
        const uploaded = await uploadFileDirectToCloudinary(selectedVideoFile, {
          folder: 'paperpilot/lectures',
          resourceType: 'video',
          onProgress: (pct) => setUploadProgress(pct),
        });
        finalVideoUrl = uploaded.url;
        finalFileName = uploaded.originalFilename || selectedVideoFile.name;
        finalPublicId = uploaded.publicId || '';
      }

      const isChapterScoped =
        form.linkType === 'chapter_wise' || form.linkType === 'uploaded_video';

      const finalTitle =
        form.linkType === 'uploaded_video'
          ? form.topic.trim()
          : form.lectureTitle.trim() || form.topic.trim();

      const payload = {
        className: form.className,
        subjectName: form.subjectName,
        bookId: form.bookId || null,
        bookName:
          form.bookName ||
          `${form.className} ${form.subjectName} Textbook (Standard)`,
        linkType: form.linkType,
        chapterId: isChapterScoped ? form.chapterId : '',
        chapterNumber:
          isChapterScoped && form.chapterNumber !== ''
            ? Number(form.chapterNumber)
            : null,
        chapterName: isChapterScoped ? form.chapterName.trim() : '',
        topic: form.topic.trim(),
        description: form.description.trim(),
        lectureTitle: finalTitle,
        playlistTitle: finalTitle,
        youtubeUrl:
          form.linkType === 'uploaded_video' ? '' : form.youtubeUrl.trim(),
        playlistUrl:
          form.linkType === 'uploaded_video' ? '' : form.youtubeUrl.trim(),
        videoUrl: form.linkType === 'uploaded_video' ? finalVideoUrl : '',
        fileName: form.linkType === 'uploaded_video' ? finalFileName : '',
        cloudinaryPublicId:
          form.linkType === 'uploaded_video' ? finalPublicId : '',
      };

      if (form.id) {
        const res = await apiFetch(`/playlists/admin/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: res.message || 'Lecture updated successfully!',
        });
      } else {
        const res = await apiFetch('/playlists/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: res.message || 'Lecture saved successfully!',
        });
      }

      resetFormFields();
      await loadData();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to save recorded lecture.',
      });
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  const handleEdit = (item) => {
    setSelectedVideoFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setForm({
      id: item.id,
      className: item.className || 'Class 9',
      subjectName: item.subjectName || '',
      bookId: item.bookId || '',
      bookName: item.bookName || '',
      linkType:
        item.linkType === 'uploaded_video'
          ? 'uploaded_video'
          : item.linkType === 'chapter_wise'
            ? 'chapter_wise'
            : 'complete_playlist',
      chapterId: item.chapterId || '',
      chapterNumber:
        item.chapterNumber !== null && item.chapterNumber !== undefined
          ? item.chapterNumber
          : '',
      chapterName: item.chapterName || '',
      topic: item.topic || (item.linkType === 'uploaded_video' ? item.lectureTitle || '' : ''),
      description: item.description || '',
      lectureTitle: item.lectureTitle || item.playlistTitle || '',
      youtubeUrl: item.youtubeUrl || item.playlistUrl || '',
      videoUrl: item.videoUrl || '',
      fileName: item.fileName || '',
      cloudinaryPublicId: item.cloudinaryPublicId || '',
    });
    setNotice({ type: '', text: '' });
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/playlists/admin/${id}`, { method: 'DELETE' });
      setConfirmDeleteId('');
      if (form.id === id) {
        resetFormFields();
      }
      setNotice({ type: 'success', text: 'Deleted successfully.' });
      await loadData();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Delete failed.' });
    }
  };

  return (
    <div className="space-y-5">
      {notice.text && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 ${notice.type === 'error'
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: ADD / UPLOAD / EDIT FORM */}
        <Card className="p-6 space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                {form.linkType === 'uploaded_video' ? (
                  <Video className="w-5 h-5 text-emerald-600" />
                ) : (
                  <YoutubeIcon className="w-5 h-5 text-rose-600" />
                )}
                {form.id
                  ? 'Edit Recorded Lecture'
                  : form.linkType === 'uploaded_video'
                    ? 'Upload Recorded Lecture Video'
                    : 'Add Recorded Lecture Link'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload teacher lecture video files directly from your device, or add YouTube playlists and chapter links.
              </p>
            </div>
            {form.id && (
              <button
                type="button"
                onClick={resetFormFields}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 shrink-0"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Lecture Source Mode Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Lecture Source Type *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, linkType: 'uploaded_video' }))
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${form.linkType === 'uploaded_video'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    Upload Video
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 leading-tight ${form.linkType === 'uploaded_video'
                        ? 'text-emerald-100'
                        : 'text-slate-500'
                      }`}
                  >
                    Choose file from device
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      linkType: 'complete_playlist',
                    }))
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${form.linkType === 'complete_playlist'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <ListVideo className="w-3.5 h-3.5 shrink-0" />
                    Full Playlist
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 leading-tight ${form.linkType === 'complete_playlist'
                        ? 'text-rose-100'
                        : 'text-slate-500'
                      }`}
                  >
                    YouTube playlist
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, linkType: 'chapter_wise' }))
                  }
                  className={`p-2.5 rounded-xl border text-left transition-all ${form.linkType === 'chapter_wise'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                    Chapter Link
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 leading-tight ${form.linkType === 'chapter_wise'
                        ? 'text-indigo-100'
                        : 'text-slate-500'
                      }`}
                  >
                    YouTube video
                  </p>
                </button>
              </div>
            </div>

            {/* 1. Choose Video File (when uploading video file) */}
            {form.linkType === 'uploaded_video' && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <label className="block text-[11px] font-bold text-emerald-900">
                  1. Choose Video File (MP4, WebM, MOV, MKV — up to 1 GB) *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/x-msvideo,video/*"
                  onChange={handleVideoFileChange}
                  className="block w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                />
                {selectedVideoFile ? (
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 bg-white px-3 py-2 rounded-lg border border-emerald-200">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FileVideo className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">{selectedVideoFile.name}</span>
                    </span>
                    <span className="shrink-0 text-emerald-700">
                      {formatFileSize(selectedVideoFile.size)}
                    </span>
                  </div>
                ) : form.videoUrl ? (
                  <div className="text-[11px] text-emerald-800 bg-white px-3 py-2 rounded-lg border border-emerald-200 truncate">
                    Current video: {form.fileName || form.videoUrl}
                  </div>
                ) : null}

                {saving && uploadProgress > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
                      <span>Uploading video lecture...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-emerald-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. Select Class & 3. Select Subject */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {form.linkType === 'uploaded_video'
                    ? '2. Select Class *'
                    : '1. Select Class *'}
                </label>
                <select
                  value={form.className}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  required
                >
                  {classes.map((c) => (
                    <option key={c.id || c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {form.linkType === 'uploaded_video'
                    ? '3. Select Subject *'
                    : '2. Select Subject *'}
                </label>
                <select
                  value={form.subjectName}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  required
                >
                  <option value="">Select Subject</option>
                  {formSubjects.map((s) => (
                    <option key={s.id || s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Select Textbook */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {form.linkType === 'uploaded_video'
                  ? '4. Select Textbook *'
                  : '3. Select Uploaded Textbook *'}
              </label>
              <select
                value={form.bookName}
                onChange={(e) => handleBookChange(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                required
              >
                {formBooks.length === 0 ? (
                  <option value="">
                    {form.subjectName
                      ? `${form.className} ${form.subjectName} Textbook (Standard)`
                      : 'Select subject first'}
                  </option>
                ) : (
                  formBooks.map((bk) => (
                    <option key={bk.id || bk.title} value={bk.title}>
                      {bk.title}
                      {bk.isUploaded ? ' (Uploaded PDF)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* 5. Select Chapter (Synced from Selected Textbook) */}
            {(form.linkType === 'uploaded_video' ||
              form.linkType === 'chapter_wise') && (
                <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                  <label className="block text-[11px] font-bold text-indigo-900">
                    {form.linkType === 'uploaded_video'
                      ? '5. Select Chapter *'
                      : `Select Chapter (${form.className} ${form.subjectName}) *`}
                  </label>

                  {formChapters.length > 0 ? (
                    <select
                      value={form.chapterId}
                      onChange={(e) => handleChapterSelect(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold"
                      required
                    >
                      <option value="">-- Choose Textbook Chapter --</option>
                      {formChapters.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          Chapter {ch.number}: {ch.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min={1}
                        value={form.chapterNumber}
                        onChange={(e) =>
                          setForm({ ...form, chapterNumber: e.target.value })
                        }
                        placeholder="Ch #"
                        className="px-2.5 py-2 bg-white border border-indigo-200 rounded-xl text-xs"
                        required
                      />
                      <input
                        type="text"
                        value={form.chapterName}
                        onChange={(e) =>
                          setForm({ ...form, chapterName: e.target.value })
                        }
                        placeholder="Chapter Name"
                        className="col-span-2 px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs"
                        required
                      />
                    </div>
                  )}
                </div>
              )}

            {/* 6. Manual Topic Field (100% Manual — NO Dropdown, NO Datalist!) */}
            {(form.linkType === 'uploaded_video' ||
              form.linkType === 'chapter_wise') && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {form.linkType === 'uploaded_video'
                      ? '6. Topic (Enter Manually) *'
                      : 'Topic (Optional — Enter Manually)'}
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    placeholder="Enter lecture topic manually (e.g. Vernier Calipers Least Count)"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    required={form.linkType === 'uploaded_video'}
                  />
                </div>
              )}

            {/* Lecture / Playlist Title (for YouTube modes) */}
            {form.linkType !== 'uploaded_video' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {form.linkType === 'complete_playlist'
                    ? 'Playlist Title *'
                    : 'Lecture Title *'}
                </label>
                <input
                  type="text"
                  value={form.lectureTitle}
                  onChange={(e) =>
                    setForm({ ...form, lectureTitle: e.target.value })
                  }
                  placeholder={
                    form.linkType === 'complete_playlist'
                      ? `e.g. ${form.className} ${form.subjectName || 'Physics'} Complete Playlist`
                      : 'e.g. Lecture 1 — Chapter Introduction'
                  }
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  required
                />
              </div>
            )}

            {/* YouTube URL (for YouTube modes) */}
            {form.linkType !== 'uploaded_video' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {form.linkType === 'complete_playlist'
                    ? 'YouTube Playlist URL *'
                    : 'YouTube Video or Playlist URL *'}
                </label>
                <input
                  type="url"
                  value={form.youtubeUrl}
                  onChange={(e) =>
                    setForm({ ...form, youtubeUrl: e.target.value })
                  }
                  placeholder={
                    form.linkType === 'complete_playlist'
                      ? 'https://www.youtube.com/playlist?list=...'
                      : 'https://www.youtube.com/watch?v=... or playlist?list=...'
                  }
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  required
                />
              </div>
            )}

            {/* 7. Manual Description Field */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {form.linkType === 'uploaded_video'
                  ? '7. Description (Manual)'
                  : 'Description (Optional)'}
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Write a clear lecture summary, key concepts covered, or exam notes for students..."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className={`w-full py-3 rounded-xl text-white text-xs font-bold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 ${form.linkType === 'uploaded_video'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : form.linkType === 'complete_playlist'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving
                ? uploadProgress > 0
                  ? `Uploading Video (${uploadProgress}%)...`
                  : 'Saving Lecture...'
                : form.id
                  ? 'Update Recorded Lecture'
                  : form.linkType === 'uploaded_video'
                    ? 'Upload Lecture'
                    : form.linkType === 'complete_playlist'
                      ? 'Save Complete Subject Playlist'
                      : 'Save Chapter-Wise Lecture'}
            </button>
          </form>
        </Card>

        {/* RIGHT: SAVED RECORDED LECTURES & UPLOADED VIDEOS */}
        <Card className="p-6 space-y-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Saved Recorded Lectures ({filteredItems.length})
              </h2>
              <p className="text-xs text-slate-500">
                All uploaded teacher videos and YouTube links appear immediately in the Student Dashboard &amp; AI Assistant.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={filterClass}
              onChange={(e) => {
                setFilterClass(e.target.value);
                setFilterSubject('');
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id || c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="">All Subjects</option>
              {filterSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filterLinkType}
              onChange={(e) => setFilterLinkType(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="">All Types</option>
              <option value="uploaded_video">Uploaded Video File</option>
              <option value="complete_playlist">Complete Playlist</option>
              <option value="chapter_wise">Chapter-Wise YouTube</option>
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by class, subject, chapter, topic, description, or title..."
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading saved lectures...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              No recorded lectures found for the current filters.
            </div>
          ) : (
            <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const isUploaded = item.linkType === 'uploaded_video';
                const isComplete = item.linkType === 'complete_playlist';

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="primary">{item.className}</Badge>
                          <Badge variant="neutral">{item.subjectName}</Badge>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isUploaded
                                ? 'bg-emerald-100 text-emerald-800'
                                : isComplete
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                          >
                            {isUploaded
                              ? 'Uploaded Video File'
                              : isComplete
                                ? 'Complete Subject Playlist'
                                : 'Chapter-Wise Lecture'}
                          </span>
                        </div>

                        {item.chapterName && (
                          <p className="text-xs font-bold text-indigo-700">
                            {item.chapterNumber
                              ? `Chapter ${item.chapterNumber}: `
                              : ''}
                            {item.chapterName}
                          </p>
                        )}

                        <h3 className="font-bold text-sm text-slate-900">
                          {item.topic || item.lectureTitle || item.playlistTitle}
                        </h3>

                        {item.description && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {item.description}
                          </p>
                        )}

                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.bookName}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isUploaded && item.videoUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewVideoItem(item)}
                            title="Preview Uploaded Video"
                            className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                        ) : item.youtubeUrl ? (
                          <a
                            href={item.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open on YouTube"
                            className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          title="Edit"
                          className="p-2 rounded-lg border border-slate-200 text-indigo-600 hover:bg-indigo-50"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId('')}
                              className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Delete"
                            className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-mono text-slate-500 truncate">
                      {isUploaded
                        ? item.fileName || item.videoUrl
                        : item.youtubeUrl || item.playlistUrl}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* ADMIN VIDEO PREVIEW MODAL */}
      {previewVideoItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewVideoItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-700">
                  {previewVideoItem.className} • {previewVideoItem.subjectName}
                  {previewVideoItem.chapterName
                    ? ` • Ch ${previewVideoItem.chapterNumber || ''}: ${previewVideoItem.chapterName}`
                    : ''}
                </p>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                  {previewVideoItem.topic || previewVideoItem.lectureTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideoItem(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black">
              <video
                src={previewVideoItem.videoUrl}
                controls
                playsInline
                autoPlay
                className="w-full max-h-[65vh]"
              />
            </div>
            {previewVideoItem.description && (
              <div className="px-5 py-4 bg-slate-50 text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900">Description: </span>
                {previewVideoItem.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}