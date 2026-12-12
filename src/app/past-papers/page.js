'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Sparkles,
  TrendingUp,
  Upload,
  Filter,
  ExternalLink,
  Sliders,
  ShieldCheck,
  Target,
  BookOpen,
  History,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { EDUCATION_BOARDS } from '@/data/mockdata';
import { Card, Badge, Modal } from '@/components/ui/uikit';
import GeneratedPaperView, {
  LearningLevelBadge,
} from '@/components/GeneratedPaperView';

const DEFAULT_CATEGORIES = [
  {
    id: 'BOARD_PATTERN',
    label: 'Board Pattern Paper',
    description: 'Official Pakistani Board pattern across configured chapters.',
    defaultMcqs: 12,
    defaultShort: 10,
    defaultLong: 3,
    defaultMarks: 65,
    defaultTime: '2 Hours 30 Mins',
  },
  {
    id: 'SHORT_SYLLABUS',
    label: 'Short Syllabus (Smart Syllabus)',
    description: 'Strictly limited to short-syllabus chapters in MongoDB.',
    defaultMcqs: 10,
    defaultShort: 8,
    defaultLong: 2,
    defaultMarks: 45,
    defaultTime: '1 Hour 45 Mins',
  },
  {
    id: 'CHAPTER_WISE',
    label: 'Chapter-Wise Focused Test',
    description: 'Restricted strictly to selected syllabus chapter(s).',
    defaultMcqs: 8,
    defaultShort: 6,
    defaultLong: 2,
    defaultMarks: 35,
    defaultTime: '1 Hour 15 Mins',
  },
  {
    id: 'WEAK_TOPICS_FOCUS',
    label: 'Weak Topics Remediation',
    description: 'Weighted toward weak topics while staying inside syllabus.',
    defaultMcqs: 10,
    defaultShort: 6,
    defaultLong: 2,
    defaultMarks: 40,
    defaultTime: '1 Hour 30 Mins',
  },
  {
    id: 'FULL_BOOK_MOCK',
    label: 'Full Book Mock Exam',
    description: 'Comprehensive full-book mock across all configured chapters.',
    defaultMcqs: 15,
    defaultShort: 12,
    defaultLong: 3,
    defaultMarks: 75,
    defaultTime: '3 Hours',
  },
];

