'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Layers,
  FileText,
  Loader2,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

// Module-level caches so switching chapters of the SAME book is instant (0ms reload!)
let pdfjsLibPromise = null;
const pdfDocCache = new Map(); // bookId -> PDFDocumentProxy
const MAX_CACHED_BOOKS = 3;

async function getPdfJsLib() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist').then((lib) => {
      if (typeof window !== 'undefined' && lib.GlobalWorkerOptions) {
        lib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${lib.version}/build/pdf.worker.min.mjs`;
      }
      return lib;
    });
  }
  return pdfjsLibPromise;
}

function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return (
    localStorage.getItem('paperpilot_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

function cachePdfDoc(bookId, doc) {
  if (pdfDocCache.has(bookId)) {
    pdfDocCache.delete(bookId);
  }
  pdfDocCache.set(bookId, doc);

  // Evict oldest book if cache grows beyond limit
  if (pdfDocCache.size > MAX_CACHED_BOOKS) {
    const oldestKey = pdfDocCache.keys().next().value;
    if (oldestKey && oldestKey !== bookId) {
      const oldDoc = pdfDocCache.get(oldestKey);
      pdfDocCache.delete(oldestKey);
      try {
        oldDoc?.destroy?.();
      } catch {
        // ignore cleanup error
      }
    }
  }
}

// Lazy-rendered page component for smooth "All Pages" scroll mode
function LazyPdfPageCanvas({
  pdfDoc,
  pageNumber,
  chapterRelativeNumber,
  printedPageNumber,
  scale,
  eager = false,
  registerRef,
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(eager);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (registerRef) {
      registerRef(pageNumber, wrapperRef.current);
    }
    return () => {
      if (registerRef) registerRef(pageNumber, null);
    };
  }, [pageNumber, registerRef]);

  useEffect(() => {
    if (eager) {
      setShouldRender(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '450px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!pdfDoc || !shouldRender) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
          renderTaskRef.current = null;
        }

        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        // Cap DPR at 1.5 for crisp text + fast rendering
        const outputScale = Math.min(window.devicePixelRatio || 1, 1.5);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform =
          outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

        const task = page.render({
          canvasContext: ctx,
          transform,
          viewport,
        });
        renderTaskRef.current = task;

        await task.promise;
        if (!cancelled) {
          setRendered(true);
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          // ignore transient cancel errors
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
    };
  }, [pdfDoc, pageNumber, scale, shouldRender]);

  return (
    <div
      ref={wrapperRef}
      className="flex flex-col items-center w-full"
    >
      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium text-slate-500">
        <span>Chapter Page {chapterRelativeNumber}</span>
        <span>•</span>
        <span>PDF p.{pageNumber}</span>
        {printedPageNumber ? (
          <>
            <span>•</span>
            <span>Book p.{printedPageNumber}</span>
          </>
        ) : null}
      </div>

      <div className="relative bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden min-h-[380px] flex items-center justify-center">
        {!rendered && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/90 text-slate-400 gap-2 z-10">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            <span className="text-xs">Rendering page {pageNumber}...</span>
          </div>
        )}
        <canvas ref={canvasRef} className="block max-w-full h-auto" />
      </div>
    </div>
  );
}

export default function ChapterPdfViewer({
  bookId,
  bookTitle = 'Textbook',
  chapterNumber = 1,
  chapterTitle = '',
  startPdfPage = 1,
  endPdfPage = 1,
  printedStartPage = null,
  printedEndPage = null,
  jumpToPage = null,
  onPageChange = null,
}) {
  const containerRef = useRef(null);
  const singleCanvasRef = useRef(null);
  const singleRenderTaskRef = useRef(null);
  const pageNodeMapRef = useRef(new Map());

  const [pdfDoc, setPdfDoc] = useState(() =>
    bookId && pdfDocCache.has(bookId) ? pdfDocCache.get(bookId) : null,
  );
  const [totalBookPages, setTotalBookPages] = useState(() =>
    bookId && pdfDocCache.has(bookId)
      ? pdfDocCache.get(bookId)?.numPages || 0
      : 0,
  );
  const [loadingDoc, setLoadingDoc] = useState(
    () => Boolean(bookId) && !pdfDocCache.has(bookId),
  );
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('single'); // 'single' | 'all'
  const [scale, setScale] = useState(1.15);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Strict chapter page boundaries
  const safeStart = Math.max(1, Number(startPdfPage) || 1);
  const safeEnd = useMemo(() => {
    const rawEnd = Math.max(safeStart, Number(endPdfPage) || safeStart);
    if (totalBookPages > 0) {
      return Math.min(rawEnd, totalBookPages);
    }
    return rawEnd;
  }, [safeStart, endPdfPage, totalBookPages]);

  const chapterPages = useMemo(() => {
    const pages = [];
    for (let p = safeStart; p <= safeEnd; p++) {
      pages.push(p);
    }
    return pages;
  }, [safeStart, safeEnd]);

  const [currentPdfPage, setCurrentPdfPage] = useState(safeStart);

  // Reset active page smoothly when switching chapters (NO PDF re-download!)
  useEffect(() => {
    setCurrentPdfPage(safeStart);
  }, [bookId, safeStart, safeEnd]);

  // Notify parent when active page changes
  useEffect(() => {
    if (typeof onPageChange === 'function') {
      onPageChange(currentPdfPage);
    }
  }, [currentPdfPage, onPageChange]);

  // Load PDF document ONCE per bookId using HTTP Range streaming + module cache
  useEffect(() => {
    if (!bookId) {
      setPdfDoc(null);
      setLoadingDoc(false);
      return;
    }

    const cached = pdfDocCache.get(bookId);
    if (cached) {
      setPdfDoc(cached);
      setTotalBookPages(cached.numPages || 0);
      setLoadingDoc(false);
      setError('');
      return;
    }

    let cancelled = false;
    let loadingTask = null;

    const loadBookPdf = async () => {
      setLoadingDoc(true);
      setError('');
      try {
        const pdfjsLib = await getPdfJsLib();
        if (cancelled) return;

        const token = getAuthToken();
        const url = `/api/pdf-proxy?bookId=${encodeURIComponent(bookId)}`;

        loadingTask = pdfjsLib.getDocument({
          url,
          httpHeaders: token ? { Authorization: `Bearer ${token}` } : {},
          rangeChunkSize: 524288, // 512 KB chunks for fast byte-range streaming
          disableRange: false,
          disableStream: false,
          disableAutoFetch: true, // CRITICAL: fetch ONLY requested chapter pages!
        });

        const doc = await loadingTask.promise;
        if (cancelled) {
          // Even if user switched quickly, caching keeps it ready if they return
          cachePdfDoc(bookId, doc);
          return;
        }

        cachePdfDoc(bookId, doc);
        setPdfDoc(doc);
        setTotalBookPages(doc.numPages || 0);
        setLoadingDoc(false);
      } catch (err) {
        if (cancelled) return;
        setError(
          err?.message ||
            'Unable to load original textbook PDF. Please refresh and try again.',
        );
        setLoadingDoc(false);
      }
    };

    loadBookPdf();

    return () => {
      cancelled = true;
      // Do NOT destroy cached doc on unmount/chapter switch so switching chapters stays instant
    };
  }, [bookId]);

  // Handle jump-to-page requests from Topic cards or Quiz Review ("Read PDF p.X")
  useEffect(() => {
    if (!jumpToPage) return;
    const rawPage =
      typeof jumpToPage === 'object' && jumpToPage !== null
        ? Number(jumpToPage.page)
        : Number(jumpToPage);

    if (!Number.isFinite(rawPage) || rawPage < 1) return;

    const clamped = Math.min(Math.max(rawPage, safeStart), safeEnd);
    setCurrentPdfPage(clamped);

    if (viewMode === 'all') {
      setTimeout(() => {
        const node = pageNodeMapRef.current.get(clamped);
        if (node?.scrollIntoView) {
          node.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }, [jumpToPage, safeStart, safeEnd, viewMode]);

  // Render single active page + silently pre-warm next page in background
  useEffect(() => {
    if (!pdfDoc || viewMode !== 'single') return;

    let cancelled = false;
    const clampedPage = Math.min(Math.max(currentPdfPage, safeStart), safeEnd);

    const renderSinglePage = async () => {
      setRenderingPage(true);
      try {
        if (singleRenderTaskRef.current) {
          try {
            singleRenderTaskRef.current.cancel();
          } catch {
            // ignore
          }
          singleRenderTaskRef.current = null;
        }

        const page = await pdfDoc.getPage(clampedPage);
        if (cancelled) return;

        const canvas = singleCanvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        const outputScale = Math.min(window.devicePixelRatio || 1, 1.5);
        const viewport = page.getViewport({ scale });

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform =
          outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

        const task = page.render({
          canvasContext: ctx,
          transform,
          viewport,
        });
        singleRenderTaskRef.current = task;

        await task.promise;
        if (!cancelled) {
          setRenderingPage(false);

          // Pre-warm next page silently so clicking "Next" feels instant
          if (clampedPage + 1 <= safeEnd) {
            pdfDoc.getPage(clampedPage + 1).catch(() => {});
          }
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setRenderingPage(false);
        }
      }
    };

    renderSinglePage();

    return () => {
      cancelled = true;
      if (singleRenderTaskRef.current) {
        try {
          singleRenderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        singleRenderTaskRef.current = null;
      }
    };
  }, [pdfDoc, viewMode, currentPdfPage, scale, safeStart, safeEnd]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // fallback if fullscreen blocked
    }
  }, []);

  const registerPageNode = useCallback((pageNum, el) => {
    if (el) {
      pageNodeMapRef.current.set(pageNum, el);
    } else {
      pageNodeMapRef.current.delete(pageNum);
    }
  }, []);

  const goPrev = () => setCurrentPdfPage((p) => Math.max(safeStart, p - 1));
  const goNext = () => setCurrentPdfPage((p) => Math.min(safeEnd, p + 1));
  const zoomOut = () => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))));
  const zoomIn = () => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))));
  const zoomReset = () => setScale(1.15);

  const getPrintedPageFor = (pdfPage) => {
    if (!printedStartPage) return null;
    const offset = pdfPage - safeStart;
    return Number(printedStartPage) + offset;
  };

  const chapterRelativeIndex = Math.max(1, currentPdfPage - safeStart + 1);
  const totalChapterPages = chapterPages.length;
  const printedRangeLabel =
    printedStartPage && printedEndPage
      ? `Book p.${printedStartPage}–${printedEndPage}`
      : `Book p.${safeStart}–${safeEnd}`;

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm flex flex-col ${
        isFullscreen ? 'h-screen w-screen rounded-none' : ''
      }`}
    >
      {/* Top Dark Toolbar */}
      <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-indigo-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-sm text-white truncate">
                Chapter {chapterNumber}: {chapterTitle || 'Selected Chapter'}
              </h3>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                Original Textbook PDF
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {bookTitle} • {totalChapterPages} Chapter Pages (PDF p.{safeStart}–
              {safeEnd} • {printedRangeLabel})
            </p>
          </div>
        </div>

        {/* Viewer Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Single vs All Pages Toggle */}
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
                viewMode === 'single'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Single
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
                viewMode === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              All ({totalChapterPages})
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center bg-slate-800 rounded-lg px-1.5 py-1 border border-slate-700 gap-1">
            <button
              type="button"
              onClick={zoomOut}
              title="Zoom Out"
              className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={zoomReset}
              title="Reset Zoom"
              className="text-xs font-medium text-slate-200 px-1.5 hover:text-white"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={zoomIn}
              title="Zoom In"
              className="p-1 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div
        className={`relative overflow-auto bg-slate-100/90 flex-1 ${
          isFullscreen ? 'h-[calc(100vh-112px)]' : 'h-[540px]'
        }`}
      >
        {loadingDoc ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
            <p className="text-sm font-semibold text-slate-800">
              Streaming original textbook pages...
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Loading Chapter {chapterNumber} (PDF pages {safeStart}–{safeEnd}) — cached for instant chapter switching
            </p>
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <AlertCircle className="w-8 h-8 text-rose-500 mb-2" />
            <p className="text-sm font-semibold text-slate-800">{error}</p>
            <button
              type="button"
              onClick={() => {
                pdfDocCache.delete(bookId);
                setPdfDoc(null);
                setError('');
                setLoadingDoc(true);
                window.location.reload();
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry Loading PDF
            </button>
          </div>
        ) : viewMode === 'single' ? (
          <div className="min-h-full flex flex-col items-center justify-start p-4">
            <div className="relative bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
              {renderingPage && (
                <div className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-medium">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Loading p.{currentPdfPage}...
                </div>
              )}
              <canvas ref={singleCanvasRef} className="block max-w-full h-auto" />
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-5 flex flex-col items-center">
            {chapterPages.map((p, idx) => (
              <LazyPdfPageCanvas
                key={`${bookId}-${p}`}
                pdfDoc={pdfDoc}
                pageNumber={p}
                chapterRelativeNumber={idx + 1}
                printedPageNumber={getPrintedPageFor(p)}
                scale={scale}
                eager={idx < 2 || p === currentPdfPage}
                registerRef={registerPageNode}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-slate-500">
          Showing strictly Chapter {chapterNumber} boundaries (PDF p.{safeStart}–
          {safeEnd}). Other chapters are excluded.
        </div>

        {viewMode === 'single' && !loadingDoc && !error ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPdfPage <= safeStart}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>

            <select
              value={currentPdfPage}
              onChange={(e) => setCurrentPdfPage(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {chapterPages.map((p, i) => (
                <option key={p} value={p}>
                  Page {i + 1} / {totalChapterPages} (PDF p.{p})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={goNext}
              disabled={currentPdfPage >= safeEnd}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-indigo-600 font-medium">
            Original uploaded file • Zero AI-rewritten pages
          </span>
        )}
      </div>
    </div>
  );
}