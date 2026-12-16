'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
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
  Tag,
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

const emptyForm = {
  id: '',
  className: 'Class 9',
  subjectName: '',
  bookId: '',
  bookName: '',
  linkType: 'complete_playlist',
  chapterId: '',
  chapterNumber: '',
  chapterName: '',
  topic: '',
  lectureTitle: '',
  youtubeUrl: '',
};

export default function AdminPlaylistsManager() {
  const [classes, setClasses] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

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
        const firstClass = clsList[0];
        const firstSub = firstClass?.subjects?.[0];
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
      formBooks.find((b) => (form.bookId ? b.id === form.bookId : b.title === form.bookName)) ||
      null,
    [formBooks, form.bookId, form.bookName],
  );

  // Real synced chapters strictly for the selected uploaded book first!
  const formChapters = useMemo(() => {
    if (
      selectedBookObj &&
      Array.isArray(selectedBookObj.chapters) &&
      selectedBookObj.chapters.length > 0
    ) {
      return selectedBookObj.chapters;
    }
    const subChapters = Array.isArray(selectedSubjectObj?.chapters)
      ? selectedSubjectObj.chapters
      : [];
    if (form.bookId) {
      const bookSpecific = subChapters.filter((ch) => ch.bookId === form.bookId);
      if (bookSpecific.length > 0) return bookSpecific;
    }
    return subChapters;
  }, [selectedBookObj, selectedSubjectObj, form.bookId]);

  const selectedChapterObj = useMemo(
    () => formChapters.find((c) => c.id === form.chapterId) || null,
    [formChapters, form.chapterId],
  );

  const chapterTopicSuggestions = useMemo(
    () =>
      Array.isArray(selectedChapterObj?.topics)
        ? selectedChapterObj.topics
        : [],
    [selectedChapterObj],
  );

  const filterSubjects = useMemo(() => {
    if (!filterClass) {
      const set = new Set();
      classes.forEach((c) => (c.subjects || []).forEach((s) => set.add(s.name)));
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
        const hay = `${item.className} ${item.subjectName} ${item.bookName} ${item.chapterName || ''} ${item.topic || ''} ${item.lectureTitle || item.playlistTitle || ''} ${item.youtubeUrl || item.playlistUrl || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterClass, filterSubject, filterLinkType, searchQuery]);

  const handleClassChange = (newClassName) => {
    const cls = classes.find((c) => c.name === newClassName);
    const firstSub = cls?.subjects?.[0];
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
      topic: '',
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
      topic: '',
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
      topic: '',
    }));
  };

  const handleChapterSelect = (chapterId) => {
    const ch = formChapters.find((c) => c.id === chapterId);
    setForm((prev) => ({
      ...prev,
      chapterId: ch?.id || '',
      chapterNumber: ch ? ch.number : '',
      chapterName: ch ? ch.title : '',
      topic: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice({ type: '', text: '' });

    if (!form.className || !form.subjectName) {
      setNotice({ type: 'error', text: 'Please select a Class and Subject.' });
      return;
    }

    if (form.linkType === 'chapter_wise' && !form.chapterName.trim()) {
      setNotice({
        type: 'error',
        text: 'Please select a Chapter for Chapter-Wise Lecture.',
      });
      return;
    }

    if (!form.youtubeUrl.trim()) {
      setNotice({ type: 'error', text: 'Please paste a valid YouTube URL.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        className: form.className,
        subjectName: form.subjectName,
        bookId: form.bookId || null,
        bookName:
          form.bookName ||
          `${form.className} ${form.subjectName} Textbook (Standard)`,
        linkType: form.linkType,
        chapterId: form.linkType === 'chapter_wise' ? form.chapterId : '',
        chapterNumber:
          form.linkType === 'chapter_wise' && form.chapterNumber !== ''
            ? Number(form.chapterNumber)
            : null,
        chapterName:
          form.linkType === 'chapter_wise' ? form.chapterName.trim() : '',
        topic: form.linkType === 'chapter_wise' ? form.topic.trim() : '',
        lectureTitle: form.lectureTitle.trim(),
        playlistTitle: form.lectureTitle.trim(),
        youtubeUrl: form.youtubeUrl.trim(),
        playlistUrl: form.youtubeUrl.trim(),
      };

      if (form.id) {
        const res = await apiFetch(`/playlists/admin/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: res.message || 'Lecture mapping updated successfully!',
        });
      } else {
        const res = await apiFetch('/playlists/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice({
          type: 'success',
          text: res.message || 'Saved successfully!',
        });
      }

      setForm((prev) => ({
        ...prev,
        id: '',
        topic: '',
        lectureTitle: '',
        youtubeUrl: '',
      }));
      await loadData();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to save YouTube link.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    setForm({
      id: item.id,
      className: item.className || 'Class 9',
      subjectName: item.subjectName || '',
      bookId: item.bookId || '',
      bookName: item.bookName || '',
      linkType:
        item.linkType === 'chapter_wise' ? 'chapter_wise' : 'complete_playlist',
      chapterId: item.chapterId || '',
      chapterNumber:
        item.chapterNumber !== null && item.chapterNumber !== undefined
          ? item.chapterNumber
          : '',
      chapterName: item.chapterName || '',
      topic: item.topic || '',
      lectureTitle: item.lectureTitle || item.playlistTitle || '',
      youtubeUrl: item.youtubeUrl || item.playlistUrl || '',
    });
    setNotice({ type: '', text: '' });
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/playlists/admin/${id}`, { method: 'DELETE' });
      setConfirmDeleteId('');
      if (form.id === id) {
        setForm((prev) => ({
          ...prev,
          id: '',
          topic: '',
          lectureTitle: '',
          youtubeUrl: '',
        }));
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
        {/* LEFT: ADD / EDIT FORM */}
        <Card className="p-6 space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <YoutubeIcon className="w-5 h-5 text-rose-600" />
                {form.id
                  ? 'Edit & Map Recorded Lecture'
                  : 'Add Recorded Lecture Link'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Map Complete Playlists or Chapter/Topic YouTube lectures directly to uploaded textbooks (Class 9–12).
              </p>
            </div>
            {form.id && (
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    id: '',
                    topic: '',
                    lectureTitle: '',
                    youtubeUrl: '',
                  }))
                }
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* 1. Class & 2. Subject */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  1. Select Class *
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
                  2. Select Subject *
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

            {/* 3. Book */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                3. Select Uploaded Textbook *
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
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* 4. Link Type */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                4. Select Link Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      linkType: 'complete_playlist',
                    }))
                  }
                  className={`p-3 rounded-xl border text-left transition-all ${form.linkType === 'complete_playlist'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <ListVideo className="w-4 h-4 shrink-0" />
                    Complete Playlist
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 ${form.linkType === 'complete_playlist'
                        ? 'text-rose-100'
                        : 'text-slate-500'
                      }`}
                  >
                    Complete subject playlist
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      linkType: 'chapter_wise',
                    }))
                  }
                  className={`p-3 rounded-xl border text-left transition-all ${form.linkType === 'chapter_wise'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <PlayCircle className="w-4 h-4 shrink-0" />
                    Chapter-Wise Lecture
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 ${form.linkType === 'chapter_wise'
                        ? 'text-indigo-100'
                        : 'text-slate-500'
                      }`}
                  >
                    Individual chapter/topic video
                  </p>
                </button>
              </div>
            </div>

            {/* Chapter & Topic Mapping (for Chapter-Wise Lecture) */}
            {form.linkType === 'chapter_wise' && (
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
                <label className="block text-[11px] font-bold text-indigo-900">
                  Select Synced Textbook Chapter ({form.className}{' '}
                  {form.subjectName}) *
                </label>

                {formChapters.length > 0 ? (
                  <select
                    value={form.chapterId}
                    onChange={(e) => handleChapterSelect(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold"
                    required
                  >
                    <option value="">-- Choose Synced Chapter --</option>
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

                {/* Optional Topic Mapping */}
                <div>
                  <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                    Specific Textbook Topic (Optional — for exact topic matching)
                  </label>
                  <input
                    type="text"
                    list="chapter-topic-suggestions"
                    value={form.topic}
                    onChange={(e) =>
                      setForm({ ...form, topic: e.target.value })
                    }
                    placeholder="e.g. Computer Systems, Vernier Callipers, Newton's Laws..."
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs"
                  />
                  {chapterTopicSuggestions.length > 0 && (
                    <datalist id="chapter-topic-suggestions">
                      {chapterTopicSuggestions.map((tp, idx) => (
                        <option key={`${tp}-${idx}`} value={tp} />
                      ))}
                    </datalist>
                  )}
                </div>

                <p className="text-[10px] text-indigo-700">
                  Tip: Mapping a lecture to its exact Book, Chapter, and Topic makes it automatically recommended inside Books Viewer, Quiz Results, and AI Study Assistant.
                </p>
              </div>
            )}

            {/* Lecture / Playlist Title */}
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

            {/* YouTube URL */}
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

            <button
              type="submit"
              disabled={saving}
              className={`w-full py-3 rounded-xl text-white text-xs font-bold transition-colors disabled:opacity-50 ${form.linkType === 'complete_playlist'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
            >
              {saving
                ? 'Saving...'
                : form.id
                  ? 'Update Lecture Mapping'
                  : form.linkType === 'complete_playlist'
                    ? 'Save Complete Subject Playlist'
                    : 'Save Chapter-Wise Lecture'}
            </button>
          </form>
        </Card>

        {/* RIGHT: SAVED PLAYLISTS & CHAPTER LECTURES */}
        <Card className="p-6 space-y-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Saved Recorded Lectures ({filteredItems.length})
              </h2>
              <p className="text-xs text-slate-500">
                Click Edit on any existing lecture to reassign it to a newly uploaded textbook, chapter, or topic without creating duplicates.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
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
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">All Subjects</option>
              {filterSubjects.map((sName) => (
                <option key={sName} value={sName}>
                  {sName}
                </option>
              ))}
            </select>

            <select
              value={filterLinkType}
              onChange={(e) => setFilterLinkType(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">All Types</option>
              <option value="complete_playlist">Complete Playlists</option>
              <option value="chapter_wise">Chapter-Wise Lectures</option>
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by class, subject, chapter, topic, or title..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading saved lectures...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
              <YoutubeIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">
                No recorded lecture links found
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const isChapter = item.linkType === 'chapter_wise';
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 hover:border-slate-300 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="primary">{item.className}</Badge>
                          <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[10px] font-bold">
                            {item.subjectName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isChapter
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-rose-100 text-rose-700'
                              }`}
                          >
                            {isChapter
                              ? 'Chapter-Wise Lecture'
                              : 'Complete Subject Playlist'}
                          </span>
                          {item.topic && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 text-[10px] font-bold">
                              <Tag className="w-2.5 h-2.5" />
                              {item.topic}
                            </span>
                          )}
                        </div>

                        {isChapter && item.chapterName && (
                          <p className="text-xs font-bold text-indigo-700">
                            {item.chapterNumber
                              ? `Chapter ${item.chapterNumber}: `
                              : ''}
                            {item.chapterName}
                          </p>
                        )}

                        <h3 className="font-bold text-sm text-slate-900 leading-snug">
                          {item.lectureTitle || item.playlistTitle}
                        </h3>

                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{item.bookName}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={item.youtubeUrl || item.playlistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                          title="Open on YouTube"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="p-2 rounded-lg bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50"
                          title="Edit / Reassign Book, Chapter & Topic"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId('')}
                              className="px-1 py-0.5 text-slate-600 text-[10px] font-semibold"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-2 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-500 truncate font-mono">
                      {item.youtubeUrl || item.playlistUrl}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}