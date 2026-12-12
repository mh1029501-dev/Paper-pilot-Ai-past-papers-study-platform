'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Clock,
  Check,
  X,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Target,
  Award,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { EDUCATION_BOARDS } from '@/data/mockdata';
import { Card, Badge } from '@/components/ui/uikit';
import { LearningLevelBadge } from '@/components/GeneratedPaperView';

export default function QuizGeneratorPage() {
  const [curriculum, setCurriculum] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [className, setClassName] = useState('Class 9');
  const [board, setBoard] = useState('FBISE');
  const [subject, setSubject] = useState('Physics');
  const [chapter, setChapter] = useState('All Chapters');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [questionType, setQuestionType] = useState('MCQs');

  const [step, setStep] = useState('config');
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [initialDuration, setInitialDuration] = useState(300);
  const [resultAttempt, setResultAttempt] = useState(null);

  const loadQuizSetup = useCallback(async () => {
    try {
      const [curr, hist] = await Promise.all([
        apiFetch('/lectures/curriculum'),
        apiFetch('/quiz/history'),
      ]);
      setCurriculum(curr.classes || []);
      setHistory(Array.isArray(hist) ? hist : []);
    } catch (err) {
      setError(err.message || 'Failed to load quiz data');
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('className')) setClassName(params.get('className'));
      if (params.get('subject')) setSubject(params.get('subject'));
      if (params.get('chapter')) setChapter(params.get('chapter'));
      if (params.get('topic')) setTopic(params.get('topic'));
      if (params.get('difficulty')) setDifficulty(params.get('difficulty'));
    }
    loadQuizSetup();
  }, [loadQuizSetup]);

  const activeClassObj =
    curriculum.find((c) => c.name === className) || curriculum[0];
  const books = activeClassObj?.books || [];
  const activeBookObj = books.find((b) => b.name === subject) || books[0];
  const chapters = activeBookObj?.chapters || [];
  const activeChapterObj = chapters.find((ch) => ch.title === chapter);
  const topicSuggestions =
    activeChapterObj?.importantTopics?.length > 0
      ? activeChapterObj.importantTopics
      : activeChapterObj?.topics || [];

  const handleSubmitQuiz = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const timeTakenSeconds = initialDuration - secondsLeft;
      const res = await apiFetch('/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({
          className,
          board,
          subject,
          chapter,
          topic,
          difficulty,
          questionType,
          timeTakenSeconds,
          questions,
          answers,
        }),
      });
      setResultAttempt(res.attempt);
      setStep('results');
      await loadQuizSetup();
    } catch (err) {
      setError(err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  }, [
    submitting,
    initialDuration,
    secondsLeft,
    className,
    board,
    subject,
    chapter,
    topic,
    difficulty,
    questionType,
    questions,
    answers,
    loadQuizSetup,
  ]);

  useEffect(() => {
    if (step !== 'active') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimeout(() => handleSubmitQuiz(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step, handleSubmitQuiz]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const generateQuiz = async () => {
    setError('');
    setGenerating(true);
    try {
      const res = await apiFetch('/quiz/generate', {
        method: 'POST',
        body: JSON.stringify({
          className,
          board,
          subject,
          chapter,
          topic,
          difficulty,
          questionCount,
          questionType,
        }),
      });
      const qs = res.questions || [];
      const totalSecs = qs.length * 60;
      setQuestions(qs);
      setCurrentIdx(0);
      setAnswers({});
      setInitialDuration(totalSecs);
      setSecondsLeft(totalSecs);
      setStep('active');
    } catch (err) {
      setError(err.message || 'Could not generate AI quiz');
    } finally {
      setGenerating(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading Books, Chapters &amp; Quiz Engine...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" />
          AI Quiz Generator (Live Gemini AI)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Select Class, Book, Chapter, and Topic from your curriculum to generate a live AI quiz.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {step === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              Configure Quiz Parameters
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Class
                </label>
                <select
                  value={className}
                  onChange={(e) => {
                    setClassName(e.target.value);
                    setChapter('All Chapters');
                    setTopic('');
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  {curriculum.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Education Board
                </label>
                <select
                  value={board}
                  onChange={(e) => setBoard(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  {EDUCATION_BOARDS.map((b) => (
                    <option key={b.id} value={b.short}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Book / Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setChapter('All Chapters');
                    setTopic('');
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chapter
                </label>
                <select
                  value={chapter}
                  onChange={(e) => {
                    setChapter(e.target.value);
                    setTopic('');
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="All Chapters">All Chapters</option>
                  {chapters.map((ch) => (
                    <option key={ch.id} value={ch.title}>
                      Ch {ch.number}: {ch.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Topic (Select or Type)
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Optional topic focus..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
                {topicSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {topicSuggestions.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className="text-[11px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full hover:bg-indigo-100"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Number of Questions
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Difficulty
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Easy', 'Medium', 'Hard'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2 rounded-xl text-xs font-semibold border ${
                        difficulty === lvl
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Question Style
                </label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  <option>MCQs</option>
                  <option>Mixed Quiz</option>
                </select>
              </div>
            </div>

            <button
              onClick={generateQuiz}
              disabled={generating}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl text-sm"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Gemini AI Generating Quiz...' : 'Generate AI Quiz'}
            </button>
          </Card>

          <Card className="p-5 h-fit space-y-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-600" />
              Your Quiz History ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No quizzes attempted yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                {history.map((h) => (
                  <div
                    key={h._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {h.subject} ({h.className})
                      </p>
                      <p className="text-slate-500 truncate max-w-[170px]">
                        {h.chapter}
                      </p>
                    </div>
                    <Badge variant={h.percentage < 50 ? 'danger' : 'success'}>
                      {h.percentage}%
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {step === 'active' && questions[currentIdx] && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <Card className="lg:col-span-3 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Badge variant="primary">
                  Question {currentIdx + 1} / {questions.length}
                </Badge>
                <Badge variant="success">
                  {questions[currentIdx].pastPaperRef || board}
                </Badge>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-xl">
                <Clock className="w-4 h-4" />
                {formatTime(secondsLeft)}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-600 mb-1">
                {questions[currentIdx].chapter ? `${questions[currentIdx].chapter} • ` : ''}
                {questions[currentIdx].topic || chapter} • {difficulty}
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {questions[currentIdx].question}
              </h2>
            </div>

            <div className="space-y-3">
              {(questions[currentIdx].options || []).map((opt, idx) => {
                const qKey = questions[currentIdx].id || `q${currentIdx + 1}`;
                const isSelected = answers[qKey] === idx;
                return (
                  <button
                    key={opt}
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [qKey]: idx }))
                    }
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="font-bold mr-2 text-indigo-600">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitQuiz}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  {submitting ? 'Scoring...' : 'Submit Quiz'}
                </button>
              )}
            </div>
          </Card>

          <Card className="p-5 h-fit space-y-4">
            <h3 className="font-bold text-sm text-slate-900">
              Question Navigator
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const qKey = q.id || `q${idx + 1}`;
                const answered = answers[qKey] !== undefined;
                return (
                  <button
                    key={qKey}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold border ${
                      idx === currentIdx
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : answered
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              Finish &amp; Submit
            </button>
          </Card>
        </div>
      )}

      {step === 'results' && resultAttempt && (
        <div className="space-y-6 max-w-3xl">
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    {resultAttempt.className} • {resultAttempt.board} •{' '}
                    {resultAttempt.subject}
                  </Badge>
                  <LearningLevelBadge level={resultAttempt.learningLevel} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mt-2">
                  Quiz Saved! Score: {resultAttempt.score} /{' '}
                  {resultAttempt.totalMarks}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Learning level &amp; topic-level analytics have been saved to MongoDB automatically.
                </p>
              </div>
              <p className="text-3xl font-bold text-indigo-600">
                {resultAttempt.percentage}%
              </p>
            </div>

            {Array.isArray(resultAttempt.topicBreakdown) &&
              resultAttempt.topicBreakdown.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {resultAttempt.topicBreakdown.map((tb, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{tb.topic}</p>
                        <p className="text-slate-500">
                          {tb.chapter} ({tb.correct}/{tb.total})
                        </p>
                      </div>
                      <Badge
                        variant={
                          tb.accuracy >= 80
                            ? 'success'
                            : tb.accuracy >= 50
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {tb.accuracy}% • {tb.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setStep('config')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Try Another Quiz
              </button>
              <Link
                href="/weakness"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                <Target className="w-3.5 h-3.5" />
                View Weakness Report
              </Link>
              <Link
                href="/past-papers?tab=personalized"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate Personalized Paper
              </Link>
            </div>
          </Card>

          <div className="space-y-3">
            {(resultAttempt.questions || []).map((q, idx) => (
              <Card key={idx} className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-sm text-slate-900">
                    {idx + 1}. {q.question}
                  </h3>
                  {q.isCorrect ? (
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <X className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  Your Answer:{' '}
                  <span
                    className={`font-semibold ${
                      q.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {q.userSelectedIndex !== null &&
                    q.userSelectedIndex !== undefined
                      ? q.options[q.userSelectedIndex]
                      : 'Not Attempted'}
                  </span>
                </p>
                {!q.isCorrect && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Correct Answer: {q.options[q.correctIndex]}
                  </p>
                )}
                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">
                    Explanation:{' '}
                  </span>
                  {q.explanation}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}