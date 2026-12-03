'use client';

import { useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Plus,
  Trash2,
  MessageSquare,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import {
  CLASSES_LIST,
  SUBJECTS_BY_CLASS,
  CHAPTERS_BY_SUBJECT,
} from '../../data/mockdata';
import { Card } from '../../components/ui/uikit';

const suggestedPrompts = [
  'Explain this topic in simple words.',
  'Give me examples.',
  'Explain this question step by step.',
  'Summarize this chapter.',
  'Help me understand this concept.',
];

const initialSessions = [
  {
    id: 'chat-1',
    title: 'Class 9th Physics • Kinematics',
    classId: '9th',
    subject: 'Physics',
    chapter: 'Chapter 2: Kinematics',
    topic: 'Equations of Motion',
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        time: '10:00 AM',
        content:
          'Assalam-o-Alaikum! Select your Class (9th–12th), Subject, Chapter, and Topic above. Ask me anything about board exam concepts or past paper questions.',
      },
      {
        id: 'm2',
        role: 'user',
        time: '10:02 AM',
        content: 'Explain this topic in simple words: Equations of Motion.',
      },
      {
        id: 'm3',
        role: 'assistant',
        time: '10:02 AM',
        content:
          'Simple Explanation (Class 9th Physics - Kinematics):\n\nEquations of motion connect 5 quantities: initial velocity (vi), final velocity (vf), acceleration (a), time (t), and distance (S).\n\n1. vf = vi + at (Use when distance S is not given)\n2. S = vi*t + 1/2 a*t^2 (Use when final velocity vf is not given)\n3. 2aS = vf^2 - vi^2 (Use when time t is not given)\n\nBoard Exam Tip: Always write given data and SI units first before putting values in the formula.',
      },
    ],
  },
  {
    id: 'chat-2',
    title: 'Class 10th Math • Matrices',
    classId: '10th',
    subject: 'Mathematics',
    chapter: 'Chapter 1: Matrices & Determinants',
    topic: 'Cramer Rule',
    messages: [
      {
        id: 'm4',
        role: 'assistant',
        time: 'Yesterday',
        content:
          'Ready to help with Class 10th Mathematics! Ask about Cramer Rule or Matrix Inversion Method.',
      },
    ],
  },
];

function buildMockAnswer(prompt, context) {
  return `PaperPilot AI Answer (${context.classId} • ${context.subject} • ${context.chapter}):\n\nTopic Focus: ${
    context.topic || 'General Concept'
  }\n\n1. Simple Concept: For "${prompt}", start by defining the core physical or mathematical principle clearly in 2–3 lines.\n2. Board Exam Example: Include one neat example, equation, or labeled diagram.\n3. Past Paper Marking Tip: Board examiners award separate marks for definition (1), formula/example (2), and final units.\n\n(Mock Frontend Response — Live AI API will connect in Backend Phase.)`;
}

export default function AssistantPage() {
  const [sessions, setSessions] = useState(initialSessions);
  const [activeId, setActiveId] = useState(initialSessions[0].id);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const activeSession =
    sessions.find((s) => s.id === activeId) || sessions[0];

  const subjectsForClass = SUBJECTS_BY_CLASS[activeSession.classId] || [];
  const chaptersForSubject =
    CHAPTERS_BY_SUBJECT[activeSession.subject] || ['Chapter 1'];

  const updateContext = (field, value) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeSession.id) return s;
        const updated = { ...s, [field]: value };
        if (field === 'subject') {
          updated.chapter = (CHAPTERS_BY_SUBJECT[value] || ['Chapter 1'])[0];
        }
        updated.title = `Class ${updated.classId} ${updated.subject}`;
        return updated;
      })
    );
  };

  const createNewChat = () => {
    const newId = `chat-${Date.now()}`;
    const newChat = {
      id: newId,
      title: 'New Study Session',
      classId: '9th',
      subject: 'Physics',
      chapter: 'Chapter 1: Physical Quantities & Measurement',
      topic: '',
      messages: [
        {
          id: `welcome-${Date.now()}`,
          role: 'assistant',
          time: 'Just now',
          content:
            'New study session started! Select your Class, Subject, and Chapter above and ask your question.',
        },
      ],
    };
    setSessions((prev) => [newChat, ...prev]);
    setActiveId(newId);
  };

  const clearConversation = () => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: [
                {
                  id: `cleared-${Date.now()}`,
                  role: 'assistant',
                  time: 'Just now',
                  content: 'Conversation cleared. Ask a new question below!',
                },
              ],
            }
          : s
      )
    );
  };

  const handleSend = (promptText) => {
    const query = (promptText !== undefined ? promptText : input).trim();
    if (!query || isTyping) return;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      time: nowTime,
      content: query,
    };

    const currentSessionId = activeSession.id;
    const contextSnapshot = {
      classId: activeSession.classId,
      subject: activeSession.subject,
      chapter: activeSession.chapter,
      topic: activeSession.topic,
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? { ...s, messages: [...s.messages, userMsg] }
          : s
      )
    );
    setInput('');
    setIsTyping(true);

    // TODO: Phase 2 - Connect to POST /api/assistant
    setTimeout(() => {
      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        time: nowTime,
        content: buildMockAnswer(query, contextSnapshot),
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSessionId
            ? { ...s, messages: [...s.messages, botMsg] }
            : s
        )
      );
      setIsTyping(false);
    }, 650);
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            AI Study Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ask syllabus concepts for Class 9th–12th with board-focused explanations.
          </p>
        </div>
        <button
          onClick={clearConversation}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear Conversation
        </button>
      </div>

      {/* Main Split Layout: Chat History Sidebar + Chat Area */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left: Chat History Sidebar */}
        <Card className="p-4 flex flex-col gap-3 h-fit lg:h-[640px]">
          <button
            onClick={createNewChat}
            className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Study Chat
          </button>

          <p className="text-[11px] font-bold uppercase text-slate-400 px-1 pt-1">
            Chat History
          </p>

          <div className="space-y-1.5 flex-1 overflow-y-auto">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-xl cursor-pointer transition-colors ${
                  s.id === activeSession.id
                    ? 'bg-indigo-50 text-indigo-800'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
                onClick={() => setActiveId(s.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-medium truncate">{s.title}</span>
                </div>
                {sessions.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const remaining = sessions.filter((x) => x.id !== s.id);
                      setSessions(remaining);
                      if (s.id === activeSession.id) {
                        setActiveId(remaining[0].id);
                      }
                    }}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    aria-label="Delete chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Right: Main Chat Area */}
        <Card className="lg:col-span-3 flex flex-col h-[640px] overflow-hidden">
          {/* Context Selectors */}
          <div className="p-3.5 border-b border-slate-100 bg-slate-50 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              value={activeSession.classId}
              onChange={(e) => updateContext('classId', e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
            >
              {CLASSES_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={activeSession.subject}
              onChange={(e) => updateContext('subject', e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
            >
              {subjectsForClass.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>

            <select
              value={activeSession.chapter}
              onChange={(e) => updateContext('chapter', e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
            >
              {chaptersForSubject.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={activeSession.topic}
              onChange={(e) => updateContext('topic', e.target.value)}
              placeholder="Topic (optional)..."
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Suggested Prompts */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            {suggestedPrompts.map((p) => (
              <button
                key={p}
                onClick={() => handleSend(p)}
                className="shrink-0 text-[11px] font-medium bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 px-3 py-1 rounded-full transition-colors"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Conversation Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {activeSession.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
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
              placeholder={`Ask about ${activeSession.subject} (${activeSession.chapter})...`}
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors"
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