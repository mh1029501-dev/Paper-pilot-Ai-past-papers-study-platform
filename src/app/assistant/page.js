'use client';

import { useState } from 'react';
import { Bot, Send, Sparkles, BookOpen, RotateCcw } from 'lucide-react';

const quickPrompts = [
  'Explain Banker Algorithm with a past paper example',
  'Summarize 1NF, 2NF, and 3NF for a 5-mark exam answer',
  'Difference between Paging and Segmentation',
  'What are high-weightage topics in Operating Systems?',
];

const initialMessages = [
  {
    id: 'msg-1',
    role: 'assistant',
    content:
      'Assalam-o-Alaikum! I am PaperPilot AI Study Assistant. Choose your subject and ask me to explain tough concepts, summarize past paper topics, or draft structured 5-mark and 10-mark exam answers.',
  },
];

function generateDemoReply(prompt, subject) {
  const lower = prompt.toLowerCase();
  if (lower.includes('banker') || lower.includes('deadlock')) {
    return `Exam-Ready Answer (${subject}):\n\n1. Definition: Banker Algorithm is a deadlock avoidance algorithm that checks system safety before granting resource requests.\n2. Core Matrices: Allocation, Max, Available, and Need (Need = Max - Allocation).\n3. Past Paper Tip: Always write the Safe Sequence step-by-step and explicitly verify Request <= Need to earn full 10/10 marks.`;
  }
  if (lower.includes('1nf') || lower.includes('2nf') || lower.includes('normal')) {
    return `5-Mark Structure for Normalization (${subject}):\n\n• 1NF: Remove repeating groups; keep all attributes atomic.\n• 2NF: Satisfy 1NF + eliminate Partial Dependencies on composite keys.\n• 3NF: Satisfy 2NF + eliminate Transitive Dependencies (A -> B -> C).\n\nExam Tip: Sketch a small before/after table split for maximum marks.`;
  }
  return `PaperPilot AI Breakdown (${subject}):\n\nFor "${prompt}", structure your exam answer like this:\n1. Concise Definition + Intuition (2 Marks)\n2. Core Algorithm / Architecture Diagram (5 Marks)\n3. Advantages, Limitations & Complexity (3 Marks)\n\n(Phase 2 Note: Connect this button to POST /api/assistant using Gemini or OpenAI API.)`;
}

export default function AssistantPage() {
  const [subject, setSubject] = useState('Operating Systems');
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = (textToSend) => {
    const query = (textToSend !== undefined ? textToSend : input).trim();
    if (!query || isLoading) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // TODO: Phase 2 - Connect to fetch('/api/assistant')
    setTimeout(() => {
      const botMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: generateDemoReply(query, subject),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsLoading(false);
    }, 700);
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Bot className="w-5 h-5" />
            </span>
            AI Study Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Exam-oriented AI tutoring built around university marking schemes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-xs">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="text-sm font-medium text-slate-700 bg-transparent focus:outline-none"
            >
              <option>Operating Systems</option>
              <option>Database Systems</option>
              <option>Data Structures</option>
              <option>Computer Networks</option>
            </select>
          </div>
          <button
            onClick={() => setMessages(initialMessages)}
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            title="Reset Chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Studio */}
      <div className="bg-white rounded-3xl border border-slate-200 flex flex-col h-[600px] overflow-hidden shadow-sm">
        {/* Quick Prompts */}
        <div className="p-3.5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-2 overflow-x-auto">
          <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 ml-1" />
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              className="shrink-0 text-xs font-medium bg-white border border-slate-200 hover:border-indigo-400 hover:text-indigo-700 hover:shadow-xs text-slate-700 px-3.5 py-1.5 rounded-full transition-all"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`animate-fade-in-up flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3.5 text-sm whitespace-pre-line leading-relaxed shadow-xs ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-br-none'
                    : 'bg-slate-100 text-slate-800 rounded-bl-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {/* Animated Typing Dots */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 rounded-2xl rounded-bl-none px-4 py-3.5 flex items-center gap-1.5">
                <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-100" />
                <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-200" />
              </div>
            </div>
          )}
        </div>

        {/* Input Box */}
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
            placeholder={`Ask anything about ${subject}...`}
            className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 disabled:opacity-50 text-white font-semibold px-5 py-3 rounded-xl text-sm shadow-md shadow-indigo-500/20 transition-all"
          >
            Send
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}