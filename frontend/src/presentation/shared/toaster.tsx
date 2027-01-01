"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type Tone = "done" | "failed";

type Notify = (message: string, tone?: Tone) => void;

interface Message {
  id: number;
  text: string;
  tone: Tone;
}

const SHOWN_FOR_MS = 5000;

const ToastContext = createContext<Notify>(() => {});

/** Shows a short message confirming what just happened. */
export function useToast(): Notify {
  return useContext(ToastContext);
}

export function ToasterProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const nextId = useRef(0);

  const notify = useCallback<Notify>((text, tone = "done") => {
    const id = ++nextId.current;
    setMessages((current) => [...current, { id, text, tone }]);
    setTimeout(
      () => setMessages((current) => current.filter((message) => message.id !== id)),
      SHOWN_FOR_MS,
    );
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {messages.map((message) => (
          <p key={message.id} className={`toast ${message.tone}`}>
            {message.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
