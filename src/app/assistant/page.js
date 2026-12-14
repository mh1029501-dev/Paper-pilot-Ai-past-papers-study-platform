'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bot,
  Send,
  Plus,
  Trash2,
  MessageSquare,
  Copy,
  Check,
  Sparkles,
  Code2,
} from 'lucide-react';
import { apiFetch } from '@/lib/apiclient';
import { useAuth } from '@/context/authcontext';
import { Card } from '@/components/ui/uikit';

const STARTER_CARDS = [
  {
    title: 'Latest Book Chapters',
    prompt:
      'Class 9 Computer Science (New Syllabus 2025-2026) ke saare chapters ke naam batao',
  },
  {
    title: 'Step-by-Step Numerical',
    prompt:
      'Class 9 Physics ka ek important Kinematics numerical step-by-step solve karke samjhao',
  },
  {
    title: 'Coding & Practical Help',
    prompt:
      'Mujhe ek clean HTML + CSS student profile page ka complete code do',
  },
  {
    title: 'Board Exam Preparation',
    prompt:
      'Class 10 Chemistry ke most important short questions aur formulas batao',
  },
];

function renderInlineMarkdown(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 text-indigo-800 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedMessage({ content, isUser }) {
  const [copiedBlock, setCopiedBlock] = useState(null);

  if (isUser) {
    return <div className="whitespace-pre-wrap leading-relaxed">{content}</div>;
  }

  const segments = String(content || '').split(/(```[\s\S]*?```)/g);

  const handleCopyCode = (idx, codeText) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(codeText);
    }
    setCopiedBlock(idx);
    setTimeout(() => setCopiedBlock(null), 1500);
  };

  return (
    <div className="space-y-2.5 leading-relaxed">
      {segments.map((seg, segIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang =
            firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : 'code';
          const code =
            firstNewline !== -1 ? inner.slice(firstNewline + 1).trim() : inner.trim();

          return (
            <div
              key={segIdx}
              className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 text-slate-100 my-2"
            >
              <div className="flex items-center justify-between px-3.5 py-2 bg-slate-800 border-b border-slate-700 text-[11px]">
                <span className="font-mono font-semibold text-indigo-300 flex items-center gap-1.5 uppercase">
                  <Code2 className="w-3.5 h-3.5" />
                  {lang || 'code'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(segIdx, code)}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-medium"
                >
                  {copiedBlock === segIdx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Code
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={segIdx} className="space-y-1.5">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trim();
              if (!line) return <div key={lineIdx} className="h-1" />;

              if (line.startsWith('### ')) {
                return (
                  <h4
                    key={lineIdx}
                    className="font-bold text-sm text-slate-900 pt-1"
                  >
                    {renderInlineMarkdown(line.slice(4))}
                  </h4>
                );
              }
              if (line.startsWith('## ')) {
                return (
                  <h3
                    key={lineIdx}
                    className="font-bold text-base text-slate-900 pt-1.5"
                  >
                    {renderInlineMarkdown(line.slice(3))}
                  </h3>
                );
              }
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-indigo-600 font-bold mt-0.5">•</span>
                    <span className="flex-1">
                      {renderInlineMarkdown(line.replace(/^[-*•]\s+/, ''))}
                    </span>
                  </div>
                );
              }
              const numMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
              if (numMatch) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-indigo-600 font-bold shrink-0">
                      {numMatch[1]}.
                    </span>
                    <span className="flex-1">
                      {renderInlineMarkdown(numMatch[2])}
                    </span>
                  </div>
                );
              }

              return (
                <p key={lineIdx} className="text-slate-800">
                  {renderInlineMarkdown(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function AssistantPage() {
  const { profile } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const createEmptyStarter = useCallback(() => {
    const starterId = `session-${Date.now()}`;
    return {
      id: starterId,
      title: 'New Study Chat',
      messages: [],
    };
  }, []);

  const loadSessions = useCallback(async () => {
    try {
      const list = await apiFetch('/assistant/sessions');
      if (Array.isArray(list) && list.length > 0) {
        setSessions(list);
        setActiveId((prev) => prev || list[0].id);
      } else {
        const fresh = createEmptyStarter();
        setSessions([fresh]);
        setActiveId(fresh.id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load chat history');
    } finally {
      setLoadingHistory(false);
    }
  }, [createEmptyStarter]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const activeSession =
    sessions.find((s) => s.id === activeId) || sessions[0] || null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, isTyping]);

  const createNewChat = () => {
    const fresh = createEmptyStarter();
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setError('');
  };

  const deleteSession = async (sessionId) => {
    try {
      await apiFetch(`/assistant/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
      const remaining = sessions.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createEmptyStarter();
        setSessions([fresh]);
        setActiveId(fresh.id);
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
    const nextAutoTitle =
      activeSession.title === 'New Study Chat'
        ? query.length > 42
          ? `${query.slice(0, 42).trim()}...`
          : query
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? {
              ...s,
              title: nextAutoTitle,
              messages: [...(s.messages || []), tempUserMsg],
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
          sessionTitle: nextAutoTitle,
          message: query,
        }),
      });

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSessionId
            ? {
                ...s,
                title: res.sessionTitle || s.title,
                messages: [...(s.messages || []), res.reply],
              }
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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasMessages = (activeSession?.messages || []).length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            AI Study Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Ask anything about Class 9–12 books, latest chapters, numericals, coding, or board exams — in English, Urdu, or Roman Urdu.
          </p>
        </div>
        {profile?.className && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700 self-start">
            <Sparkles className="w-3.5 h-3.5" />
            {profile.className} • {profile.boardName || 'Pakistani Board'}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left Sidebar: Saved Chats */}
        <Card className="p-4 flex flex-col gap-3 h-fit lg:h-[670px]">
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
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl cursor-pointer transition-colors ${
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

        {/* Main Clean Chat Panel (Zero Cluttered Dropdown Boxes) */}
        <Card className="lg:col-span-3 flex flex-col h-[670px] overflow-hidden">
          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {!hasMessages ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6 py-8">
                <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Bot className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-bold text-slate-900">
                    How can I help you study today?
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Kisi bhi class (9th, 10th, 11th, 12th), book, chapter, numerical, formula, past paper ya coding ka sawal seedha neeche likhein — English, Urdu ya Roman Urdu mein!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                  {STARTER_CARDS.map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => handleSend(card.prompt)}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50 hover:border-indigo-300 transition-all space-y-1"
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {card.title}
                      </p>
                      <p className="text-[11px] text-slate-600 line-clamp-2">
                        {card.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              (activeSession?.messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-sm ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-slate-100/90 border border-slate-200/80 text-slate-800 rounded-bl-none'
                    }`}
                  >
                    <FormattedMessage
                      content={msg.content}
                      isUser={msg.role === 'user'}
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-1 px-1">
                    <span className="text-[10px] text-slate-400">
                      {msg.time}
                    </span>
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
              ))
            )}

            {isTyping && (
              <div className="flex items-start">
                <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-100" />
                  <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-200" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Clean Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-slate-100 bg-white flex items-end gap-3"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask any Class 9–12 study question, book chapters, numerical, or code..."
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm resize-none max-h-32 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shrink-0"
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