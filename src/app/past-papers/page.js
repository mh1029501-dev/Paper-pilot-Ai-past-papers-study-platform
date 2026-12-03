'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Upload,
  Eye,
  Sparkles,
  TrendingUp,
  Activity,
  Check,
  Download,
} from 'lucide-react';
import {
  CLASSES_LIST,
  EDUCATION_BOARDS,
  PAST_PAPERS_DATA,
  PAST_PAPER_TRENDS,
} from '../../data/mockdata';
import { Card, Badge, Modal, ProgressBar } from '../../components/ui/uikit';

export default function PastPapersPage() {
  const [activeTab, setActiveTab] = useState('browse');
  const [classFilter, setClassFilter] = useState('All');
  const [boardFilter, setBoardFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [sessionFilter, setSessionFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [previewPaper, setPreviewPaper] = useState(null);
  const [uploadedName, setUploadedName] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const filteredPapers = PAST_PAPERS_DATA.filter((p) => {
    return (
      (classFilter === 'All' || p.classId === classFilter) &&
      (boardFilter === 'All' || p.board === boardFilter) &&
      (subjectFilter === 'All' || p.subject === subjectFilter) &&
      (yearFilter === 'All' || p.year === yearFilter) &&
      (sessionFilter === 'All' || p.session === sessionFilter) &&
      (typeFilter === 'All' || p.paperType === typeFilter)
    );
  });

  const trends = PAST_PAPER_TRENDS.Physics;

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      setUploadedName(file.name);
      setIsAnalyzing(false);
    }, 850);
  };

  return (
    <div className="space-y-6">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            Past Papers &amp; AI Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse Class 9th–12th board papers, preview PDFs, and inspect multi-year trends.
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl self-start">
          <button
            onClick={() => setActiveTab('browse')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'browse'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Browse Past Papers
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'analysis'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Analysis Dashboard
          </button>
        </div>
      </div>

      {/* TAB 1: BROWSE & FILTER PAST PAPERS */}
      {activeTab === 'browse' && (
        <div className="space-y-5">
          {/* Upload Banner */}
          <Card className="p-4 border-dashed border-indigo-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Upload Past Paper PDF for Quick Analysis
                </h2>
                <p className="text-xs text-slate-600">
                  Frontend demo scanner — real PDF parsing connects in Backend Phase.
                </p>
                {uploadedName && (
                  <p className="text-xs text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Scanned: {uploadedName}
                  </p>
                )}
              </div>
            </div>
            <label className="cursor-pointer inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shrink-0">
              {isAnalyzing ? 'Scanning PDF...' : 'Upload PDF'}
              <input
                type="file"
                accept=".pdf"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </Card>

          {/* 6 Filters */}
          <Card className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Classes</option>
              {CLASSES_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Boards</option>
              {EDUCATION_BOARDS.map((b) => (
                <option key={b.id} value={b.short}>
                  {b.short}
                </option>
              ))}
            </select>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Subjects</option>
              <option>Physics</option>
              <option>Mathematics</option>
              <option>Chemistry</option>
              <option>Computer Science</option>
            </select>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Years</option>
              <option>2024</option>
              <option>2023</option>
            </select>

            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Sessions</option>
              <option>Annual</option>
              <option>Morning</option>
              <option>Supplementary</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="All">All Paper Types</option>
              <option>Objective + Subjective</option>
              <option>Subjective</option>
            </select>
          </Card>

          {/* Past Paper Cards */}
          {filteredPapers.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-500">
              No past papers match these filters.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPapers.map((p) => (
                <Card
                  key={p.id}
                  className="p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="primary">Class {p.classId}</Badge>
                      <Badge variant="neutral">{p.board}</Badge>
                      <Badge variant="success">{p.year}</Badge>
                    </div>
                    <h3 className="font-bold text-slate-900 text-base">
                      {p.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {p.subject} • {p.session} • {p.paperType} ({p.totalMarks} Marks)
                    </p>
                  </div>

                  <div className="flex gap-2.5 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setPreviewPaper(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      PDF Preview
                    </button>
                    <Link
                      href="/quiz"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Practice
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PAST PAPER ANALYSIS DASHBOARD */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900">
            <span className="font-semibold">
              AI-Generated Estimates (Sample Data — Class 9th Physics Board Trends 2021–2025)
            </span>
            <Badge variant="warning">Estimate Preview</Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chapter-wise Question Distribution */}
            <Card className="p-6 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-600" />
                Chapter-Wise Question Weightage
              </h2>
              <div className="space-y-3.5">
                {trends.chapterDistribution.map((c) => (
                  <div key={c.chapter} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-800">{c.chapter}</span>
                      <span className="text-slate-600">
                        {c.percentage}% ({c.marks})
                      </span>
                    </div>
                    <ProgressBar value={c.percentage * 2.5} />
                  </div>
                ))}
              </div>
            </Card>

            {/* MCQ / Short / Long Question Trends & Year Comparison */}
            <Card className="p-6 space-y-5">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                MCQ, Short &amp; Long Question Trends
              </h2>
              <div className="space-y-3">
                {trends.questionTypeTrends.map((t) => (
                  <div key={t.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{t.label}</span>
                      <span>{t.share}%</span>
                    </div>
                    <ProgressBar
                      value={t.share}
                      colorClass="bg-emerald-600"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <h3 className="text-xs font-bold uppercase text-slate-500">
                  Year-Wise Comparison (Conceptual vs Numerical %)
                </h3>
                {trends.yearlyComparison.map((y) => (
                  <div key={y.year} className="flex items-center gap-3 text-xs">
                    <span className="w-20 font-semibold text-slate-700">
                      {y.year}
                    </span>
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        className="bg-indigo-600 h-full"
                        style={{ width: `${y.conceptual}%` }}
                      />
                      <div
                        className="bg-amber-500 h-full"
                        style={{ width: `${y.numerical}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 w-20 text-right">
                      {y.conceptual}% / {y.numerical}%
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Frequently Repeated Questions */}
          <Card className="p-6 space-y-4">
            <h2 className="font-bold text-slate-900">
              Frequently Repeated Questions &amp; Important Topics
            </h2>
            <div className="space-y-3">
              {trends.repeatedQuestions.map((rq) => (
                <div
                  key={rq.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="danger">{rq.frequency}</Badge>
                      <Badge variant="neutral">{rq.chapter}</Badge>
                      {rq.years.map((yr) => (
                        <Badge key={yr} variant="primary">
                          {yr}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {rq.question}
                    </p>
                  </div>
                  <Link
                    href="/quiz"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold shrink-0 self-start sm:self-center"
                  >
                    Practice Quiz
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* PDF PREVIEW MODAL */}
      <Modal
        open={Boolean(previewPaper)}
        onClose={() => setPreviewPaper(null)}
        title={previewPaper ? previewPaper.title : 'Past Paper Preview'}
      >
        {previewPaper && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs text-slate-600">
              <span>
                Class {previewPaper.classId} • {previewPaper.board} •{' '}
                {previewPaper.year} ({previewPaper.session})
              </span>
              <span className="font-bold text-slate-900">
                Total Marks: {previewPaper.totalMarks}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
              <p className="text-xs font-bold uppercase text-indigo-600">
                Frontend PDF Document Preview
              </p>
              {previewPaper.questionsPreview.map((qText) => (
                <p
                  key={qText}
                  className="text-sm text-slate-800 leading-relaxed border-b border-slate-200/70 pb-2 last:border-0"
                >
                  {qText}
                </p>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPreviewPaper(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF (Backend Ready)
              </button>
              <Link
                href="/quiz"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Practice Questions
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}