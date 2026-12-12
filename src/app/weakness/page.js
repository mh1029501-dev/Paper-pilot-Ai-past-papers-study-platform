'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Target,
  Activity,
  Video,
  Sparkles,
  RotateCcw,
  Check,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge, ProgressBar } from '@/components/ui/uikit';

export default function WeaknessPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiAdvice, setAiAdvice] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const loadWeakness = useCallback(async () => {
    try {
      const res = await apiFetch('/weakness');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeakness();
  }, [loadWeakness]);

  const handleRecalculate = async () => {
    setScanning(true);
    setError('');
    try {
      const res = await apiFetch('/weakness/recalculate', { method: 'POST' });
      if (res.aiSummary) setAiAdvice(res.aiSummary);
      else if (res.message) setAiAdvice(res.message);
      await loadWeakness();
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Analyzing your quiz and lecture performance...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-6 h-6 text-rose-600" />
            Weakness Detection (Real Performance Data)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Automatically identifies weak subjects &amp; topics from your actual quiz attempts.
          </p>
        </div>

        <button
          onClick={handleRecalculate}
          disabled={scanning}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm"
        >
          <RotateCcw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          {scanning ? 'AI Analyzing...' : 'Get AI Recovery Insights'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {aiAdvice && (
        <Card className="p-5 bg-indigo-50 border-indigo-100 space-y-1.5">
          <p className="text-xs font-bold text-indigo-950">
            Gemini AI Personalized Study Advice:
          </p>
          <p className="text-xs text-indigo-900 whitespace-pre-line leading-relaxed">
            {aiAdvice}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">Overall Readiness</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">
            {data?.overallReadiness || 0}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Based on {data?.totalQuizzes || 0} completed quizzes
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-emerald-700 uppercase">
            Strong Subjects
          </p>
          {!data?.strongSubjects?.length ? (
            <p className="text-xs text-slate-500">Complete quizzes above 70%.</p>
          ) : (
            data.strongSubjects.map((s) => (
              <div key={s.name} className="flex justify-between text-sm">
                <span className="font-medium text-slate-800">{s.name}</span>
                <span className="font-bold text-emerald-600">{s.score}%</span>
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-2">
          <p className="text-xs font-semibold text-rose-700 uppercase">
            Weak Subjects (Needs Focus)
          </p>
          {!data?.weakSubjects?.length ? (
            <p className="text-xs text-slate-500">No weak subjects flagged yet.</p>
          ) : (
            data.weakSubjects.map((s) => (
              <div key={s.name} className="flex justify-between text-sm">
                <span className="font-medium text-slate-800">{s.name}</span>
                <span className="font-bold text-rose-600">{s.score}%</span>
              </div>
            ))
          )}
        </Card>
      </div>

      {data?.subjectAverages?.length > 0 && (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            Subject-Wise Performance
          </h2>
          <div className="space-y-3">
            {data.subjectAverages.map((s) => (
              <div key={s.name} className="space-y-1.5">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{s.name}</span>
                  <span>{s.score}%</span>
                </div>
                <ProgressBar
                  value={s.score}
                  colorClass={
                    s.score < 55
                      ? 'bg-rose-500'
                      : s.score >= 75
                      ? 'bg-emerald-600'
                      : 'bg-amber-500'
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Topic-Level Diagnostics
        </h2>

        {!data?.weakTopics?.length ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No quiz mistakes recorded yet! Attempt an AI Quiz to generate your real weakness report.
            </p>
            <Link
              href="/quiz"
              className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
            >
              <Sparkles className="w-4 h-4" />
              Take Your First AI Quiz
            </Link>
          </Card>
        ) : (
          data.weakTopics.map((wt) => (
            <Card key={wt._id} className="p-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-2 mb-1">
                    <Badge variant="primary">
                      {wt.subject} • {wt.chapter}
                    </Badge>
                    <Badge
                      variant={wt.accuracy < 70 ? 'danger' : 'success'}
                    >
                      {wt.pattern}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {wt.topic}
                  </h3>
                </div>
                <p className="text-xl font-bold text-rose-600">
                  {wt.accuracy}%
                </p>
              </div>

              <ProgressBar
                value={wt.accuracy}
                colorClass={wt.accuracy < 70 ? 'bg-rose-500' : 'bg-emerald-600'}
              />

              <div className="p-3.5 rounded-xl bg-slate-50 text-xs text-slate-700 flex items-start gap-2">
                <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p>{wt.recommendation}</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/lectures"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 text-white px-4 py-2 rounded-xl"
                >
                  <Video className="w-3.5 h-3.5" />
                  Watch Lecture
                </Link>
                <Link
                  href={`/quiz?subject=${encodeURIComponent(
                    wt.subject
                  )}&topic=${encodeURIComponent(wt.topic)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Practice Topic Quiz
                </Link>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}