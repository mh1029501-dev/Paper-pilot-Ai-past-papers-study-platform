'use client';

import { useState } from 'react';
import {
  Printer,
  Download,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Play,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card, Badge } from '@/components/ui/uikit';

export function LearningLevelBadge({ level }) {
  const variant =
    level === 'Advanced'
      ? 'success'
      : level === 'Intermediate'
        ? 'warning'
        : 'danger';
  return <Badge variant={variant}>{level || 'Beginner'}</Badge>;
}

export default function GeneratedPaperView({
  paper,
  onAnalyticsUpdated,
  compact = false,
}) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [attemptMode, setAttemptMode] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [attemptResult, setAttemptResult] = useState(null);
  const [error, setError] = useState('');

  if (!paper) return null;

  const content = paper.paperContent || {};
  const mcqs = content.sectionA_mcqs || [];
  const shorts = content.sectionB_short || [];
  const longs = content.sectionC_long || [];
  const dist = content.marksDistribution || {};
  const pMeta = paper.personalizationMeta || null;
  const sVal = paper.syllabusValidation || null;

  const handleDownloadText = () => {
    const lines = [];
    lines.push(`==================================================`);
    lines.push(`${paper.title || content.title || 'PaperPilot AI Exam Paper'}`);
    lines.push(
      `Class: ${paper.className} | Board: ${paper.boardName} | Subject: ${paper.subjectName}`,
    );
    lines.push(
      `Category: ${paper.category || 'BOARD_PATTERN'} | Difficulty: ${paper.difficulty || 'MEDIUM'} | Marks: ${paper.totalMarks} | Time: ${paper.timeAllowed}`,
    );
    if (pMeta) {
      lines.push(
        `Personalized Level: ${pMeta.learningLevel} (${pMeta.performancePercentage}%) | Weak Topic Weightage: ${pMeta.actualWeakTopicWeightage || pMeta.targetWeakTopicWeightage}%`,
      );
    }
    lines.push(`==================================================\n`);
    if (content.instructions) {
      lines.push(`Instructions: ${content.instructions}\n`);
    }

    lines.push(`SECTION A: MULTIPLE CHOICE QUESTIONS`);
    mcqs.forEach((m, i) => {
      lines.push(
        `${i + 1}. ${m.question} (${m.marks || 1} Mark) [Ch: ${m.chapter || ''} | Topic: ${m.topic || ''}]`,
      );
      (m.options || []).forEach((opt, idx) => {
        lines.push(`   ${String.fromCharCode(65 + idx)}) ${opt}`);
      });
      lines.push(`   Answer: ${m.correctAnswer || m.options?.[m.correctIndex] || ''}`);
    });

    lines.push(`\nSECTION B: SHORT QUESTIONS`);
    shorts.forEach((q, i) => {
      lines.push(
        `${i + 1}. ${q.question} (${q.marks || 3} Marks) [Ch: ${q.chapter || ''} | Topic: ${q.topic || ''}]`,
      );
      if (q.answerKey) lines.push(`   Key: ${q.answerKey}`);
    });

    lines.push(`\nSECTION C: LONG QUESTIONS`);
    longs.forEach((q, i) => {
      lines.push(
        `${i + 1}. ${q.question} (${q.marks || 5} Marks) [Ch: ${q.chapter || ''} | Topic: ${q.topic || ''}]`,
      );
      if (q.answerKey) lines.push(`   Rubric: ${q.answerKey}`);
    });

    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(paper.title || 'paperpilot-paper').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitMcqs = async () => {
    if (!paper._id) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch(`/papers/personalized/${paper._id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers, timeTakenSeconds: 120 }),
      });
      setAttemptResult(res);
      setAttemptMode(false);
      setShowAnswers(true);
      if (onAnalyticsUpdated) onAnalyticsUpdated(res);
    } catch (err) {
      setError(err.message || 'Failed to submit attempt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className={`${compact ? 'p-4' : 'p-6'} space-y-5 print:shadow-none print:border-0`}>
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary">{paper.className}</Badge>
            <Badge variant="neutral">{paper.boardName}</Badge>
            <Badge variant="primary">{paper.subjectName}</Badge>
            <Badge variant="warning">{paper.category || 'BOARD_PATTERN'}</Badge>
            <Badge variant="neutral">{paper.difficulty || 'MEDIUM'}</Badge>
            <Badge variant="success">{paper.totalMarks} Marks</Badge>
            {sVal?.strictSyllabusGrounded && (
              <Badge variant="success" className="gap-1">
                <ShieldCheck className="w-3 h-3" /> Syllabus Grounded
              </Badge>
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {paper.title || content.title}
          </h3>
          <p className="text-xs text-slate-500">
            Scope: {paper.chapters || 'All Chapters'} • Time Allowed: {paper.timeAllowed}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {mcqs.length > 0 && paper._id && (
            <button
              type="button"
              onClick={() => {
                setAttemptMode(!attemptMode);
                setAttemptResult(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                attemptMode
                  ? 'bg-amber-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              {attemptMode ? 'Exit Attempt Mode' : 'Attempt Interactive MCQs'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAnswers(!showAnswers)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            {showAnswers ? (
              <>
                <EyeOff className="w-3.5 h-3.5" /> Hide Keys
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" /> Show Answer Key
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadText}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <Download className="w-3.5 h-3.5" /> Download
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Personalization Calibration Banner */}
      {pMeta && (
        <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Personalized Calibration ({pMeta.dataSource === 'MANUAL_OVERRIDE' ? 'Demo / Manual Input' : 'Student Performance Data'})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Score: {pMeta.performancePercentage}%</Badge>
              <LearningLevelBadge level={pMeta.learningLevel} />
              <Badge variant="warning">
                Weak Topic Focus: {pMeta.actualWeakTopicWeightage ?? pMeta.targetWeakTopicWeightage}%
              </Badge>
            </div>
          </div>
          {Array.isArray(pMeta.targetWeakTopics) && pMeta.targetWeakTopics.length > 0 && (
            <p className="text-xs text-indigo-900">
              <span className="font-semibold">Targeted Weak Topics:</span>{' '}
              {pMeta.targetWeakTopics.join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Attempt Result Summary */}
      {attemptResult && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Attempt Recorded! Score: {attemptResult.attempt?.correctCount} /{' '}
                {attemptResult.attempt?.totalQuestions} ({attemptResult.attempt?.percentage}%)
              </p>
              <p className="text-xs text-emerald-800">
                Your Weak-Area &amp; Performance Analytics have been updated automatically.
              </p>
            </div>
            <LearningLevelBadge level={attemptResult.analytics?.learningLevel} />
          </div>
        </div>
      )}

      {/* Marks Distribution Breakdown */}
      {dist.totalMarks && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {['sectionA', 'sectionB', 'sectionC'].map((key) => {
            const s = dist[key];
            if (!s) return null;
            return (
              <div
                key={key}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-slate-900">{s.label}</p>
                  <p className="text-slate-500">
                    {s.count} Qs × {s.marksPerQuestion} Marks
                  </p>
                </div>
                <Badge variant="primary">{s.totalMarks} Marks</Badge>
              </div>
            );
          })}
        </div>
      )}

      {content.instructions && (
        <p className="text-xs text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
          {content.instructions}
        </p>
      )}

      {/* Section A: MCQs */}
      <div className="space-y-3">
        <h4 className="font-bold text-sm text-indigo-700 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4" />
          Section A: Multiple Choice Questions ({mcqs.length})
        </h4>
        <div className="space-y-2.5">
          {mcqs.map((m, i) => {
            const qKey = m.id || `mcq-${i + 1}`;
            const evalQ = attemptResult?.attempt?.questions?.find(
              (eq) => eq.id === qKey || eq.question === m.question,
            );
            return (
              <div
                key={qKey}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold text-slate-900 flex-1">
                    {i + 1}. {m.question}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {m.isWeakTopicFocus && (
                      <Badge variant="danger">Weak Topic Focus</Badge>
                    )}
                    {m.chapter && <Badge variant="neutral">{m.chapter}</Badge>}
                    {m.topic && <Badge variant="primary">{m.topic}</Badge>}
                    <span className="font-bold text-slate-700">
                      ({m.marks || 1}M)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(m.options || []).map((opt, idx) => {
                    const selected = answers[qKey] === idx;
                    const isCorrectOpt = idx === Number(m.correctIndex);
                    let cls =
                      'border-slate-200 bg-white text-slate-700 hover:bg-slate-100';
                    if (attemptMode) {
                      if (selected) {
                        cls = 'border-indigo-600 bg-indigo-50 text-indigo-950';
                      }
                    } else if (evalQ) {
                      if (isCorrectOpt) {
                        cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                      } else if (evalQ.userSelectedIndex === idx && !evalQ.isCorrect) {
                        cls = 'border-rose-400 bg-rose-50 text-rose-900';
                      }
                    } else if (showAnswers && isCorrectOpt) {
                      cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                    }

                    return attemptMode ? (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [qKey]: idx }))
                        }
                        className={`text-left px-3 py-2 rounded-lg border font-medium ${cls}`}
                      >
                        <span className="font-bold mr-1.5">
                          {String.fromCharCode(65 + idx)})
                        </span>
                        {opt}
                      </button>
                    ) : (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-lg border font-medium flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>
                          <span className="font-bold mr-1.5">
                            {String.fromCharCode(65 + idx)})
                          </span>
                          {opt}
                        </span>
                        {showAnswers && isCorrectOpt && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        {evalQ &&
                          evalQ.userSelectedIndex === idx &&
                          !evalQ.isCorrect && (
                            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                      </div>
                    );
                  })}
                </div>

                {showAnswers && m.explanation && (
                  <p className="text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                    <span className="font-bold text-slate-800">Explanation: </span>
                    {m.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {attemptMode && mcqs.length > 0 && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSubmitMcqs}
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
            >
              {submitting
                ? 'Evaluating & Updating Analytics...'
                : 'Submit MCQ Attempt & Update Analytics'}
            </button>
          </div>
        )}
      </div>

      {/* Section B: Short Questions */}
      <div className="space-y-3 pt-2">
        <h4 className="font-bold text-sm text-indigo-700">
          Section B: Short Questions ({shorts.length})
        </h4>
        <div className="space-y-2.5">
          {shorts.map((q, i) => (
            <div
              key={q.id || `short-${i}`}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-slate-900 flex-1">
                  {i + 1}. {q.question}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {q.isWeakTopicFocus && (
                    <Badge variant="danger">Weak Topic Focus</Badge>
                  )}
                  {q.chapter && <Badge variant="neutral">{q.chapter}</Badge>}
                  {q.topic && <Badge variant="primary">{q.topic}</Badge>}
                  <span className="font-bold text-slate-700">({q.marks}M)</span>
                </div>
              </div>
              {showAnswers && q.answerKey && (
                <p className="text-[11px] text-emerald-900 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-100">
                  <span className="font-bold">Answer Key: </span>
                  {q.answerKey}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Section C: Long Questions */}
      <div className="space-y-3 pt-2">
        <h4 className="font-bold text-sm text-indigo-700">
          Section C: Long / Analytical Questions ({longs.length})
        </h4>
        <div className="space-y-2.5">
          {longs.map((q, i) => (
            <div
              key={q.id || `long-${i}`}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-slate-900 flex-1">
                  {i + 1}. {q.question}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {q.isWeakTopicFocus && (
                    <Badge variant="danger">Weak Topic Focus</Badge>
                  )}
                  {q.chapter && <Badge variant="neutral">{q.chapter}</Badge>}
                  {q.topic && <Badge variant="primary">{q.topic}</Badge>}
                  <span className="font-bold text-slate-700">({q.marks}M)</span>
                </div>
              </div>
              {showAnswers && q.answerKey && (
                <p className="text-[11px] text-emerald-900 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-100">
                  <span className="font-bold">Marking Rubric: </span>
                  {q.answerKey}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