export default function PastPapersPage() {
  const [activeTab, setActiveTab] = useState('case-generator');
  const [curriculum, setCurriculum] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [weaknessSummary, setWeaknessSummary] = useState(null);
  const [savedPapers, setSavedPapers] = useState([]);
  const [activePaper, setActivePaper] = useState(null);

  const [loadingInit, setLoadingInit] = useState(true);
  const [error, setError] = useState('');

  // Case-Based Paper Form
  const [caseForm, setCaseForm] = useState({
    className: 'Class 9',
    boardName: 'FBISE',
    subjectName: 'Physics',
    category: 'BOARD_PATTERN',
    difficulty: 'MEDIUM',
    selectedChapters: [],
    mcqCount: 12,
    shortCount: 10,
    longCount: 3,
    timeAllowed: '2 Hours 30 Mins',
    teacherPrompt: '',
  });
  const [generatingCase, setGeneratingCase] = useState(false);

  // Personalized Paper Form
  const [persForm, setPersForm] = useState({
    className: 'Class 9',
    boardName: 'FBISE',
    subjectName: 'Physics',
    category: 'WEAK_TOPICS_FOCUS',
    selectedChapters: [],
    weakTopicWeightage: 70,
    mcqCount: 10,
    shortCount: 6,
    longCount: 2,
    useManualOverride: false,
    manualPerformancePercentage: 42,
    manualLearningLevel: 'Beginner',
    manualWeakTopics: '',
  });
  const [generatingPers, setGeneratingPers] = useState(false);

  // Archive, 3-Year Trends & Upload
  const [archivePapers, setArchivePapers] = useState([]);
  const [filters, setFilters] = useState({
    className: 'All',
    subject: 'All',
    year: 'All',
    examType: 'All',
  });
  const [previewArchivePaper, setPreviewArchivePaper] = useState(null);

  const [trendParams, setTrendParams] = useState({
    className: 'Class 9',
    subject: 'Physics',
  });
  const [trendResult, setTrendResult] = useState(null);
  const [loadingTrends, setLoadingTrends] = useState(false);

  const [uploadForm, setUploadForm] = useState({
    className: 'Class 9',
    subject: 'Physics',
  });
  const [uploadFile, setUploadFile] = useState(null);
  const [analyzingUpload, setAnalyzingUpload] = useState(false);
  const [myAnalyses, setMyAnalyses] = useState([]);

  const loadAll = useCallback(async () => {
    try {
      const [curr, catRes, weakRes, myPapers, arch, analyses] =
        await Promise.all([
          apiFetch('/lectures/curriculum'),
          apiFetch('/papers/categories').catch(() => ({ categories: DEFAULT_CATEGORIES })),
          apiFetch('/weakness').catch(() => null),
          apiFetch('/papers/personalized').catch(() => []),
          apiFetch('/past-papers').catch(() => []),
          apiFetch('/past-papers/my-analyses').catch(() => []),
        ]);

      const classes = curr?.classes || [];
      setCurriculum(classes);
      if (Array.isArray(catRes?.categories) && catRes.categories.length > 0) {
        setCategories(catRes.categories);
      }
      setWeaknessSummary(weakRes);
      setSavedPapers(Array.isArray(myPapers) ? myPapers : []);
      if (Array.isArray(myPapers) && myPapers.length > 0) {
        setActivePaper((prev) => prev || myPapers[0]);
      }
      setArchivePapers(Array.isArray(arch) ? arch : []);
      setMyAnalyses(Array.isArray(analyses) ? analyses : []);

      if (curr?.activeClassName) {
        setCaseForm((f) => ({ ...f, className: curr.activeClassName }));
        setPersForm((f) => ({ ...f, className: curr.activeClassName }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load past papers data');
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'personalized') setActiveTab('personalized');
      else if (tab === 'case') setActiveTab('case-generator');
      else if (tab === 'archive') setActiveTab('archive');
      else if (tab === 'trends') setActiveTab('trends');
      else if (tab === 'upload') setActiveTab('upload');
    }
    loadAll();
  }, [loadAll]);

  // Helpers for Curriculum Dropdowns
  const getSubjectsFor = (clsName) => {
    const c = curriculum.find((x) => x.name === clsName) || curriculum[0];
    return c?.books || [];
  };
  const getChaptersFor = (clsName, subjName) => {
    const books = getSubjectsFor(clsName);
    const b = books.find((x) => x.name === subjName) || books[0];
    return b?.chapters || [];
  };

  const caseBooks = getSubjectsFor(caseForm.className);
  const caseChapters = getChaptersFor(caseForm.className, caseForm.subjectName);
  const persBooks = getSubjectsFor(persForm.className);
  const persChapters = getChaptersFor(persForm.className, persForm.subjectName);

  const toggleChapter = (formSetter, chapterTitle) => {
    formSetter((prev) => {
      const exists = prev.selectedChapters.includes(chapterTitle);
      return {
        ...prev,
        selectedChapters: exists
          ? prev.selectedChapters.filter((t) => t !== chapterTitle)
          : [...prev.selectedChapters, chapterTitle],
      };
    });
  };

  const handleCategoryChange = (catId) => {
    const spec = categories.find((c) => c.id === catId);
    setCaseForm((prev) => ({
      ...prev,
      category: catId,
      mcqCount: spec?.defaultMcqs ?? prev.mcqCount,
      shortCount: spec?.defaultShort ?? prev.shortCount,
      longCount: spec?.defaultLong ?? prev.longCount,
      timeAllowed: spec?.defaultTime ?? prev.timeAllowed,
    }));
  };

  const handleGenerateCasePaper = async (e) => {
    e.preventDefault();
    setError('');
    setGeneratingCase(true);
    try {
      const res = await apiFetch('/papers/generate-case', {
        method: 'POST',
        body: JSON.stringify(caseForm),
      });
      setActivePaper(res.paper);
      setSavedPapers((prev) => [res.paper, ...prev]);
    } catch (err) {
      setError(err.message || 'Failed to generate case-based paper');
    } finally {
      setGeneratingCase(false);
    }
  };

  const handleGeneratePersonalizedPaper = async (e) => {
    e.preventDefault();
    setError('');
    setGeneratingPers(true);
    try {
      const res = await apiFetch('/papers/personalized/generate', {
        method: 'POST',
        body: JSON.stringify(persForm),
      });
      setActivePaper(res.paper);
      setSavedPapers((prev) => [res.paper, ...prev]);
    } catch (err) {
      setError(err.message || 'Failed to generate personalized paper');
    } finally {
      setGeneratingPers(false);
    }
  };

  const handleFetchTrends = async () => {
    setError('');
    setLoadingTrends(true);
    try {
      const q = `className=${encodeURIComponent(trendParams.className)}&subject=${encodeURIComponent(trendParams.subject)}`;
      const res = await apiFetch(`/past-papers/combined-analysis?${q}`);
      setTrendResult(res);
    } catch (err) {
      setError(err.message || 'Failed to analyze 3-year past papers');
    } finally {
      setLoadingTrends(false);
    }
  };

  const handleUploadAnalyze = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Please select a PDF or image file first.');
      return;
    }
    setError('');
    setAnalyzingUpload(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('className', uploadForm.className);
      fd.append('subject', uploadForm.subject);
      const res = await apiFetch('/past-papers/analyze', {
        method: 'POST',
        body: fd,
      });
      if (res.analysis) {
        setMyAnalyses((prev) => [res.analysis, ...prev]);
      }
      setUploadFile(null);
    } catch (err) {
      setError(err.message || 'OCR analysis failed');
    } finally {
      setAnalyzingUpload(false);
    }
  };

  const filteredArchive = archivePapers.filter((p) => {
    const okClass =
      filters.className === 'All' || p.classId?.name === filters.className;
    const okSubj =
      filters.subject === 'All' || p.subjectId?.name === filters.subject;
    const okYear =
      filters.year === 'All' || String(p.examYear) === filters.year;
    const okType =
      filters.examType === 'All' || p.examType === filters.examType;
    return okClass && okSubj && okYear && okType;
  });

  if (loadingInit) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading Syllabus, Past Papers &amp; AI Paper Studio...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            AI Paper Studio &amp; Past Papers
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Generate strict syllabus-grounded papers by category, build personalized papers from your performance, or analyze 3-year board papers.
          </p>
        </div>

        {weaknessSummary && (
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-xs">
            <span className="text-slate-500 font-medium">Your Level:</span>
            <LearningLevelBadge level={weaknessSummary.learningLevel} />
            <Badge variant="primary">
              {weaknessSummary.overallPerformancePercentage || 0}% Avg
            </Badge>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {[
          { id: 'case-generator', label: 'Case-Based Paper Generator', icon: ShieldCheck },
          { id: 'personalized', label: 'Personalized AI Paper', icon: Target },
          { id: 'archive', label: 'Past Papers Library', icon: BookOpen },
          { id: 'trends', label: '3-Year AI Trends', icon: TrendingUp },
          { id: 'upload', label: 'Upload & OCR Analyze', icon: Upload },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium print:hidden">
          {error}
        </div>
      )}

      {/* TAB 1: CASE-BASED PAPER GENERATOR */}
      {activeTab === 'case-generator' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
            <Card className="lg:col-span-2 p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Case-Based Paper Generation (Strict MongoDB Syllabus Grounding)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every generated question is constrained strictly to your configured Class, Subject, and Chapters in MongoDB — zero out-of-syllabus content.
                </p>
              </div>

              <form onSubmit={handleGenerateCasePaper} className="space-y-4">
                {/* Category Selection Cards */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    1. Select Paper Category / Case
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {categories.map((cat) => {
                      const selected = caseForm.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleCategoryChange(cat.id)}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <p className="text-xs font-bold">{cat.label}</p>
                          <p className="text-[11px] opacity-80 mt-0.5 line-clamp-2">
                            {cat.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Class, Board, Subject, Difficulty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Class
                    </label>
                    <select
                      value={caseForm.className}
                      onChange={(e) => {
                        const nextClass = e.target.value;
                        const nextBooks = getSubjectsFor(nextClass);
                        setCaseForm((p) => ({
                          ...p,
                          className: nextClass,
                          subjectName: nextBooks[0]?.name || 'Physics',
                          selectedChapters: [],
                        }));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {curriculum.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Board
                    </label>
                    <select
                      value={caseForm.boardName}
                      onChange={(e) =>
                        setCaseForm({ ...caseForm, boardName: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {EDUCATION_BOARDS.map((b) => (
                        <option key={b.id} value={b.short}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject / Book
                    </label>
                    <select
                      value={caseForm.subjectName}
                      onChange={(e) =>
                        setCaseForm({
                          ...caseForm,
                          subjectName: e.target.value,
                          selectedChapters: [],
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {caseBooks.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() =>
                            setCaseForm({ ...caseForm, difficulty: d })
                          }
                          className={`py-2 rounded-xl text-[11px] font-bold border ${
                            caseForm.difficulty === d
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Chapter Picker */}
                {caseChapters.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        Syllabus Chapters ({caseForm.selectedChapters.length === 0 ? 'All Configured Chapters' : `${caseForm.selectedChapters.length} Selected`})
                      </label>
                      {caseForm.selectedChapters.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCaseForm({ ...caseForm, selectedChapters: [] })
                          }
                          className="text-[11px] text-indigo-600 font-semibold"
                        >
                          Clear selection (Use All)
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      {caseChapters.map((ch) => {
                        const active = caseForm.selectedChapters.includes(ch.title);
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => toggleChapter(setCaseForm, ch.title)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            Ch {ch.number}: {ch.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Question Counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      MCQs (1M)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={caseForm.mcqCount}
                      onChange={(e) =>
                        setCaseForm({ ...caseForm, mcqCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Short Qs (3M)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={caseForm.shortCount}
                      onChange={(e) =>
                        setCaseForm({
                          ...caseForm,
                          shortCount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Long Qs (5M)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={caseForm.longCount}
                      onChange={(e) =>
                        setCaseForm({
                          ...caseForm,
                          longCount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Time Allowed
                    </label>
                    <input
                      type="text"
                      value={caseForm.timeAllowed}
                      onChange={(e) =>
                        setCaseForm({ ...caseForm, timeAllowed: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={generatingCase}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl text-xs sm:text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  {generatingCase
                    ? 'Generating Syllabus-Grounded Paper...'
                    : 'Generate Case-Based Question Paper'}
                </button>
              </form>
            </Card>

            {/* Saved Generated Papers List */}
            <Card className="p-5 space-y-3 h-fit">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                My Generated Papers ({savedPapers.length})
              </h3>
              {savedPapers.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No generated papers yet. Create one using the form!
                </p>
              ) : (
                <div className="space-y-2 max-h-[460px] overflow-y-auto">
                  {savedPapers.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => setActivePaper(p)}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                        activePaper?._id === p._id
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Badge variant={p.isPersonalized ? 'warning' : 'primary'}>
                          {p.isPersonalized ? 'Personalized' : p.category}
                        </Badge>
                        <span className="font-bold text-slate-700">
                          {p.totalMarks}M
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 line-clamp-1">
                        {p.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {p.className} • {p.subjectName} • {p.difficulty}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {activePaper && (
            <GeneratedPaperView
              paper={activePaper}
              onAnalyticsUpdated={() => loadAll()}
            />
          )}
        </div>
      )}

      {/* TAB 2: PERSONALIZED AI QUESTION PAPER GENERATOR */}
      {activeTab === 'personalized' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
            <Card className="lg:col-span-2 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-5 h-5 text-indigo-600" />
                    Personalized Paper Generator (Performance &amp; Weak-Area Driven)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Calibrated to your learning level with 60–75% weightage on weak topics, strictly inside configured syllabus.
                  </p>
                </div>
              </div>

              {/* Stored Performance Snapshot */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Stored Student Analytics Snapshot
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">
                      {weaknessSummary?.overallPerformancePercentage || 0}% Score
                    </Badge>
                    <LearningLevelBadge level={weaknessSummary?.learningLevel} />
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  <span className="font-semibold">Detected Weak Topics:</span>{' '}
                  {weaknessSummary?.weakTopics?.length > 0
                    ? weaknessSummary.weakTopics
                        .slice(0, 5)
                        .map((w) => `${w.topic} (${w.accuracy}%)`)
                        .join(', ')
                    : 'No weak topics recorded yet — attempt a quiz or enable Manual Override below to test/demo!'}
                </p>
              </div>

              <form onSubmit={handleGeneratePersonalizedPaper} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Class
                    </label>
                    <select
                      value={persForm.className}
                      onChange={(e) => {
                        const nextClass = e.target.value;
                        const nextBooks = getSubjectsFor(nextClass);
                        setPersForm((p) => ({
                          ...p,
                          className: nextClass,
                          subjectName: nextBooks[0]?.name || 'Physics',
                          selectedChapters: [],
                        }));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {curriculum.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Board
                    </label>
                    <select
                      value={persForm.boardName}
                      onChange={(e) =>
                        setPersForm({ ...persForm, boardName: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {EDUCATION_BOARDS.map((b) => (
                        <option key={b.id} value={b.short}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject
                    </label>
                    <select
                      value={persForm.subjectName}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          subjectName: e.target.value,
                          selectedChapters: [],
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {persBooks.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Syllabus Category
                    </label>
                    <select
                      value={persForm.category}
                      onChange={(e) =>
                        setPersForm({ ...persForm, category: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Chapter filter */}
                {persChapters.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Optional Chapter Scope ({persForm.selectedChapters.length || 'All'} Selected)
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      {persChapters.map((ch) => {
                        const active = persForm.selectedChapters.includes(ch.title);
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => toggleChapter(setPersForm, ch.title)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            Ch {ch.number}: {ch.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Weightage & Counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Weak Topic Weight ({persForm.weakTopicWeightage}%)
                    </label>
                    <input
                      type="range"
                      min={60}
                      max={75}
                      step={5}
                      value={persForm.weakTopicWeightage}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          weakTopicWeightage: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      MCQs
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={25}
                      value={persForm.mcqCount}
                      onChange={(e) =>
                        setPersForm({ ...persForm, mcqCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Short Qs
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={persForm.shortCount}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          shortCount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Long Qs
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={persForm.longCount}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          longCount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* Manual Override Toggle for Demo / Testing */}
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-amber-700" />
                      Manual Input / Override Mode (Demo &amp; Calibration Testing)
                    </span>
                    <input
                      type="checkbox"
                      checked={persForm.useManualOverride}
                      onChange={(e) =>
                        setPersForm({
                          ...persForm,
                          useManualOverride: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  {persForm.useManualOverride && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Performance % (0–100)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={persForm.manualPerformancePercentage}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const autoLvl =
                              val < 50
                                ? 'Beginner'
                                : val < 80
                                  ? 'Intermediate'
                                  : 'Advanced';
                            setPersForm({
                              ...persForm,
                              manualPerformancePercentage: val,
                              manualLearningLevel: autoLvl,
                            });
                          }}
                          className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Learning Level
                        </label>
                        <select
                          value={persForm.manualLearningLevel}
                          onChange={(e) =>
                            setPersForm({
                              ...persForm,
                              manualLearningLevel: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-medium"
                        >
                          <option value="Beginner">Beginner (&lt;50%)</option>
                          <option value="Intermediate">Intermediate (50–79%)</option>
                          <option value="Advanced">Advanced (80%+)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Weak Topics (comma separated)
                        </label>
                        <input
                          type="text"
                          value={persForm.manualWeakTopics}
                          onChange={(e) =>
                            setPersForm({
                              ...persForm,
                              manualWeakTopics: e.target.value,
                            })
                          }
                          placeholder="e.g. Kinematics, Dynamics"
                          className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={generatingPers}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl text-xs sm:text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  {generatingPers
                    ? 'Calibrating Personalized Paper...'
                    : 'Generate Personalized Question Paper'}
                </button>
              </form>
            </Card>

            {/* Saved Personalized Papers */}
            <Card className="p-5 space-y-3 h-fit">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                Saved Personalized Papers
              </h3>
              <div className="space-y-2 max-h-[460px] overflow-y-auto">
                {savedPapers.filter((p) => p.isPersonalized).length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    Generate your first personalized paper to view, print, or attempt it here.
                  </p>
                ) : (
                  savedPapers
                    .filter((p) => p.isPersonalized)
                    .map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => setActivePaper(p)}
                        className={`w-full text-left p-3 rounded-xl border text-xs ${
                          activePaper?._id === p._id
                            ? 'border-indigo-600 bg-indigo-50'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <LearningLevelBadge
                            level={p.personalizationMeta?.learningLevel}
                          />
                          <span className="font-bold text-slate-700">
                            {p.totalMarks}M
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 line-clamp-1">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Weak Focus:{' '}
                          {p.personalizationMeta?.actualWeakTopicWeightage ?? 70}%
                        </p>
                      </button>
                    ))
                )}
              </div>
            </Card>
          </div>

          {activePaper && (
            <GeneratedPaperView
              paper={activePaper}
              onAnalyticsUpdated={() => loadAll()}
            />
          )}
        </div>
      )}

      {/* TAB 3: PAST PAPERS ARCHIVE */}
      {activeTab === 'archive' && (
        <div className="space-y-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Filter className="w-4 h-4 text-indigo-600" />
              Filter Official Board Past Papers
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <select
                value={filters.className}
                onChange={(e) =>
                  setFilters({ ...filters, className: e.target.value })
                }
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="All">All Classes</option>
                {curriculum.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={filters.subject}
                onChange={(e) =>
                  setFilters({ ...filters, subject: e.target.value })
                }
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="All">All Subjects</option>
                {[
                  'Physics',
                  'Mathematics',
                  'Chemistry',
                  'Biology',
                  'Computer Science',
                  'English',
                  'Urdu',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={filters.year}
                onChange={(e) =>
                  setFilters({ ...filters, year: e.target.value })
                }
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="All">All Years</option>
                {['2026', '2025', '2024', '2023'].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                value={filters.examType}
                onChange={(e) =>
                  setFilters({ ...filters, examType: e.target.value })
                }
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="All">All Exam Types</option>
                <option value="Annual">Annual</option>
                <option value="Supplementary">Supplementary</option>
              </select>
            </div>
          </Card>

          {filteredArchive.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500">
              No past papers match these filters yet. Use the Case-Based or Personalized Generator tabs to create AI practice papers anytime!
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredArchive.map((p) => (
                <Card key={p._id} className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <Badge variant="primary">{p.classId?.name}</Badge>
                      <Badge variant="neutral">{p.boardId?.shortName}</Badge>
                      <Badge variant="success">{p.examYear}</Badge>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900">{p.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {p.subjectId?.name} • {p.examType} • {p.totalMarks} Marks
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {p.aiAnalysis && (
                      <button
                        onClick={() => setPreviewArchivePaper(p)}
                        className="flex-1 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold"
                      >
                        AI Insights
                      </button>
                    )}
                    <a
                      href={p.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      Open File <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: 3-YEAR AI COMBINED TRENDS */}
      {activeTab === 'trends' && (
        <div className="space-y-5">
          <Card className="p-6 space-y-4">
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              3-Year Combined Past Paper Trend Analysis
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Class
                </label>
                <select
                  value={trendParams.className}
                  onChange={(e) =>
                    setTrendParams({ ...trendParams, className: e.target.value })
                  }
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {curriculum.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject
                </label>
                <select
                  value={trendParams.subject}
                  onChange={(e) =>
                    setTrendParams({ ...trendParams, subject: e.target.value })
                  }
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {getSubjectsFor(trendParams.className).map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleFetchTrends}
                disabled={loadingTrends}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                {loadingTrends ? 'Analyzing 3-Year Trends...' : 'Run 3-Year AI Analysis'}
              </button>
            </div>
          </Card>

          {trendResult?.analysis && (
            <Card className="p-6 space-y-4">
              <p className="text-sm font-bold text-slate-900">
                Trend Summary ({trendParams.className} {trendParams.subject})
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                {trendResult.analysis.summary}
              </p>
              {trendResult.analysis.examPattern && (
                <div className="p-3.5 rounded-xl bg-indigo-50 text-xs text-indigo-950">
                  <span className="font-bold">Exam Pattern: </span>
                  {trendResult.analysis.examPattern}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Repeated Questions
                  </h4>
                  {(trendResult.analysis.repeatedQuestions || []).map((rq, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <p className="font-semibold text-slate-900">{rq.question}</p>
                      <p className="text-slate-500 mt-1">
                        {rq.frequency} • {rq.marks}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    High-Weightage Topics
                  </h4>
                  {(trendResult.analysis.importantTopics || []).map((t, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{t.topic}</p>
                        <p className="text-slate-500">{t.reason}</p>
                      </div>
                      <Badge variant="primary">{t.weightagePercent}%</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 5: UPLOAD & OCR ANALYZE */}
      {activeTab === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-bold text-base text-slate-900">
              Upload Past Paper for AI OCR Analysis
            </h2>
            <form onSubmit={handleUploadAnalyze} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={uploadForm.className}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, className: e.target.value })
                  }
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {curriculum.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={uploadForm.subject}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, subject: e.target.value })
                  }
                  placeholder="Subject"
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="text-xs"
              />
              <button
                type="submit"
                disabled={analyzingUpload}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                {analyzingUpload
                  ? 'Uploading & Running OCR Analysis...'
                  : 'Upload & Analyze with Gemini AI'}
              </button>
            </form>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="font-bold text-base text-slate-900">
              Your Uploaded Paper Analyses ({myAnalyses.length})
            </h2>
            {myAnalyses.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No past papers uploaded yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto">
                {myAnalyses.map((a) => (
                  <div
                    key={a._id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{a.fileName}</span>
                      <Badge variant="primary">
                        {a.className} • {a.subject}
                      </Badge>
                    </div>
                    <p className="text-slate-600">{a.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(previewArchivePaper)}
        onClose={() => setPreviewArchivePaper(null)}
        title={previewArchivePaper?.title || ''}
      >
        {previewArchivePaper?.aiAnalysis && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-700">{previewArchivePaper.aiAnalysis.summary}</p>
            {(previewArchivePaper.aiAnalysis.importantTopics || []).map((t, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-900">
                  {t.topic} ({t.weightagePercent}%)
                </p>
                <p className="text-slate-600">{t.reason}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
