'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Target,
  Activity,
  TrendingUp,
  Video,
  Sparkles,
  RotateCcw,
  Check,
} from 'lucide-react';
import { CLASSES_LIST, WEAKNESS_REPORT_DATA } from '../../data/mockdata';
import { Card, Badge, ProgressBar } from '../../components/ui/uikit';

export default function WeaknessPage() {
  const [selectedClass, setSelectedClass] = useState('9th');
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanned, setLastScanned] = useState('Updated today');

  const chapters =
    WEAKNESS_REPORT_DATA.subjectChapters[selectedSubject] ||
    WEAKNESS_REPORT_DATA.subjectChapters.Physics;

  const runScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setLastScanned('Scanned just now');
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-6 h-6 text-rose-600" />
            Weakness Detection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Spot weak chapters, error patterns, and get targeted revision plans.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold"
          >
            {CLASSES_LIST.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={runScan}
            disabled={isScanning}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold px-4 py-2 rounded-xl text-xs sm:text-sm"
          >
            <RotateCcw
              className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`}
            />
            {isScanning ? 'Scanning...' : 'Run Diagnostic'}
          </button>
        </div>
      </div>

      {/* Strong vs Weak Subjects Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Class {selectedClass} Readiness
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-1">
            {WEAKNESS_REPORT_DATA.overallReadiness}%
          </p>
          <p className="text-xs text-slate-500 mt-1">{lastScanned}</p>
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-emerald-700 uppercase">
            Strong Subjects
          </p>
          {WEAKNESS_REPORT_DATA.strongSubjects.map((s) => (
            <div key={s.name} className="flex justify-between text-sm">
              <span className="font-medium text-slate-800">{s.name}</span>
              <span className="font-bold text-emerald-600">{s.score}%</span>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-rose-700 uppercase">
            Weak Subjects (Needs Focus)
          </p>
          {WEAKNESS_REPORT_DATA.weakSubjects.map((s) => (
            <div key={s.name} className="flex justify-between text-sm">
              <span className="font-medium text-slate-800">{s.name}</span>
              <span className="font-bold text-rose-600">{s.score}%</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Chapter-wise Progress Breakdown */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            Chapter-Wise Accuracy Breakdown ({selectedSubject})
          </h2>

          <div className="flex gap-2">
            {Object.keys(WEAKNESS_REPORT_DATA.subjectChapters).map((subj) => (
              <button
                key={subj}
                onClick={() => setSelectedSubject(subj)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedSubject === subj
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3.5">
          {chapters.map((ch) => (
            <div key={ch.chapter} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-800">
                  {ch.chapter}
                </span>
                <span
                  className={`font-bold ${
                    ch.score < 55
                      ? 'text-rose-600'
                      : ch.score >= 75
                      ? 'text-emerald-600'
                      : 'text-amber-600'
                  }`}
                >
                  {ch.score}%
                </span>
              </div>
              <ProgressBar
                value={ch.score}
                colorClass={
                  ch.score < 55
                    ? 'bg-rose-500'
                    : ch.score >= 75
                    ? 'bg-emerald-600'
                    : 'bg-amber-500'
                }
              />
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            Your performance in Mathematics is improving (+9% this month). Focus on Physics Chapter 3 next.
          </span>
        </div>
      </Card>

      {/* Weak Topics & Recovery Recommendations */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Weak Topics &amp; Incorrect Question Patterns
        </h2>

        {WEAKNESS_REPORT_DATA.weakTopics.map((wt) => (
          <Card key={wt.id} className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant="primary">
                    {wt.subject} • {wt.chapter}
                  </Badge>
                  <Badge variant="danger">{wt.pattern}</Badge>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{wt.topic}</h3>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Current Score</p>
                <p className="text-xl font-bold text-rose-600">
                  {wt.accuracy}%{' '}
                  <span className="text-xs font-normal text-slate-500">
                    / Target {wt.target}%
                  </span>
                </p>
              </div>
            </div>

            <ProgressBar value={wt.accuracy} colorClass="bg-rose-500" />

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 flex items-start gap-2.5">
              <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <p>{wt.recommendation}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/lectures"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl"
              >
                <Video className="w-3.5 h-3.5" />
                Watch Lecture
              </Link>
              <Link
                href="/quiz"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-xl"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Practice Chapter Quiz
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}