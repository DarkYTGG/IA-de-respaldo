"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('chatHistory');
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      // Initial greeting
      const initialMessage: Message = {
        role: 'assistant',
        content: 'Saludos. Soy "El Respaldo", tu asistente experto en mantenimiento, protección eléctrica y sistemas de subestaciones (125 VDC, puesta a tierra, etc.). ¿En qué puedo ayudarte hoy?'
      };
      setMessages([initialMessage]);
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chatHistory', JSON.stringify(messages));
    }
  }, [messages]);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      });

      if (!res.ok) {
        throw new Error('Error al contactar al servidor');
      }

      const data = await res.json();
      setMessages((prev) => [...prev, data]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Lo siento, ha ocurrido un error de conexión.' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    if (confirm('¿Estás seguro de que deseas borrar el historial?')) {
      localStorage.removeItem('chatHistory');
      setMessages([
        {
          role: 'assistant',
          content: 'Historial borrado. Soy "El Respaldo", tu asistente experto en sistemas eléctricos. ¿Qué consulta tienes?'
        }
      ]);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[var(--background)] text-[var(--foreground)] p-4 sm:p-6 md:max-w-4xl md:mx-auto">
      
      {/* Header */}
      <header className="flex justify-between items-center py-4 px-6 mb-4 rounded-xl border border-[var(--border)] bg-[var(--secondary)] bg-opacity-70 backdrop-blur-md shadow-lg shadow-[var(--primary)]/10">
        <div className="flex items-center gap-3">
          <div className="bg-[var(--primary)] text-black p-2 rounded-full">
            <Bot size={24} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-wide text-[var(--primary)]">El Respaldo</h1>
        </div>
        <button 
          onClick={clearHistory}
          className="text-gray-400 hover:text-red-400 transition-colors p-2 rounded-full hover:bg-[var(--background)]"
          title="Borrar historial"
        >
          <Trash2 size={20} />
        </button>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto rounded-xl border border-[var(--border)] bg-[#111827] bg-opacity-50 p-4 mb-4 flex flex-col gap-6 shadow-inner">
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              <div className={`shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-[var(--border)]' : 'bg-[var(--primary)] text-black'}`}>
                {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
              </div>

              <div className={`p-4 rounded-2xl shadow-md ${
                msg.role === 'user' 
                  ? 'bg-[var(--border)] text-[var(--foreground)] rounded-tr-none border border-gray-700' 
                  : 'bg-[var(--secondary)] text-[var(--foreground)] rounded-tl-none border border-[var(--primary)]/30'
              }`}>
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-black prose-pre:border prose-pre:border-gray-800 prose-img:rounded-lg prose-img:border prose-img:border-[var(--primary)]/50 prose-a:text-[var(--primary)] hover:prose-a:text-[var(--primary-dark)]">
                    <ReactMarkdown 
                      components={{
                        a: ({node, href, children, ...props}) => {
                          // Función simple para extraer el ID de YouTube
                          const getYouTubeId = (url: string) => {
                            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                            const match = url.match(regExp);
                            return (match && match[2].length === 11) ? match[2] : null;
                          };

                          if (href) {
                            const ytId = getYouTubeId(href);
                            if (ytId) {
                              return (
                                <div className="my-4 w-full aspect-video">
                                  <iframe
                                    className="w-full h-full rounded-lg border border-[var(--primary)]/50 shadow-lg shadow-[var(--primary)]/20"
                                    src={`https://www.youtube.com/embed/${ytId}`}
                                    title="YouTube video player"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  ></iframe>
                                </div>
                              );
                            }
                          }
                          return <a href={href} {...props} target="_blank" rel="noopener noreferrer" className="underline font-semibold">{children}</a>;
                        }
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3 flex-row max-w-[85%]">
              <div className="shrink-0 h-10 w-10 rounded-full bg-[var(--primary)] text-black flex items-center justify-center">
                <Bot size={20} />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-none bg-[var(--secondary)] border border-[var(--primary)]/30 flex items-center gap-2">
                <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-[var(--primary)] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="shrink-0">
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu consulta sobre subestaciones aquí..."
            className="flex-1 bg-[var(--secondary)] border border-[var(--border)] rounded-xl px-4 py-3 text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] transition-all"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={isLoading || !input.trim()}
            className="bg-[var(--primary)] text-black font-semibold rounded-xl px-6 py-3 hover:bg-[var(--primary-dark)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <Send size={20} />
          </button>
        </form>
      </footer>
    </div>
  );
}
