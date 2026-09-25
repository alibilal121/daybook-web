import { useEffect, useRef, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ArrowLeft, Send, Sparkles, User, Theater, Lightbulb,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';

import { useLocale } from '../../contexts/LocaleContext';
export default function RoleplayChat() {
  const { t } = useLocale();
  const { scenarioId } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [scenario, setScenario] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const bottomRef = useRef(null);

  useSetPageTitle({ title: scenario?.title || t('practice.roleplay') });

  // ── Start session + load scenario ──
  useEffect(() => {
    (async () => {
      try {
        const [sRes, sessionRes] = await Promise.all([
          api.get(`/learning/roleplay/scenarios/${scenarioId}`),
          api.post('/learning/roleplay/sessions', { scenario_id: scenarioId }).catch(() => ({ data: null })),
        ]);
        setScenario(sRes.data);
        if (sessionRes.data?.id) {
          setSessionId(sessionRes.data.id);
        }
        if (sRes.data?.opening_line) {
          setMessages([{
            id: 'opening',
            role: 'assistant',
            text: sRes.data.opening_line,
            created_at: new Date().toISOString(),
          }]);
        }
      } catch (err) {
        toast.error(t('practice.failedToStartScenario'));
      } finally {
        setLoading(false);
      }
    })();
  }, [scenarioId]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const send = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);

    const userMsg = {
      id: Date.now(),
      role: 'user',
      text,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await api.post(`/learning/roleplay/sessions/${sessionId || 'new'}/message`, {
        scenario_id: scenarioId,
        text,
      });

      const reply = res.data?.reply || res.data?.text || "I'm not sure how to respond.";
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        text: reply,
        created_at: new Date().toISOString(),
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 2,
        role: 'assistant',
        text: "(Couldn't respond — please try again.)",
        error: true,
        created_at: new Date().toISOString(),
      }]);
      toast.error(err.response?.data?.error || t('practice.failedToSend'));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-zinc-200 border-t-purple-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-zinc-500 mb-4">{t('practice.scenarioNotFound')}</p>
          <button onClick={() => nav('/practice/roleplay')} className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium">{t('auto.back')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      {/* Header */}

      {/* Scenario banner (compact) */}
      {scenario.description && (
        <div className="border-b border-zinc-200 bg-purple-50 px-4 lg:px-6 py-3">
          <div className="max-w-3xl mx-auto flex items-start gap-2">
            <Lightbulb size={15} className="text-purple-600 shrink-0 mt-0.5" />
            <div className="text-xs text-purple-900 leading-relaxed">
              {scenario.description}
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-5">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map(m => (
            <Bubble key={m.id} message={m} isMe={m.role === 'user'} />
          ))}
          {sending && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                <Theater size={14} className="text-purple-600" />
              </div>
              <div className="bg-white border border-zinc-200 rounded-2xl rounded-bl-sm px-4 py-3 inline-flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <form onSubmit={send} className="border-t border-zinc-200 bg-white px-4 lg:px-6 py-3 shrink-0">
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); }
            }}
            placeholder={t('auto.type_your_response')}
            rows={1}
            className="flex-1 resize-none max-h-32 px-4 py-2.5 rounded-2xl border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center hover:bg-purple-700 transition disabled:opacity-40 disabled:pointer-events-none shrink-0"
          >
            <Send size={16} strokeWidth={2.2} />
          </button>
        </div>
      </form>
    </div>
  );
}

function Bubble({ message, isMe }) {
  return (
    <div className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
        isMe ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'
      }`}>
        {isMe ? <User size={14} /> : <Theater size={14} />}
      </div>
      <div className={`max-w-[75%] ${isMe ? 'text-right' : ''}`}>
        <div
          className={`inline-block px-4 py-2.5 text-sm break-words whitespace-pre-wrap leading-relaxed text-left ${
            isMe
              ? 'bg-emerald-600 text-white rounded-2xl rounded-tr-sm'
              : message.error
              ? 'bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl rounded-tl-sm'
              : 'bg-white border border-zinc-200 text-zinc-900 rounded-2xl rounded-tl-sm'
          }`}
        >
          {message.text}
        </div>
      </div>
    </div>
  );
}
