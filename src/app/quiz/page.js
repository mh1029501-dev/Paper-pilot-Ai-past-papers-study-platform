'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Check,
  X,
  RotateCcw,
  ArrowRight,
  Target,
} from 'lucide-react';

const questionBank = {
  'Operating Systems': [
    {
      id: 'os-1',
      subject: 'Operating Systems',
      topic: 'Deadlocks',
      question:
        'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
      options: [
        'Mutual Exclusion',
        'Preemption',
        'Hold and Wait',
        'Circular Wait',
      ],
      correctIndex: 1,
      pastPaperRef: 'Fall 2023 Past Paper',
      explanation:
        'Deadlock requires No Preemption, meaning resources cannot be forcibly taken away. Preemption prevents deadlock.',
    },
    {
      id: 'os-2',
      subject: 'Operating Systems',
      topic: 'CPU Scheduling',
      question:
        'Which CPU scheduling algorithm gives the minimum average waiting time for a given set of processes?',
      options: [
        'First Come First Serve (FCFS)',
        'Round Robin (RR)',
        'Shortest Job First (SJF)',
        'Priority Scheduling',
      ],
      correctIndex: 2,
      pastPaperRef: 'Spring 2024 Past Paper',
      explanation:
        'SJF (and its preemptive variant SRTF) is provably optimal for minimizing average waiting time.',
    },
    {
      id: 'os-3',
      subject: 'Operating Systems',
      topic: 'Memory Management',
      question:
        'Belady Anomaly occurs in which page replacement algorithm?',
      options: ['LRU', 'Optimal', 'FIFO', 'LFU'],
      correctIndex: 2,
      pastPaperRef: 'Fall 2022 Past Paper',
      explanation:
        'In FIFO page replacement, adding more memory frames can unexpectedly cause more page faults.',
    },
  ],
  'Database Systems': [
    {
      id: 'db-1',
      subject: 'Database Systems',
      topic: 'Normalization',
      question:
        'A relation is in Second Normal Form (2NF) if it is in 1NF and has no:',
      options: [
        'Transitive dependency',
        'Partial dependency',
        'Multivalued dependency',
        'Join dependency',
      ],
      correctIndex: 1,
      pastPaperRef: 'Spring 2024 Past Paper',
      explanation:
        '2NF removes partial dependencies where a non-prime attribute depends on part of a composite candidate key.',
    },
    {
      id: 'db-2',
      subject: 'Database Systems',
      topic: 'Indexing & B+ Trees',
      question:
        'In a B+ Tree, actual data pointers or records are stored only in:',
      options: [
        'Root node',
        'Internal nodes',
        'Leaf nodes',
        'Both internal and leaf nodes',
      ],
      correctIndex: 2,
      pastPaperRef: 'Fall 2023 Past Paper',
      explanation:
        'B+ Trees keep all data pointers exclusively in linked leaf nodes for fast range scans.',
    },
    {
      id: 'db-3',
      subject: 'Database Systems',
      topic: 'Transactions',
      question:
        'Which ACID property ensures that a transaction is treated as a single indivisible unit of work?',
      options: ['Consistency', 'Isolation', 'Atomicity', 'Durability'],
      correctIndex: 2,
      pastPaperRef: 'Fall 2021 Past Paper',
      explanation:
        'Atomicity guarantees all-or-nothing execution for database transactions.',
    },
  ],
  'Data Structures': [
    {
      id: 'ds-1',
      subject: 'Data Structures',
      topic: 'Trees',
      question:
        'What is the worst-case time complexity of searching in a balanced AVL Tree with n nodes?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctIndex: 1,
      pastPaperRef: 'Spring 2023 Past Paper',
      explanation:
        'AVL trees keep height logarithmic via rotations, guaranteeing O(log n) search time.',
    },
    {
      id: 'ds-2',
      subject: 'Data Structures',
      topic: 'Graphs',
      question:
        'Which data structure is primarily used to implement Breadth-First Search (BFS)?',
      options: ['Stack', 'Queue', 'Priority Queue', 'Hash Table'],
      correctIndex: 1,
      pastPaperRef: 'Fall 2024 Past Paper',
      explanation:
        'BFS explores graph neighbors level by level using a FIFO Queue.',
    },
    {
      id: 'ds-3',
      subject: 'Data Structures',
      topic: 'Sorting',
      question:
        'Which sorting algorithm has O(n log n) worst-case time complexity?',
      options: ['Quick Sort', 'Insertion Sort', 'Merge Sort', 'Bubble Sort'],
      correctIndex: 2,
      pastPaperRef: 'Fall 2022 Past Paper',
      explanation:
        'Merge Sort guarantees O(n log n) in best, average, and worst cases.',
    },
  ],
};

