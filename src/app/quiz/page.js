'use client';

import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import {
  CLASSES_LIST,
  EDUCATION_BOARDS,
  SUBJECTS_BY_CLASS,
  CHAPTERS_BY_SUBJECT,
  QUIZ_QUESTIONS_DATA,
} from '../../data/mockdata';
import { Card, Badge } from '../../components/ui/uikit';

export default function QuizGeneratorPage() {
  const [classId, setClassId] = useState('9th');
  const [board, setBoard] = useState('FBISE');
  const [subject, setSubject] = useState('Physics');
  const [chapter, setChapter] = useState('All Chapters');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [questionType, setQuestionType] = useState('Mixed Quiz');

  const [step, setStep] = useState('config');
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [initialDuration, setInitialDuration] = useState(300);
  const [showReview, setShowReview] = useState(true);

  const subjects = SUBJECTS_BY_CLASS[classId] || ['Physics'];
  const chapters = CHAPTERS_BY_SUBJECT[subject] || [];

  useEffect(() => {
    if (step !== 'active') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimeout(() => setStep('results'), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const generateQuiz = () => {
    // Filter mock questions, fallback cleanly so quiz always has enough questions
    let pool = QUIZ_QUESTIONS_DATA.filter((q) => {
      const matchSubject = q.subject === subject;
      const matchType =
        questionType === 'Mixed Quiz' ||
        (questionType === 'MCQs' && q.type === 'MCQ') ||
        (questionType === 'Short Questions' && q.type === 'Short Question') ||
        (questionType === 'Long Questions' && q.type === 'Long Question');
      return matchSubject && matchType;
    });

    if (pool.length === 0) {
      pool = QUIZ_QUESTIONS_DATA.filter((q) => q.subject === subject);
    }
    if (pool.length === 0) {
      pool = QUIZ_QUESTIONS_DATA;
    }

    const picked = pool.slice(0, Math.min(questionCount, pool.length));
    const totalSecs = picked.length * 60;

    setQuestions(picked);
    setCurrentIdx(0);
    setAnswers({});
    setInitialDuration(totalSecs);
    setSecondsLeft(totalSecs);
    setShowReview(true);
    setStep('active');
  };

  const correctCount = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const totalMarks = questions.length * 2;
  const obtainedMarks = correctCount * 2;
  const percentage = questions.length
    ? Math.round((correctCount / questions.length) * 100)
    : 0;
  const timeTaken = initialDuration - secondsLeft;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" />
          AI Quiz Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate Class 9th–12th board quizzes by chapter, difficulty, and question type.
        </p>
      </div>

      {/* STEP 1: QUIZ CONFIGURATION */}
      {step === 'config' && (
        <Card className="p-6 max-w-3xl space-y-5">
          <h2 className="text-lg font-bold text-slate-900">
            Configure Quiz Parameters
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Class
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                {CLASSES_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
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
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setChapter('All Chapters');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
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
                onChange={(e) => setChapter(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option value="All Chapters">All Chapters</option>
                {chapters.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Topic (Optional)
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Equations of Motion"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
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
                <option value={10}>10 Questions (Uses full sample pool)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Easy', 'Medium', 'Hard'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      difficulty === lvl
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Question Type
              </label>
              <select
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              >
                <option>MCQs</option>
                <option>Short Questions</option>
                <option>Long Questions</option>
                <option>Mixed Quiz</option>
              </select>
            </div>
          </div>

          <button
            onClick={generateQuiz}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Generate Quiz
          </button>
        </Card>
      )}

      {/* STEP 2: ACTIVE QUIZ ATTEMPT INTERFACE */}
      {step === 'active' && questions[currentIdx] && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Question Card */}
          <Card className="lg:col-span-3 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Badge variant="primary">
                  Question {currentIdx + 1} / {questions.length}
                </Badge>
                <Badge variant="neutral">{questions[currentIdx].type}</Badge>
                <Badge variant="success">
                  {questions[currentIdx].pastPaperRef}
                </Badge>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-xl">
                <Clock className="w-4 h-4" />
                {formatTime(secondsLeft)}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-600 mb-1">
                {questions[currentIdx].chapter} • {difficulty}
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {questions[currentIdx].question}
              </h2>
            </div>

            <div className="space-y-3">
              {questions[currentIdx].options.map((opt, idx) => {
                const isSelected = answers[questions[currentIdx].id] === idx;
                return (
                  <button
                    key={opt}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [questions[currentIdx].id]: idx,
                      }))
                    }
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition-colors ${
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => setStep('results')}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
                >
                  Submit Quiz
                </button>
              )}
            </div>
          </Card>

          {/* Question Navigation Panel */}
          <Card className="p-5 h-fit space-y-4">
            <h3 className="font-bold text-sm text-slate-900">
              Question Navigator
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = answers[q.id] !== undefined;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold border transition-colors ${
                      isCurrent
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
            <div className="text-[11px] text-slate-500 space-y-1 pt-2 border-t border-slate-100">
              <p>Answered: {Object.keys(answers).length} / {questions.length}</p>
              <p>Board: {board} • Class {classId}</p>
            </div>
            <button
              onClick={() => setStep('results')}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
            >
              Finish &amp; Submit Quiz
            </button>
          </Card>
        </div>
      )}

      {/* STEP 3: QUIZ RESULTS */}
      {step === 'results' && (
        <div className="space-y-6 max-w-3xl">
          <Card className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <Badge variant="primary">
                  Class {classId} • {board} • {subject}
                </Badge>
                <h2 className="text-2xl font-bold text-slate-900 mt-2">
                  Quiz Performance Summary
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {percentage >= 75
                    ? 'Great work! Your concept clarity on this chapter is strong.'
                    : 'Needs revision. Check Weakness Detection for chapter-wise focus.'}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Percentage</p>
                <p className="text-3xl font-bold text-indigo-600">
                  {percentage}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Total Marks</p>
                <p className="text-lg font-bold text-slate-900">{totalMarks}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Obtained</p>
                <p className="text-lg font-bold text-indigo-600">{obtainedMarks}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-[11px] text-emerald-700">Correct</p>
                <p className="text-lg font-bold text-emerald-700">{correctCount}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                <p className="text-[11px] text-rose-700">Incorrect</p>
                <p className="text-lg font-bold text-rose-700">
                  {questions.length - correctCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] text-slate-500">Time Taken</p>
                <p className="text-lg font-bold text-slate-900">
                  {formatTime(timeTaken)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setShowReview(!showReview)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {showReview ? 'Hide Answer Review' : 'Review Answers'}
              </button>
              <button
                onClick={() => setStep('config')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Try Again
              </button>
              <Link
                href="/weakness"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Target className="w-3.5 h-3.5" />
                View Weakness Report
              </Link>
            </div>
          </Card>

          {showReview && (
            <div className="space-y-3">
              {questions.map((q, idx) => {
                const userAns = answers[q.id];
                const isCorrect = userAns === q.correctIndex;
                return (
                  <Card key={q.id} className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-sm text-slate-900">
                        {idx + 1}. {q.question}
                      </h3>
                      {isCorrect ? (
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
                          isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {userAns !== undefined
                          ? q.options[userAns]
                          : 'Not Attempted'}
                      </span>
                    </p>
                    {!isCorrect && (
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
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}