'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Search,
  BookOpen,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';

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
const DEFAULT_SUBJECTS = [
  'Physics',
  'Biology',
  'Chemistry',
  'Mathematics',
  'Computer Science',
  'English',
  'Urdu',
  'Pakistan Studies',
  'Islamiat',
];

function validateYoutubePlaylistUrlClient(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return 'YouTube Playlist URL is required.';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');
    if (
      host !== 'youtube.com' &&
      host !== 'youtu.be' &&
      host !== 'music.youtube.com'
    ) {
      return 'Only valid YouTube URLs (youtube.com or youtu.be) are allowed.';
    }
    const listId = (parsed.searchParams.get('list') || '').trim();
    if (!listId || !/^[a-zA-Z0-9_-]{10,}$/.test(listId)) {
      return 'URL must be a YouTube Playlist link containing a valid "list=" parameter.';
    }
    return '';
  } catch {
    return 'Please enter a valid URL starting with https://';
  }
}

export default function AdminPlaylistsManager() {
  const [playlists, setPlaylists] = useState([]);
  const [books, setBooks] = useState([]);
  const [classes, setClasses] = useState(DEFAULT_CLASSES);
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [loading, setLoading] = useState(true);

  const [className, setClassName] = useState('Class 9');
  const [subjectName, setSubjectName] = useState('Physics');
  const [selectedBookOption, setSelectedBookOption] = useState('DEFAULT');
  const [customBookName, setCustomBookName] = useState('');
  const [playlistTitle, setPlaylistTitle] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [filterClass, setFilterClass] = useState('ALL');
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/playlists/admin');
      setPlaylists(res?.playlists || []);
      setBooks(res?.books || []);
      if (res?.classes?.length) setClasses(res.classes);
      if (res?.subjects?.length) setSubjects(res.subjects);
    } catch (err) {
      setError(err.message || 'Failed to load YouTube playlists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const matchingBooks = useMemo(() => {
    return books.filter(
      (b) =>
        b.className?.toLowerCase() === className.toLowerCase() &&
        b.subjectName?.toLowerCase() === subjectName.toLowerCase(),
    );
  }, [books, className, subjectName]);

  const resetForm = () => {
    setEditingId(null);
    setClassName('Class 9');
    setSubjectName('Physics');
    setSelectedBookOption('DEFAULT');
    setCustomBookName('');
    setPlaylistTitle('');
    setPlaylistUrl('');
    setError('');
  };

  const handleEdit = (item) => {
    setError('');
    setSuccess('');
    setEditingId(item.id);
    setClassName(item.className);
    setSubjectName(item.subjectName);
    setPlaylistTitle(item.playlistTitle || '');
    setPlaylistUrl(item.playlistUrl || '');

    const matchingBook = books.find(
      (b) => b.id === item.bookId || b.title === item.bookName,
    );
    if (matchingBook) {
      setSelectedBookOption(matchingBook.id);
      setCustomBookName('');
    } else if (
      item.bookName === `${item.className} ${item.subjectName} Textbook`
    ) {
      setSelectedBookOption('DEFAULT');
      setCustomBookName('');
    } else {
      setSelectedBookOption('CUSTOM');
      setCustomBookName(item.bookName || '');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const urlErr = validateYoutubePlaylistUrlClient(playlistUrl);
    if (urlErr) {
      setError(urlErr);
      return;
    }

    let resolvedBookId = null;
    let resolvedBookName = `${className} ${subjectName} Textbook`;

    if (selectedBookOption === 'CUSTOM') {
      if (!customBookName.trim()) {
        setError('Please enter a book name.');
        return;
      }
      resolvedBookName = customBookName.trim();
    } else if (selectedBookOption !== 'DEFAULT') {
      const found = books.find((b) => b.id === selectedBookOption);
      if (found) {
        resolvedBookId = found.id;
        resolvedBookName = found.title;
      }
    }

    setSaving(true);
    try {
      const payload = {
        className,
        subjectName,
        bookId: resolvedBookId,
        bookName: resolvedBookName,
        playlistTitle:
          playlistTitle.trim() ||
          `Complete ${className} ${subjectName} Playlist`,
        playlistUrl: playlistUrl.trim(),
      };

      if (editingId) {
        await apiFetch(`/playlists/admin/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('YouTube playlist updated successfully!');
      } else {
        await apiFetch('/playlists/admin', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('YouTube playlist added and published to Student Portal!');
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save playlist.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/playlists/admin/${id}`, { method: 'DELETE' });
      setSuccess('Playlist deleted successfully.');
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete playlist.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredPlaylists = useMemo(() => {
    return playlists.filter((p) => {
      if (filterClass !== 'ALL' && p.className !== filterClass) return false;
      if (filterSubject !== 'ALL' && p.subjectName !== filterSubject)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.playlistTitle?.toLowerCase().includes(q) ||
          p.bookName?.toLowerCase().includes(q) ||
          p.subjectName?.toLowerCase().includes(q) ||
          p.className?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [playlists, filterClass, filterSubject, searchQuery]);

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button onClick={() => setError('')} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {success}
          </span>
          <button onClick={() => setSuccess('')} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <YoutubeIcon className="w-5 h-5 text-red-600" />
              {editingId ? 'Edit YouTube Playlist' : 'Add YouTube Playlist'}
            </h2>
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

          <p className="text-xs text-slate-500">
            Attach a complete YouTube playlist for each Class, Subject, and Book. No video files are uploaded or hosted.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Class *
              </label>
              <select
                value={className}
                onChange={(e) => {
                  setClassName(e.target.value);
                  setSelectedBookOption('DEFAULT');
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800"
              >
                {classes.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Subject *
              </label>
              <select
                value={subjectName}
                onChange={(e) => {
                  setSubjectName(e.target.value);
                  setSelectedBookOption('DEFAULT');
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Relevant Book *
            </label>
            <select
              value={selectedBookOption}
              onChange={(e) => setSelectedBookOption(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800"
            >
              <option value="DEFAULT">
                {className} {subjectName} Textbook (Standard)
              </option>
              {matchingBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                  {b.board ? ` (${b.board})` : ''}
                </option>
              ))}
              <option value="CUSTOM">+ Enter Custom Book Name</option>
            </select>
          </div>

          {selectedBookOption === 'CUSTOM' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Custom Book Name *
              </label>
              <input
                type="text"
                value={customBookName}
                onChange={(e) => setCustomBookName(e.target.value)}
                placeholder={`e.g. ${className} ${subjectName} PTB New Edition`}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                required
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              YouTube Playlist URL *
            </label>
            <input
              type="url"
              value={playlistUrl}
              onChange={(e) => setPlaylistUrl(e.target.value)}
              placeholder="https://youtube.com/playlist?list=PL..."
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
              required
            />
            <p className="text-[11px] text-slate-400">
              Must be a valid YouTube playlist URL containing <code>list=</code>.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Playlist Title (Optional)
            </label>
            <input
              type="text"
              value={playlistTitle}
              onChange={(e) => setPlaylistTitle(e.target.value)}
              placeholder={`e.g. Complete ${className} ${subjectName} Video Lectures`}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            {saving
              ? 'Saving Playlist...'
              : editingId
                ? 'Update Playlist'
                : 'Save YouTube Playlist'}
          </button>
        </form>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Saved YouTube Playlists ({filteredPlaylists.length})
              </h2>
              <p className="text-xs text-slate-500">
                Students see these playlists immediately in Recorded Lectures.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
              >
                <option value="ALL">All Classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by class, subject, book, or title..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading YouTube playlists...
            </div>
          ) : filteredPlaylists.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-xl">
              <YoutubeIcon className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                No playlists found
              </p>
              <p className="text-xs text-slate-500">
                Add a subject YouTube playlist using the form on the left.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {filteredPlaylists.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                          {item.className}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {item.subjectName}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.playlistTitle}
                      </h3>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">{item.bookName}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={item.playlistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                        title="Open Playlist on YouTube"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                        title="Edit Playlist"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700"
                          >
                            {deletingId === item.id ? '...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-2 rounded-lg bg-slate-100 text-rose-600 hover:bg-rose-50"
                          title="Delete Playlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 truncate bg-slate-50 px-3 py-1.5 rounded-lg">
                    {item.playlistUrl}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}