export default function QuizGeneratorPage() {
  const [subject, setSubject] = useState('Operating Systems');
  const [difficulty, setDifficulty] = useState('Medium');
  const [focusPastPapers, setFocusPastPapers] = useState(true);
  const [step, setStep] = useState('config');

  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});

  const startQuiz = () => {
    // TODO: Phase 2 - Connect to POST /api/quiz/generate
    const selected = questionBank[subject] || questionBank['Operating Systems'];
    setQuestions(selected);
    setCurrentIdx(0);
    setAnswers({});
    setStep('active');
  };

  const selectOption = (qId, optionIdx) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const score = questions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const percent = questions.length
    ? Math.round((score / questions.length) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
            <Sparkles className="w-5 h-5" />
          </span>
          AI Quiz Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate adaptive MCQs aligned with past paper trends and track topic accuracy.
        </p>
      </div>

      {/* Step 1: Configuration */}
      {step === 'config' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-2xl space-y-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Configure Your AI Quiz
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Select Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option>Operating Systems</option>
                <option>Database Systems</option>
                <option>Data Structures</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['Easy', 'Medium', 'Hard'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                      difficulty === lvl
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md shadow-indigo-500/20'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-3.5 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 cursor-pointer">
              <input
                type="checkbox"
                checked={focusPastPapers}
                onChange={(e) => setFocusPastPapers(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Prioritize High-Weightage Past Paper Topics
                </p>
                <p className="text-xs text-slate-600">
                  Focuses questions on concepts repeated across 2021–2025 exams.
                </p>
              </div>
            </label>
          </div>

          <button
            onClick={startQuiz}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white font-semibold px-7 py-3.5 rounded-xl text-sm shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02]"
          >
            <Sparkles className="w-4 h-4" />
            Generate AI Quiz
          </button>
        </div>
      )}

      {/* Step 2: Active Quiz */}
      {step === 'active' && questions[currentIdx] && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-3xl space-y-6 shadow-sm animate-fade-in-up">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Question {currentIdx + 1} of {questions.length} • {difficulty}
            </span>
            <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
              {questions[currentIdx].pastPaperRef}
            </span>
          </div>

          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-500 ease-out rounded-full"
              style={{
                width: `${((currentIdx + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              Topic: {questions[currentIdx].topic}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1.5">
              {questions[currentIdx].question}
            </h2>
          </div>

          <div className="space-y-3">
            {questions[currentIdx].options.map((opt, idx) => {
              const isSelected = answers[questions[currentIdx].id] === idx;
              return (
                <button
                  key={opt}
                  onClick={() => selectOption(questions[currentIdx].id, idx)}
                  className={`w-full text-left p-4 rounded-2xl border text-sm font-medium transition-all duration-200 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs scale-[1.01]'
                      : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="font-bold mr-2.5 text-indigo-600">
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
              className="px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-40 hover:text-slate-900"
            >
              Previous
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIdx((i) => i + 1)}
                disabled={answers[questions[currentIdx].id] === undefined}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-all"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setStep('results')}
                disabled={answers[questions[currentIdx].id] === undefined}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-500/20 transition-all"
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 'results' && (
        <div className="space-y-6 max-w-3xl animate-fade-in-up">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 shadow-sm">
            <div className="flex items-center gap-5">
              {/* Animated SVG Progress Ring */}
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="8"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={213.6}
                    strokeDashoffset={213.6 - (213.6 * percent) / 100}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-slate-900">
                  {percent}%
                </span>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-indigo-600">
                  Quiz Completed • {subject}
                </p>
                <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
                  Score: {score} / {questions.length}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Topic accuracy updates your Weakness Detection report.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setStep('config')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                New Quiz
              </button>
              <Link
                href="/weakness"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-md shadow-indigo-500/20"
              >
                <Target className="w-4 h-4" />
                View Weaknesses
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, i) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-slate-900 text-sm sm:text-base">
                      {i + 1}. {q.question}
                    </h3>
                    {isCorrect ? (
                      <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                        <X className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs space-y-1">
                    <p className="text-slate-600">
                      Your Answer:{' '}
                      <span
                        className={`font-semibold ${
                          isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {q.options[userAns]}
                      </span>
                    </p>
                    {!isCorrect && (
                      <p className="text-emerald-700 font-semibold">
                        Correct Answer: {q.options[q.correctIndex]}
                      </p>
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-slate-900">
                      AI Explanation:{' '}
                    </span>
                    {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}