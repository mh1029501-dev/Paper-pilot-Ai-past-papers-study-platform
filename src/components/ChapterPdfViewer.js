'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Loader2,
  AlertCircle,
  FileText,
  Layers,
} from 'lucide-react';
import { API_BASE, getStoredToken } from '@/lib/apiclient';

function PdfPageCanvas({ pdfDoc, pageNumber, scale, chapterPageIndex, totalChapterPages }) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      setRendering(true);

      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) setRendering(false);
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden max-w-full">
        {rendering && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center z-10 min-h-[260px]">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600">
              <Loader2 className="w-4 h-4 animate-spin" />
              Rendering original page...
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="block max-w-full h-auto" />
      </div>
      <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-medium text-slate-600">
        <span>
          Chapter Page {chapterPageIndex} of {totalChapterPages}
        </span>
        <span className="text-slate-300">•</span>
        <span>Original PDF Page {pageNumber}</span>
      </div>
    </div>
  );
}

export default function ChapterPdfViewer({
  bookId,
  bookTitle,
  chapterNumber,
  chapterTitle,
  startPdfPage,
  endPdfPage,
  printedStartPage,
  printedEndPage,
  jumpToPage,
}) {
  const containerRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const safeStart = Math.max(1, Number(startPdfPage) || 1);
  const safeEnd = Math.max(safeStart, Number(endPdfPage) || safeStart);
  const chapterPages = [];
  for (let p = safeStart; p <= safeEnd; p++) {
    chapterPages.push(p);
  }

  const [currentPdfPage, setCurrentPdfPage] = useState(safeStart);
  const [scale, setScale] = useState(1.15);
  const [viewMode, setViewMode] = useState('single'); // 'single' | 'scroll'
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Reset current page when chapter changes
  useEffect(() => {
    setCurrentPdfPage(safeStart);
  }, [bookId, safeStart, safeEnd]);

  // Respond to external jumpToPage requests (e.g. clicking "Read Page" on a topic or quiz review)
  useEffect(() => {
    if (!jumpToPage || !jumpToPage.page) return;
    const target = Math.max(safeStart, Math.min(safeEnd, Number(jumpToPage.page)));
    setCurrentPdfPage(target);
    if (viewMode === 'scroll') {
      const el = document.getElementById(`chapter-pdf-page-${target}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [jumpToPage, safeStart, safeEnd, viewMode]);

  // Load original PDF strictly via authenticated proxy
  useEffect(() => {
    if (!bookId) return;
    let active = true;
    let loadedDoc = null;

    async function loadPdfDocument() {
      setLoadingPdf(true);
      setPdfError('');
      setPdfDoc(null);

      try {
        const token = getStoredToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        let res = await fetch(
          `/api/pdf-proxy?bookId=${encodeURIComponent(bookId)}`,
          { headers },
        );

        if (!res.ok) {
          // Fallback to direct backend authenticated PDF stream
          res = await fetch(
            `${API_BASE}/textbook-quiz/books/${encodeURIComponent(bookId)}/pdf`,
            { headers },
          );
        }

        if (!res.ok) {
          throw new Error(
            'Could not load original textbook PDF. Please check your login session or contact Admin.',
          );
        }

        const arrayBuffer = await res.arrayBuffer();
        if (!active) return;

        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer),
        });
        loadedDoc = await loadingTask.promise;

        if (!active) {
          loadedDoc.destroy();
          return;
        }

        setPdfDoc(loadedDoc);
      } catch (err) {
        if (active) {
          setPdfError(err?.message || 'Failed to load original textbook PDF.');
        }
      } finally {
        if (active) setLoadingPdf(false);
      }
    }

    loadPdfDocument();

    return () => {
      active = false;
      if (loadedDoc) {
        try {
          loadedDoc.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [bookId]);

  // Adjust default zoom slightly for mobile screens
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setScale(0.75);
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const totalInChapter = chapterPages.length;
  const currentIndexInChapter = Math.max(
    1,
    Math.min(totalInChapter, currentPdfPage - safeStart + 1),
  );

  const clampedMaxPdfPage = pdfDoc
    ? Math.min(safeEnd, pdfDoc.numPages)
    : safeEnd;
  const validChapterPages = chapterPages.filter((p) => p <= clampedMaxPdfPage);

  return (
    <div
      ref={containerRef}
      className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none flex flex-col' : ''
      }`}
    >
      {/* Viewer Top Bar */}
      <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-indigo-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold truncate">
                Chapter {chapterNumber}: {chapterTitle}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                Original Textbook PDF
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {bookTitle} • {totalInChapter} Chapter Pages (PDF p.{safeStart}–{safeEnd}
              {printedStartPage ? ` • Book p.${printedStartPage}–${printedEndPage}` : ''})
            </p>
          </div>
        </div>

        {/* Viewer Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                viewMode === 'single'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Single Page View"
            >
              <FileText className="w-3.5 h-3.5" />
              Single
            </button>
            <button
              type="button"
              onClick={() => setViewMode('scroll')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                viewMode === 'scroll'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="All Chapter Pages Scroll View"
            >
              <Layers className="w-3.5 h-3.5" />
              All ({validChapterPages.length})
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="inline-flex items-center rounded-lg bg-slate-800 border border-slate-700">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
              className="p-1.5 text-slate-300 hover:text-white"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setScale(1.15)}
              className="px-2 text-[11px] font-semibold text-slate-200 hover:text-white"
              title="Reset Zoom"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
              className="p-1.5 text-slate-300 hover:text-white"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
            title={isFullscreen ? 'Exit Fullscreen' : 'Full-Screen Reading'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Single-Page Navigation Bar */}
      {viewMode === 'single' && pdfDoc && !loadingPdf && !pdfError && (
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentPdfPage <= safeStart}
            onClick={() => setCurrentPdfPage((p) => Math.max(safeStart, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Page
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <span>Chapter Page</span>
            <select
              value={currentPdfPage}
              onChange={(e) => setCurrentPdfPage(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-indigo-700"
            >
              {validChapterPages.map((p, idx) => (
                <option key={p} value={p}>
                  {idx + 1} / {validChapterPages.length} (PDF p.{p})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={currentPdfPage >= clampedMaxPdfPage}
            onClick={() =>
              setCurrentPdfPage((p) => Math.min(clampedMaxPdfPage, p + 1))
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            Next Page
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PDF Canvas Area */}
      <div
        className={`bg-slate-100/90 overflow-auto p-4 sm:p-6 ${
          isFullscreen ? 'flex-1' : 'max-h-[680px]'
        }`}
      >
        {loadingPdf ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-700">
              Loading original textbook pages...
            </p>
            <p className="text-xs text-slate-500">
              Preparing Chapter {chapterNumber} (PDF pages {safeStart}–{safeEnd})
            </p>
          </div>
        ) : pdfError ? (
          <div className="py-12 px-4 max-w-md mx-auto text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900">
              Unable to display PDF pages
            </p>
            <p className="text-xs text-slate-600">{pdfError}</p>
          </div>
        ) : pdfDoc ? (
          viewMode === 'single' ? (
            <PdfPageCanvas
              pdfDoc={pdfDoc}
              pageNumber={Math.min(currentPdfPage, clampedMaxPdfPage)}
              scale={scale}
              chapterPageIndex={currentIndexInChapter}
              totalChapterPages={validChapterPages.length}
            />
          ) : (
            <div className="space-y-6">
              {validChapterPages.map((pdfPageNum, idx) => (
                <div
                  key={pdfPageNum}
                  id={`chapter-pdf-page-${pdfPageNum}`}
                  className="scroll-mt-4"
                >
                  <PdfPageCanvas
                    pdfDoc={pdfDoc}
                    pageNumber={pdfPageNum}
                    scale={scale}
                    chapterPageIndex={idx + 1}
                    totalChapterPages={validChapterPages.length}
                  />
                </div>
              ))}
            </div>
          )
        ) : null}
      </div>

      {/* Clear Chapter Boundary Footer */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Showing strictly Chapter {chapterNumber} boundaries (PDF p.{safeStart}–{clampedMaxPdfPage}). Other chapters are excluded.
        </span>
        <span className="font-medium text-indigo-600">
          Original uploaded file • Zero AI-rewritten pages
        </span>
      </div>
    </div>
  );
}