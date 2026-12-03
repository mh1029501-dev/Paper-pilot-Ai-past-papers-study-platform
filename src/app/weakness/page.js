'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Target,
  Activity,
  Video,
  Sparkles,
  RotateCcw,
  Check,
} from 'lucide-react';

const initialWeakTopics = [
  {
    id: 'wt-1',
    subject: 'Operating Systems',
    topic: 'Banker Algorithm & Deadlock Avoidance',
    accuracy: 42,
    targetAccuracy: 75,
    pastPaperWeightage: 'High',
    diagnosisType: 'Numerical Error',
    aiRecommendation:
      'You missed 3 out of 5 Need-Matrix calculations in quizzes. Re-watch the 18:10 past paper numerical timestamp and solve 2 practice sets.',
  },
  {
    id: 'wt-2',
    subject: 'Database Systems',
    topic: 'BCNF vs 3NF Edge Cases',
    accuracy: 48,
    targetAccuracy: 75,
    pastPaperWeightage: 'High',
    diagnosisType: 'Conceptual Gap',
    aiRecommendation:
      'Confusion detected when identifying overlapping candidate keys. Ask the AI Study Assistant for 3 solved BCNF decomposition examples.',
  },
  {
    id: 'wt-3',
    subject: 'Data Structures',
    topic: 'AVL Tree LR & RL Double Rotations',
    accuracy: 55,
    targetAccuracy: 80,
    pastPaperWeightage: 'Medium',
    diagnosisType: 'Time Management',
    aiRecommendation:
      'Accuracy is moderate, but average time per MCQ exceeded 95 seconds. Practice timed quizzes to improve speed before exams.',
  },
];

const subjectMastery = [
  { subject: 'Operating Systems', mastery: 64 },
  { subject: 'Database Systems', mastery: 71 },
  { subject: 'Data Structures', mastery: 78 },
];

export default function WeaknessDetectionPage() {
  const [weakTopics] = useState(initialWeakTopics);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanned, setLastScanned] = useState('Just now');

  const runDiagnostic = () => {
    setIsScanning(true);
    // TODO: Phase 2 - Fetch live analysis from GET /api/weakness
    setTimeout(() => {
      setIsScanning(false);
      setLastScanned('Updated just now');
    }, 850);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <Target className="w-5 h-5" />
            </span>
            Weakness Detection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            AI diagnostic engine combining quiz mistakes with past paper topic weightage.
          </p>
        </div>

        <button
          onClick={runDiagnostic}
          disabled={isScanning}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-indigo-500/20 transition-all self-start sm:self-auto"
        >
          <RotateCcw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Scanning Performance...' : 'Run Fresh Diagnostic'}
        </button>
      </div>

      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Overall Readiness
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-1">68%</p>
          <p className="text-xs text-slate-500 mt-1">Last scan: {lastScanned}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Critical Weak Topics
          </p>
          <p className="text-3xl font-bold text-rose-600 mt-1">
            {weakTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            2 topics carry High Past-Paper Weightage
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Projected Score Gain
          </p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">+18%</p>
          <p className="text-xs text-slate-500 mt-1">
            If weak areas reach 75% mastery
          </p>
        </div>
      </div>

      {/* Subject Mastery */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-600" />
          Subject-Wise Mastery Snapshot
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {subjectMastery.map((item) => (
            <div key={item.subject} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-800">{item.subject}</span>
                <span className="font-bold text-indigo-600">{item.mastery}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-700"
                  style={{ width: `${item.mastery}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detected Weaknesses */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          AI-Detected Focus Areas & Recovery Plan
        </h2>

        {weakTopics.map((wt) => (
          <div
            key={wt.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 hover:shadow-lg transition-shadow duration-300"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-xs font-bold text-indigo-600 uppercase">
                    {wt.subject}
                  </span>
                  <span className="text-xs font-semibold bg-rose-50 text-rose-700 px-2.5 py-0.5 rounded-full">
                    {wt.diagnosisType}
                  </span>
                  <span className="text-xs font-semibold bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full">
                    {wt.pastPaperWeightage} Exam Impact
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{wt.topic}</h3>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Current Accuracy</p>
                <p className="text-xl font-bold text-rose-600">
                  {wt.accuracy}%{' '}
                  <span className="text-xs font-normal text-slate-500">
                    / Target {wt.targetAccuracy}%
                  </span>
                </p>
              </div>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-orange-500 rounded-full transition-all duration-700"
                style={{ width: `${wt.accuracy}%` }}
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3.5 h-3.5" />
              </span>
              <p>{wt.aiRecommendation}</p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/lectures"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                Watch Recommended Lecture
              </Link>
              <Link
                href="/quiz"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2.5 rounded-xl transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Take Recovery Quiz
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}