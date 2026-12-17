'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    Flame,
    BookOpen,
    Search,
    Sparkles,
    Bot,
    FileText,
    Layers,
    Loader2,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    X,
    TrendingUp,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';
import ChapterPdfViewer from '@/components/ChapterPdfViewer';

export default function ImportantTopicsPage() {
    const [catalogClasses, setCatalogClasses] = useState([]);
    const [selectedClassName, setSelectedClassName] = useState('');
    const [selectedBookId, setSelectedBookId] = useState('');

    const [chapters, setChapters] = useState([]);
    const [bookChaptersMeta, setBookChaptersMeta] = useState([]);
    const [pastPaperAnalysis, setPastPaperAnalysis] = useState(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedChapterFilter, setSelectedChapterFilter] = useState('ALL');
    const [loadingCatalog, setLoadingCatalog] = useState(true);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [error, setError] = useState('');

    // PDF Modal
    const [pdfModal, setPdfModal] = useState(null);

    const loadCatalog = useCallback(async () => {
        setLoadingCatalog(true);
        setError('');
        try {
            const res = await apiFetch('/study-assistant/catalog');
            const clsList = Array.isArray(res?.classes) ? res.classes : [];
            setCatalogClasses(clsList);

            if (clsList.length > 0) {
                const defaultCls =
                    clsList.find((c) => c.className === res?.defaultClassName) ||
                    clsList[0];
                setSelectedClassName(defaultCls.className);
                setSelectedBookId(defaultCls.books?.[0]?.id || '');
            }
        } catch (err) {
            setError(err.message || 'Could not load uploaded textbooks.');
        } finally {
            setLoadingCatalog(false);
        }
    }, []);

    useEffect(() => {
        loadCatalog();
    }, [loadCatalog]);

    const activeClassObj = useMemo(
        () =>
            catalogClasses.find((c) => c.className === selectedClassName) ||
            catalogClasses[0] ||
            null,
        [catalogClasses, selectedClassName],
    );

    const availableBooks = useMemo(
        () => (Array.isArray(activeClassObj?.books) ? activeClassObj.books : []),
        [activeClassObj],
    );

    const activeBookObj = useMemo(
        () =>
            availableBooks.find((b) => b.id === selectedBookId) ||
            availableBooks[0] ||
            null,
        [availableBooks, selectedBookId],
    );

    const loadBookImportantData = useCallback(async (book) => {
        if (!book?.id) {
            setChapters([]);
            setBookChaptersMeta([]);
            setPastPaperAnalysis(null);
            return;
        }

        setLoadingDetails(true);
        setError('');
        setSelectedChapterFilter('ALL');

        try {
            const [syncRes, bookRes, ppRes] = await Promise.allSettled([
                apiFetch(`/study-assistant/books/${book.id}/chapters`),
                apiFetch(`/books/student/${book.id}`),
                apiFetch(
                    `/past-papers/combined-analysis?className=${encodeURIComponent(
                        book.className || '',
                    )}&subject=${encodeURIComponent(book.subjectName || '')}`,
                ),
            ]);

            setChapters(
                syncRes.status === 'fulfilled' && Array.isArray(syncRes.value?.chapters)
                    ? syncRes.value.chapters
                    : [],
            );
            setBookChaptersMeta(
                bookRes.status === 'fulfilled' && Array.isArray(bookRes.value?.chapters)
                    ? bookRes.value.chapters
                    : [],
            );
            setPastPaperAnalysis(
                ppRes.status === 'fulfilled' && ppRes.value ? ppRes.value : null,
            );
        } catch (err) {
            setError(err.message || 'Could not load important topics.');
        } finally {
            setLoadingDetails(false);
        }
    }, []);

    useEffect(() => {
        if (activeBookObj?.id) {
            loadBookImportantData(activeBookObj);
        }
    }, [activeBookObj, loadBookImportantData]);

    // Merge synced chapter data + board exam importantTopics
    const enrichedChapters = useMemo(() => {
        const metaMap = new Map();
        for (const m of bookChaptersMeta) {
            metaMap.set(m.id, m);
            metaMap.set(String(m.number), m);
        }

        return chapters.map((ch) => {
            const meta = metaMap.get(ch.id) || metaMap.get(String(ch.number)) || {};
            const extractedTopics = Array.isArray(ch.extractedTopics)
                ? ch.extractedTopics
                : [];
            const highlightedNames = Array.isArray(meta.importantTopics)
                ? meta.importantTopics
                : [];

            const topicCards =
                extractedTopics.length > 0
                    ? extractedTopics.map((tp, idx) => ({
                        id: tp.id || `${ch.id}-${idx}`,
                        name: tp.topicName,
                        summary: tp.summary || '',
                        subtopics: tp.subtopics || [],
                        startPdfPage: tp.startPdfPage || ch.startPdfPage,
                        endPdfPage: tp.endPdfPage || ch.endPdfPage,
                        definitionsCount: tp.definitionsCount || 0,
                        formulasCount: tp.formulasCount || 0,
                        isHighPriority:
                            highlightedNames.some(
                                (h) =>
                                    h.toLowerCase().includes(tp.topicName.toLowerCase()) ||
                                    tp.topicName.toLowerCase().includes(h.toLowerCase()),
                            ) || idx < 3,
                    }))
                    : Array.from(
                        new Set([
                            ...highlightedNames,
                            ...(Array.isArray(ch.topics) ? ch.topics : []),
                        ]),
                    ).map((name, idx) => ({
                        id: `${ch.id}-txt-${idx}`,
                        name,
                        summary: '',
                        subtopics: [],
                        startPdfPage: ch.startPdfPage,
                        endPdfPage: ch.endPdfPage,
                        definitionsCount: 0,
                        formulasCount: 0,
                        isHighPriority: idx < 4,
                    }));

            return {
                ...ch,
                overview: ch.overview || meta.overview || '',
                highlightedNames,
                topicCards,
            };
        });
    }, [chapters, bookChaptersMeta]);

    const filteredChapters = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return enrichedChapters
            .filter(
                (ch) =>
                    selectedChapterFilter === 'ALL' || ch.id === selectedChapterFilter,
            )
            .map((ch) => {
                if (!q) return ch;
                const chMatches =
                    ch.title.toLowerCase().includes(q) ||
                    ch.overview.toLowerCase().includes(q);
                const matchingTopics = ch.topicCards.filter(
                    (tp) =>
                        tp.name.toLowerCase().includes(q) ||
                        tp.summary.toLowerCase().includes(q) ||
                        (tp.subtopics || []).some((s) => s.toLowerCase().includes(q)),
                );
                if (chMatches) return ch;
                if (matchingTopics.length > 0) {
                    return { ...ch, topicCards: matchingTopics };
                }
                return null;
            })
            .filter(Boolean);
    }, [enrichedChapters, selectedChapterFilter, searchQuery]);

    const totalTopicsCount = useMemo(
        () =>
            enrichedChapters.reduce((sum, ch) => sum + ch.topicCards.length, 0),
        [enrichedChapters],
    );

    const pastPaperTopics = useMemo(() => {
        if (!pastPaperAnalysis) return [];
        const list =
            pastPaperAnalysis.importantTopics ||
            pastPaperAnalysis.highFrequencyTopics ||
            pastPaperAnalysis.repeatedQuestions ||
            [];
        return Array.isArray(list) ? list.slice(0, 12) : [];
    }, [pastPaperAnalysis]);

    return (
        <div className="space-y-6">
            {/* HEADER BANNER */}
            <div className="rounded-3xl bg-gradient-to-r from-amber-500 via-orange-600 to-rose-600 p-6 sm:p-8 text-white shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold">
                            <Flame className="w-4 h-4" />
                            Board Exam Focus
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold">
                            Important Topics &amp; Key Exam Concepts
                        </h1>
                        <p className="text-xs sm:text-sm text-amber-50 max-w-2xl">
                            Explore chapter-wise high-priority textbook topics, key definitions, formulas, and board exam highlights — jump straight to the AI Tutor or Practice Quiz with 1 click.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => activeBookObj && loadBookImportantData(activeBookObj)}
                        className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold"
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 ${loadingDetails ? 'animate-spin' : ''}`}
                        />
                        Refresh Topics
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                    </span>
                    <button type="button" onClick={() => setError('')}>
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* SELECTOR BAR */}
            <Card className="p-4 sm:p-5 space-y-4">
                {loadingCatalog ? (
                    <div className="py-4 text-xs text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                        Loading uploaded textbooks...
                    </div>
                ) : catalogClasses.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                        No uploaded textbooks found yet. Ask Admin to upload a textbook PDF first.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                1. Class
                            </label>
                            <select
                                value={selectedClassName}
                                onChange={(e) => {
                                    const newCls = e.target.value;
                                    setSelectedClassName(newCls);
                                    const obj = catalogClasses.find(
                                        (c) => c.className === newCls,
                                    );
                                    setSelectedBookId(obj?.books?.[0]?.id || '');
                                }}
                                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                            >
                                {catalogClasses.map((cls) => (
                                    <option key={cls.className} value={cls.className}>
                                        {cls.className} ({cls.booksCount}{' '}
                                        {cls.booksCount === 1 ? 'book' : 'books'})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                2. Subject &amp; Textbook
                            </label>
                            <select
                                value={activeBookObj?.id || ''}
                                onChange={(e) => setSelectedBookId(e.target.value)}
                                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                            >
                                {availableBooks.map((bk) => (
                                    <option key={bk.id} value={bk.id}>
                                        {bk.subjectName} — {bk.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                3. Filter Chapter
                            </label>
                            <select
                                value={selectedChapterFilter}
                                onChange={(e) => setSelectedChapterFilter(e.target.value)}
                                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                            >
                                <option value="ALL">
                                    All Chapters ({enrichedChapters.length})
                                </option>
                                {enrichedChapters.map((ch) => (
                                    <option key={ch.id} value={ch.id}>
                                        Ch {ch.number}: {ch.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                4. Search Topic
                            </label>
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search topic, formula, chapter..."
                                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </Card>

            {/* STATS SUMMARY */}
            {activeBookObj && !loadingDetails && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Card className="p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <Layers className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">
                                Synced Chapters
                            </p>
                            <p className="text-lg font-extrabold text-slate-900">
                                {enrichedChapters.length} Chapters
                            </p>
                        </div>
                    </Card>

                    <Card className="p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <Flame className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">
                                Important Topics Extracted
                            </p>
                            <p className="text-lg font-extrabold text-slate-900">
                                {totalTopicsCount} Topics
                            </p>
                        </div>
                    </Card>

                    <Card className="p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">
                                Board Past Paper Insights
                            </p>
                            <p className="text-lg font-extrabold text-slate-900">
                                {pastPaperTopics.length > 0
                                    ? `${pastPaperTopics.length} High-Weightage`
                                    : 'Textbook Grounded'}
                            </p>
                        </div>
                    </Card>
                </div>
            )}

            {/* BOARD PAST PAPER HIGH-PRIORITY HIGHLIGHTS (IF AVAILABLE) */}
            {pastPaperTopics.length > 0 && !loadingDetails && (
                <Card className="p-5 border-amber-200 bg-amber-50/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                            <Flame className="w-4 h-4 text-orange-600" />
                            Most Repeated in Board Past Papers ({activeBookObj?.className}{' '}
                            {activeBookObj?.subjectName})
                        </h2>
                        <Link
                            href="/past-papers"
                            className="text-xs font-bold text-indigo-600 hover:underline"
                        >
                            View Past Paper Analysis →
                        </Link>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {pastPaperTopics.map((item, idx) => {
                            const label =
                                typeof item === 'string'
                                    ? item
                                    : item?.topic || item?.question || item?.title || '';
                            if (!label) return null;
                            return (
                                <span
                                    key={idx}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-xs font-bold text-slate-800"
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    {label}
                                </span>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* CHAPTER-WISE IMPORTANT TOPICS */}
            {loadingDetails ? (
                <div className="py-16 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    Loading chapter topics from textbook...
                </div>
            ) : filteredChapters.length === 0 ? (
                <Card className="p-10 text-center text-xs text-slate-500">
                    No chapters or matching topics found for this textbook yet.
                </Card>
            ) : (
                <div className="space-y-4">
                    {filteredChapters.map((ch) => (
                        <Card key={ch.id} className="p-5 sm:p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <Badge variant="primary">Chapter {ch.number}</Badge>
                                        <span className="text-[11px] font-semibold text-slate-500">
                                            PDF Pages {ch.startPdfPage}–{ch.endPdfPage}
                                        </span>
                                    </div>
                                    <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
                                        {ch.title}
                                    </h2>
                                    {ch.overview && (
                                        <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
                                            {ch.overview}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setPdfModal(ch)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                                    >
                                        <FileText className="w-3.5 h-3.5 text-indigo-600" />
                                        Read PDF
                                    </button>

                                    <Link
                                        href={`/assistant?className=${encodeURIComponent(
                                            activeBookObj?.className || '',
                                        )}&bookId=${encodeURIComponent(
                                            activeBookObj?.id || '',
                                        )}&chapterId=${encodeURIComponent(ch.id)}`}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                                    >
                                        <Bot className="w-3.5 h-3.5" />
                                        Ask AI Tutor
                                    </Link>

                                    <Link
                                        href="/quiz"
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                    >
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Practice Quiz
                                    </Link>
                                </div>
                            </div>

                            {ch.topicCards.length === 0 ? (
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                                    <span>
                                        Detailed topics will appear here automatically once this chapter is opened in AI Study Assistant or synced in Admin Panel.
                                    </span>
                                    <Link
                                        href={`/assistant?className=${encodeURIComponent(
                                            activeBookObj?.className || '',
                                        )}&bookId=${encodeURIComponent(
                                            activeBookObj?.id || '',
                                        )}&chapterId=${encodeURIComponent(ch.id)}`}
                                        className="font-bold text-indigo-600 hover:underline"
                                    >
                                        Open Chapter in AI Assistant →
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {ch.topicCards.map((tp) => (
                                        <div
                                            key={tp.id}
                                            className={`p-4 rounded-2xl border space-y-2 ${tp.isHighPriority
                                                    ? 'bg-amber-50/40 border-amber-200'
                                                    : 'bg-slate-50/70 border-slate-200'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                                                    {tp.isHighPriority && (
                                                        <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                                                    )}
                                                    <span>{tp.name}</span>
                                                </h3>
                                                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0">
                                                    p.{tp.startPdfPage}
                                                </span>
                                            </div>

                                            {tp.summary && (
                                                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                                                    {tp.summary}
                                                </p>
                                            )}

                                            {Array.isArray(tp.subtopics) && tp.subtopics.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {tp.subtopics.slice(0, 4).map((sub, sIdx) => (
                                                        <span
                                                            key={sIdx}
                                                            className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-600"
                                                        >
                                                            {sub}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                                                    {tp.definitionsCount > 0 && (
                                                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                                            {tp.definitionsCount} Definitions
                                                        </span>
                                                    )}
                                                    {tp.formulasCount > 0 && (
                                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                                            {tp.formulasCount} Formulas
                                                        </span>
                                                    )}
                                                </div>

                                                <Link
                                                    href={`/assistant?className=${encodeURIComponent(
                                                        activeBookObj?.className || '',
                                                    )}&bookId=${encodeURIComponent(
                                                        activeBookObj?.id || '',
                                                    )}&chapterId=${encodeURIComponent(ch.id)}`}
                                                    className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                                                >
                                                    <BookOpen className="w-3 h-3" />
                                                    Explain Topic →
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            {/* CHAPTER PDF MODAL VIEWER */}
            {pdfModal && activeBookObj && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
                    onClick={() => setPdfModal(null)}
                >
                    <div
                        className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-100">
                            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 truncate">
                                {activeBookObj.title} — Chapter {pdfModal.number}:{' '}
                                {pdfModal.title}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPdfModal(null)}
                                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <ChapterPdfViewer
                            bookId={activeBookObj.id}
                            bookTitle={activeBookObj.title}
                            chapterNumber={pdfModal.number}
                            chapterTitle={pdfModal.title}
                            startPdfPage={pdfModal.startPdfPage}
                            endPdfPage={pdfModal.endPdfPage}
                            printedStartPage={pdfModal.printedStartPage}
                            printedEndPage={pdfModal.printedEndPage}
                            jumpToPage={pdfModal.startPdfPage}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}