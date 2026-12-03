'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Upload,
  TrendingUp,
  Activity,
  Sparkles,
  Check,
} from 'lucide-react';

const analysisBySubject = {
  'Operating Systems': {
    papersAnalyzed: 8,
    yearSpan: '2020 – 2025',
    topics: [
      { topic: 'Deadlocks & Banker Algorithm', percentage: 30, avgMarks: '12 Marks' },
      { topic: 'CPU Scheduling & Gantt Charts', percentage: 26, avgMarks: '10 Marks' },
      { topic: 'Paging, Segmentation & Virtual Memory', percentage: 24, avgMarks: '10 Marks' },
      { topic: 'Process Synchronization & Semaphores', percentage: 20, avgMarks: '8 Marks' },
    ],
    repeated: [
      {
        id: 'rq-1',
        question:
          'Explain the 4 Coffman conditions of Deadlock and find the Safe Sequence using Banker Algorithm.',
        topic: 'Deadlocks',
        years: ['2021', '2023', '2024', '2025'],
        marks: 10,
        frequency: 'Asked 4 Times',
      },
      {
        id: 'rq-2',
        question:
          'Compare Round Robin and SRTF scheduling with a numerical Gantt chart for 5 processes.',
        topic: 'CPU Scheduling',
        years: ['2022', '2024', '2025'],
        marks: 8,
        frequency: 'Asked 3 Times',
      },
      {
        id: 'rq-3',
        question:
          'Solve the Producer-Consumer bounded buffer problem using Semaphores.',
        topic: 'Synchronization',
        years: ['2020', '2022', '2023'],
        marks: 8,
        frequency: 'Asked 3 Times',
      },
    ],
  },
  'Database Systems': {
    papersAnalyzed: 7,
    yearSpan: '2020 – 2025',
    topics: [
      { topic: 'Normalization (1NF to BCNF)', percentage: 34, avgMarks: '12 Marks' },
      { topic: 'SQL Joins, Views & Subqueries', percentage: 28, avgMarks: '10 Marks' },
      { topic: 'B+ Trees & Indexing', percentage: 22, avgMarks: '8 Marks' },
      { topic: 'Concurrency Control & Locking', percentage: 16, avgMarks: '6 Marks' },
    ],
    repeated: [
      {
        id: 'rq-4',
        question:
          'Normalize the given unnormalized invoice table step-by-step up to 3NF and identify primary/foreign keys.',
        topic: 'Normalization',
        years: ['2021', '2022', '2024', '2025'],
        marks: 12,
        frequency: 'Asked 4 Times',
      },
      {
        id: 'rq-5',
        question:
          'Construct a B+ Tree of order 3 for the given sequence of keys and show node splits.',
        topic: 'Indexing',
        years: ['2021', '2023', '2024'],
        marks: 8,
        frequency: 'Asked 3 Times',
      },
    ],
  },
};

export default function PastPapersPage() {
  const [subject, setSubject] = useState('Operating Systems');
  const [uploadedFileName, setUploadedFileName] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const data = analysisBySubject[subject] || analysisBySubject['Operating Systems'];

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAnalyzing(true);
    // TODO: Phase 2 - Connect to POST /api/past-papers/analyze
    setTimeout(() => {
      setUploadedFileName(file.name);
      setIsAnalyzing(false);
    }, 1000);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <FileText className="w-5 h-5" />
            </span>
            Past Paper Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            AI extraction of topic weightage, high-frequency questions, and mark distribution.
          </p>
        </div>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
        >
          <option>Operating Systems</option>
          <option>Database Systems</option>
        </select>
      </div>

      {/* Animated PDF Upload Scanner */}
      <div className="bg-white rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-400 transition-colors p-5 relative overflow-hidden">
        {isAnalyzing && (
          <div className="absolute top-0 inset-x-0 h-1 bg-indigo-100 overflow-hidden">
            <div className="h-full w-1/2 bg-gradient-to-r from-indigo-500 to-violet-600 animate-shimmer" />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Analyze a New Past Paper PDF
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Upload your university past exam PDF to extract topics and repeated patterns.
              </p>
              {uploadedFileName && !isAnalyzing && (
                <p className="text-xs text-emerald-700 font-semibold mt-1.5 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  Successfully Analyzed: {uploadedFileName}
                </p>
              )}
            </div>
          </div>

          <label className="cursor-pointer inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-500/20 shrink-0">
            {isAnalyzing ? 'Scanning PDF...' : 'Upload PDF'}
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-slate-500 font-semibold uppercase">
            Papers Analyzed
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {data.papersAnalyzed} Exams
          </p>
          <p className="text-xs text-slate-500 mt-1">Span: {data.yearSpan}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-slate-500 font-semibold uppercase">
            Top Chapter Weightage
          </p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {data.topics[0].percentage}%
          </p>
          <p className="text-xs text-slate-600 mt-1 truncate">
            {data.topics[0].topic}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
          <p className="text-xs text-slate-500 font-semibold uppercase">
            Exam Format Split
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">30% / 70%</p>
          <p className="text-xs text-slate-500 mt-1">MCQs vs Subjective Long Qs</p>
        </div>
      </div>

      {/* Weightage Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            High-Yield Topic Weightage ({subject})
          </h2>
          <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Based on Marks
          </span>
        </div>

        <div className="space-y-4">
          {data.topics.map((item) => (
            <div key={item.topic} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800">{item.topic}</span>
                <span className="text-xs font-semibold text-slate-600">
                  {item.percentage}% ({item.avgMarks})
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${item.percentage * 2.5}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Most Repeated Questions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Most Repeated Past Paper Questions
        </h2>
        <div className="space-y-3">
          {data.repeated.map((rq) => (
            <div
              key={rq.id}
              className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold bg-rose-50 text-rose-700 px-2.5 py-0.5 rounded-full">
                    {rq.frequency}
                  </span>
                  <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                    {rq.topic} • {rq.marks} Marks
                  </span>
                  {rq.years.map((yr) => (
                    <span
                      key={yr}
                      className="text-[11px] font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md"
                    >
                      {yr}
                    </span>
                  ))}
                </div>
                <p className="text-sm font-medium text-slate-900">{rq.question}</p>
              </div>

              <Link
                href="/quiz"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl transition-colors shrink-0 self-start md:self-center"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Practice Quiz
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}