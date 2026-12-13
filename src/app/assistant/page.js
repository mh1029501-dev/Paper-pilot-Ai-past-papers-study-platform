'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Plus,
  Trash2,
  MessageSquare,
  Copy,
  Check,
  BookOpen,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { Card } from '@/components/ui/uikit';

const ALLOWED_CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];

const suggestedPrompts = [
  'List all chapters of this book with chapter numbers.',
  'Explain this chapter in easy Roman Urdu.',
  'Give important board short questions with answers.',
  'Solve an important numerical step by step.',
  'Summarize the key formulas and definitions.',
];

export default function AssistantPage() {
  const [curriculum, setCurriculum] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [context, setContext] = useState({
    className: 'Class 9',
    subject: 'Physics',
    chapter: 'All Chapters',
    topic: '',
  });
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const loadData = useCallback(async () => {
    try {
      const [list, curr] = await Promise.all([
        apiFetch('/assistant/sessions'),
        apiFetch('/lectures/curriculum'),
      ]);

      const filteredClasses = (curr.classes || [])
        .filter((c) => ALLOWED_CLASSES.includes(c.name))
        .sort(
          (a, b) =>
            ALLOWED_CLASSES.indexOf(a.name) - ALLOWED_CLASSES.indexOf(b.name),
        );

      const finalClasses =
        filteredClasses.length > 0 ? filteredClasses : curr.classes || [];
      setCurriculum(finalClasses);

      if (Array.isArray(list) && list.length > 0) {
        setSessions(list);
        setActiveId((prev) => prev || list[0].id);
      } else {
        const starterId = `session-${Date.now()}`;
        setSessions([
          {
            id: starterId,
            title: 'New Study Chat',
            className: 'Class 9',
            subject: 'Physics',
            chapter: 'All Chapters',
            topic: '',
            messages: [
              {
                id: 'welcome',
                role: 'assistant',
                time: 'Now',
                content:
                  'Assalam-o-Alaikum! Upar se apni Class (9th–12th), Subject aur Chapter select karein aur apna sawal English, Urdu, ya Roman Urdu mein poochein — main bilkul aapke sawal ke mutabiq exact jawab doonga.',
              },
            ],
          },
        ]);
        setActiveId(starterId);
      }

      return finalClasses;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let urlCls = '';
    let urlSubj = '';
    let urlCh = '';
    let urlTop = '';

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      urlCls = params.get('className') || '';
      urlSubj = params.get('subject') || '';
      urlCh = params.get('chapter') || '';
      urlTop = params.get('topic') || '';
    }

    loadData().then((classes) => {
      if (!classes || classes.length === 0) return;
      const clsObj =
        classes.find((c) => c.name === (urlCls || 'Class 9')) || classes[0];
      const bookObj =
        clsObj?.books?.find((b) => b.name === (urlSubj || 'Physics')) ||
        clsObj?.books?.[0];
      const chMatch = urlCh
        ? bookObj?.chapters?.find(
            (ch) => ch.title.toLowerCase() === urlCh.toLowerCase(),
          )
        : null;

      setContext({
        className: clsObj?.name || 'Class 9',
        subject: bookObj?.name || 'Physics',
        chapter: chMatch
          ? chMatch.title
          : bookObj?.chapters?.[0]?.title || 'All Chapters',
        topic: urlTop || '',
      });
    });
  }, [loadData]);

  const activeSession =
    sessions.find((s) => s.id === activeId) || sessions[0] || null;

  const activeClassObj =
    curriculum.find((c) => c.name === context.className) || curriculum[0];
  const books = activeClassObj?.books || [];
  const activeBookObj =
    books.find((b) => b.name === context.subject) || books[0];
  const chapters = activeBookObj?.chapters || [];
  const activeChapterObj = chapters.find((ch) => ch.title === context.chapter);
  const topicSuggestions =
    activeChapterObj?.importantTopics?.length > 0
      ? activeChapterObj.importantTopics
      : activeChapterObj?.topics || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, isTyping]);

  const handleClassChange = (nextClassName) => {
    const nextClsObj =
      curriculum.find((c) => c.name === nextClassName) || curriculum[0];
    const nextBookObj = nextClsObj?.books?.[0];
    setContext({
      className: nextClassName,
      subject: nextBookObj?.name || 'Physics',
      chapter: nextBookObj?.chapters?.[0]?.title || 'All Chapters',
      topic: '',
    });
  };

  const handleSubjectChange = (nextSubjectName) => {
    const nextBookObj =
      books.find((b) => b.name === nextSubjectName) || books[0];
    setContext({
      className: context.className,
      subject: nextSubjectName,
      chapter: nextBookObj?.chapters?.[0]?.title || 'All Chapters',
      topic: '',
    });
  };

  const handleChapterChange = (nextChapter) => {
    setContext({
      ...context,
      chapter: nextChapter,
      topic: '',
    });
  };

  const createNewChat = () => {
    const newId = `session-${Date.now()}`;
    const fresh = {
      id: newId,
      title: `${context.className} ${context.subject}`,
      ...context,
      messages: [
        {
          id: `welcome-${Date.now()}`,
          role: 'assistant',
          time: 'Now',
          content: `New study chat ready for ${context.className} ${context.subject}${
            context.chapter && context.chapter !== 'All Chapters'
              ? ` (${context.chapter})`
              : ''
          }. Apna sawal English, Urdu, ya Roman Urdu mein poochein!`,
        },
      ],
    };
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(newId);
  };

  const deleteSession = async (sessionId) => {
    try {
      await apiFetch(`/assistant/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
      const remaining = sessions.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        await loadData();
      } else {
        setSessions(remaining);
        if (activeId === sessionId) setActiveId(remaining[0].id);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSend = async (promptOverride) => {
    const query = (promptOverride !== undefined ? promptOverride : input).trim();
    if (!query || isTyping || !activeSession) return;
    setError('');

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const tempUserMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      time: nowTime,
      content: query,
    };

    const currentSessionId = activeSession.id;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? {
              ...s,
              title: `${context.className} ${context.subject}`,
              messages: [...s.messages, tempUserMsg],
            }
          : s,
      ),
    );
    setInput('');
    setIsTyping(true);

    try {
      const res = await apiFetch('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: currentSessionId,
          sessionTitle: `${context.className} ${context.subject}`,
          className: context.className,
          subject: context.subject,
          chapter: context.chapter,
          topic: context.topic,
          message: query,
        }),
      });

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSessionId
            ? { ...s, messages: [...s.messages, res.reply] }
            : s,
        ),
      );
    } catch (err) {
      setError(err.message || 'AI Assistant failed to respond.');
    } finally {
      setIsTyping(false);
    }
  };

  const copyText = (id, text) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Bot className="w-6 h-6 text-indigo-600" />
          AI Study Assistant (Class 9th–12th Personal Tutor)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Grounded in exact Class 9–12 chapters &amp; textbooks. Ask in English, Urdu, or Roman Urdu and get the exact answer format you need.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left Sidebar: Saved Chats */}
        <Card className="p-4 flex flex-col gap-3 h-fit lg:h-[680px]">
          <button
            onClick={createNewChat}
            className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl"
          >
            <Plus className="w-4 h-4" />
            New Study Chat
          </button>

          <p className="text-[11px] font-bold uppercase text-slate-400 px-1">
            Saved Chat History
          </p>

          <div className="space-y-1.5 flex-1 overflow-y-auto">
            {loadingHistory ? (
              <p className="text-xs text-slate-400 px-2">Loading history...</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setActiveId(s.id)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl cursor-pointer ${
                    s.id === activeSession?.id
                      ? 'bg-indigo-50 text-indigo-800'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs font-medium truncate">
                      {s.title}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(s.id);
                    }}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    aria-label="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Main Chat Panel */}
        <Card className="lg:col-span-3 flex flex-col h-[680px] overflow-hidden">
          {/* Class -> Subject -> Chapter -> Topic Context Selectors */}
          <div className="p-3.5 border-b border-slate-100 bg-slate-50 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <select
                value={context.className}
                onChange={(e) => handleClassChange(e.target.value)}
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                {curriculum.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={context.subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={context.chapter}
                onChange={(e) => handleChapterChange(e.target.value)}
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
              >
                <option value="All Chapters">
                  All Chapters ({chapters.length})
                </option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.title}>
                    Ch {ch.number}: {ch.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={context.topic}
                onChange={(e) =>
                  setContext({ ...context, topic: e.target.value })
                }
                placeholder="Topic (optional)..."
                className="px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs"
              />
            </div>

            {topicSuggestions.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                  Topics:
                </span>
                {topicSuggestions.slice(0, 7).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setContext({ ...context, topic: t })}
                    className={`shrink-0 text-[11px] px-2.5 py-0.5 rounded-full border transition-colors ${
                      context.topic === t
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            {suggestedPrompts.map((p) => (
              <button
                key={p}
                onClick={() => handleSend(p)}
                className="shrink-0 text-[11px] font-medium bg-slate-50 hover:bg-indigo-50 border border-slate-200 px-3 py-1 rounded-full"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {(activeSession?.messages || []).map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-none'
                      : 'bg-slate-100 text-slate-800 rounded-bl-none'
                  }`}
                >
                  {msg.content}
                </div>
                <div className="flex items-center gap-2 mt-1 px-1">
                  <span className="text-[10px] text-slate-400">{msg.time}</span>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => copyText(msg.id, msg.content)}
                      className="text-[10px] text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-start">
                <div className="bg-slate-100 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-100" />
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-200" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-slate-100 bg-white flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${context.className} ${context.subject} (${context.chapter}) in English, Urdu, or Roman Urdu...`}
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-sm"
            >
              Send
              <Send className="w-4 h-4" />
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}