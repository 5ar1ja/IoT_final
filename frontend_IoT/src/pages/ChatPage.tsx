import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Send, UserRound } from "lucide-react";
import { ApiError } from "../api/client";
import { sendChatMessage } from "../api/ai";

interface Message {
  id: number;
  role: "assistant" | "user";
  text: string;
}

function formatMessage(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={index}>{part.slice(2, -2)}</strong>
      : part,
  );
}

const starter: Message = {
  id: 0,
  role: "assistant",
  text: "Здравствуйте! Я AI-ассистент CardioPulse. Могу помочь разобраться с показателями давления и пульса. Что вас интересует?",
};

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([starter]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, sending]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    setError(null);
    setMessages((current) => [...current, { id: Date.now(), role: "user", text }]);
    setSending(true);
    try {
      const response = await sendChatMessage(text);
      if (!response?.reply?.trim()) throw new Error("Сервер вернул пустой ответ.");
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: response.reply }]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Не удалось отправить сообщение. Проверьте подключение к серверу.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="chat-card">
      <div className="chat-heading">
        <div className="chat-bot-icon"><Bot size={22} /></div>
        <div><h2>AI-ассистент</h2><p>Задайте вопрос о здоровье сердца и ваших показателях</p></div>
        <span className="chat-online"><i /> DeepSeek</span>
      </div>
      <div className="chat-messages" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`chat-message ${message.role}`}>
            <div className="chat-avatar">{message.role === "assistant" ? <Bot size={17} /> : <UserRound size={17} />}</div>
            <div className="chat-bubble">{formatMessage(message.text)}</div>
          </div>
        ))}
        {sending && <div className="chat-message assistant"><div className="chat-avatar"><Bot size={17} /></div><div className="chat-bubble chat-typing">Ассистент печатает<span>…</span></div></div>}
        <div ref={endRef} />
      </div>
      {error && <div className="chat-error" role="alert">{error}</div>}
      <form className="chat-composer" onSubmit={submit}>
        <input aria-label="Ваше сообщение" placeholder="Напишите сообщение…" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={sending} />
        <button className="btn btn-primary" type="submit" disabled={sending || !draft.trim()}><Send size={16} /> Отправить</button>
      </form>
      <p className="chat-note">Ассистент не заменяет консультацию врача. При экстренных симптомах обратитесь за медицинской помощью.</p>
    </section>
  );
}
