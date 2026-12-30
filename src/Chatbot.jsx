import React, { useEffect, useCallback, useRef, useState } from 'react';
import { marked } from 'marked';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Paperclip, Send, X } from 'lucide-react';
import { buildInitialTutorMessage } from './lib/prompts/chat';

const katexDisplayOptions = { throwOnError: false, displayMode: true };
const katexInlineOptions = { throwOnError: false, displayMode: false };

function renderKatexInHtml(htmlString) {
  if (!htmlString) return htmlString;
  try {
    const withDisplay = htmlString.replace(/\$\$(.+?)\$\$/gs, (match, mathContent) => {
      try {
        return katex.renderToString(mathContent.trim(), katexDisplayOptions);
      } catch {
        return match;
      }
    });
    return withDisplay.replace(/\$(.+?)\$/g, (match, mathContent) => {
      const trimmed = mathContent.trim();
      if (!trimmed || /^\d+(\.\d+)?$/.test(trimmed)) return match;
      try {
        return katex.renderToString(trimmed, katexInlineOptions);
      } catch {
        return match;
      }
    });
  } catch {
    return htmlString;
  }
}

function renderMarkdown(text) {
  try {
    return renderKatexInHtml(marked.parse(text));
  } catch {
    return `<p>${text}</p>`;
  }
}

export default function Chatbot({ isChatActive, topic, level, isPlayful, displayTopic, isDisabled, seedContext }) {
  const [messages, setMessages] = useState([]);
  const [apiMessages, setApiMessages] = useState([]); // role/content pairs sent to /api/tutor
  const [inputText, setInputText] = useState('');
  const [uploadedImageBase64, setUploadedImageBase64] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [activeContext, setActiveContext] = useState(null);
  const chatAreaRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isChatActive && !isDisabled) {
      const initialText = buildInitialTutorMessage({ topic: displayTopic });
      setMessages([{ id: Date.now(), sender: 'bot', text: initialText, htmlContent: renderMarkdown(initialText) }]);
      setApiMessages([]);
      setInputText('');
      setUploadedImageBase64(null);
      setImagePreview(null);
      setIsBotTyping(false);
      setActiveContext(null);
    } else {
      setMessages([]);
      setApiMessages([]);
    }
  }, [isChatActive, isDisabled, displayTopic]);

  useEffect(() => {
    if (!seedContext) return;
    setActiveContext(seedContext);
    setInputText(`Can you help me understand "${seedContext.title}"?`);
    inputRef.current?.focus();
  }, [seedContext]);

  useEffect(() => {
    if (chatAreaRef.current) chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight;
  }, [messages]);

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImageBase64(reader.result);
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
    if (event.target) event.target.value = null;
  };
  const removeImage = () => {
    setUploadedImageBase64(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = null;
  };

  const streamBotResponse = useCallback(
    async (nextApiMessages) => {
      setIsBotTyping(true);
      const botMessageId = Date.now() + Math.random();
      setMessages((prev) => [...prev, { id: botMessageId, sender: 'bot', text: '', htmlContent: null, isStreaming: true }]);

      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, level, isPlayful, messages: nextApiMessages, context: activeContext }),
        });

        if (!res.ok || !res.body) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error?.message || 'Failed to reach the tutor.');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullText = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullText += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) => (m.id === botMessageId ? { ...m, text: fullText } : m)),
          );
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === botMessageId ? { ...m, text: fullText, htmlContent: renderMarkdown(fullText), isStreaming: false } : m)),
        );
        setApiMessages([...nextApiMessages, { role: 'assistant', content: fullText }]);
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMessageId
              ? { ...m, text: `Sorry, I hit an error: ${err.message}`, htmlContent: null, isStreaming: false, isError: true }
              : m,
          ),
        );
      } finally {
        setIsBotTyping(false);
      }
    },
    [topic, level, isPlayful, activeContext],
  );

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    const textToSend = inputText.trim();
    const imageToSend = uploadedImageBase64;
    if (!isChatActive || isDisabled || isBotTyping || (!textToSend && !imageToSend)) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), sender: 'user', text: textToSend || '(Image uploaded)', htmlContent: null },
    ]);

    const contentParts = [];
    if (textToSend) contentParts.push({ type: 'text', text: textToSend });
    if (imageToSend) contentParts.push({ type: 'image_url', image_url: { url: imageToSend } });
    const content = contentParts.length === 1 && contentParts[0].type === 'text' ? contentParts[0].text : contentParts;

    const nextApiMessages = [...apiMessages, { role: 'user', content }];
    setApiMessages(nextApiMessages);
    setInputText('');
    removeImage();
    streamBotResponse(nextApiMessages);
  };

  const disableInput = isDisabled || !isChatActive || isBotTyping;
  const placeholderText = isDisabled
    ? 'Chat unavailable'
    : !isChatActive
      ? 'Generate a map to activate chat…'
      : isBotTyping
        ? 'Tanya is thinking…'
        : 'Ask Tanya anything…';

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg bg-surface">
      <div ref={chatAreaRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${
              message.sender === 'bot'
                ? `self-start rounded-bl-sm ${message.isError ? 'bg-rose-50 text-rose-700' : 'bg-ink-50 text-ink-800'}`
                : 'self-end rounded-br-sm bg-[var(--accent)] text-accent-fg'
            }`}
          >
            {message.htmlContent ? (
              <div className="prose-chat" dangerouslySetInnerHTML={{ __html: message.htmlContent }} />
            ) : (
              <div className="whitespace-pre-wrap">{message.text}</div>
            )}
          </div>
        ))}
        {isBotTyping && messages.every((m) => !m.isStreaming) && (
          <div className="self-start rounded-2xl rounded-bl-sm bg-ink-50 px-3.5 py-2.5 text-sm text-ink-400">Tanya is thinking…</div>
        )}
        {!isChatActive && !isDisabled && (
          <div className="mt-8 text-center text-sm text-ink-400">Enter a topic and generate a map to start chatting with Tanya.</div>
        )}
      </div>

      {isChatActive && !isDisabled && (
        <form onSubmit={handleSendMessage} className="flex items-end gap-2 border-t border-ink-100 bg-ink-50 p-3">
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} disabled={disableInput} />
          {imagePreview && (
            <div className="relative mr-1">
              <img src={imagePreview} alt="Upload preview" className="h-11 w-11 rounded-md border border-ink-200 object-cover" />
              <button
                type="button"
                onClick={removeImage}
                className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-accent-fg"
              >
                <X size={10} />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disableInput}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-200 text-ink-600 hover:bg-ink-300 disabled:opacity-50"
            aria-label="Upload image"
          >
            <Paperclip size={17} />
          </button>
          <textarea
            ref={inputRef}
            placeholder={placeholderText}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
            rows={1}
            disabled={disableInput}
            className="max-h-24 flex-1 resize-none rounded-2xl border border-ink-200 bg-surface px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none disabled:bg-ink-100"
          />
          <button
            type="submit"
            disabled={disableInput || (!inputText.trim() && !uploadedImageBase64)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-accent-fg hover:opacity-90 disabled:opacity-50"
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        </form>
      )}
    </div>
  );
}
