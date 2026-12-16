
import { useEffect, useRef, useState } from "react";
import {
  Send,
  LoaderCircle,
  Reply,
  X,
} from "lucide-react";

const MAX_MESSAGE_LENGTH = 1000;
const MIN_INPUT_HEIGHT = 44;
const MAX_INPUT_HEIGHT = 120;

export default function ChatComposer({
  onSend,
  disabled = false,
  deleting = false,
  replyTo = null,
  onCancelReply,
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef(null);
  const sendingRef = useRef(false);

  const canSend =
    !disabled &&
    !sending &&
    !deleting &&
    typeof onSend === "function" &&
    text.trim().length > 0 &&
    text.trim().length <= MAX_MESSAGE_LENGTH;

  const resizeTextarea = (element) => {
    if (!element) return;

    element.style.height = `${MIN_INPUT_HEIGHT}px`;

    const nextHeight = Math.min(
      Math.max(element.scrollHeight, MIN_INPUT_HEIGHT),
      MAX_INPUT_HEIGHT
    );

    element.style.height = `${nextHeight}px`;
    element.style.overflowY =
      element.scrollHeight > MAX_INPUT_HEIGHT
        ? "auto"
        : "hidden";
  };

  useEffect(() => {
    if (replyTo && !disabled) {
      textareaRef.current?.focus();
    }
  }, [replyTo, disabled]);

  const handleChange = (event) => {
    setText(event.target.value);
    resizeTextarea(event.target);
  };

  const handleSend = async () => {
    if (!canSend || sendingRef.current) return;

    const message = text.trim();

    sendingRef.current = true;
    setSending(true);

    try {
      const success = await onSend(message);

      if (success !== false) {
        setText((previous) =>
          previous.trim() === message ? "" : previous
        );

        requestAnimationFrame(() => {
          resizeTextarea(textareaRef.current);
        });
      }
    } catch (error) {
      console.error("Помилка надсилання:", error);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="shrink-0 border-t border-border bg-surface px-3 py-3 sm:px-5 sm:py-4">
      <div className="mx-auto max-w-4xl">
        {replyTo && (
          <div className="mb-3 flex min-w-0 items-center gap-3 rounded-xl border border-accent-border bg-accent-soft px-3 py-2.5">
            <Reply
              size={20}
              className="shrink-0 text-accent"
            />

            <div className="min-w-0 flex-1 border-l-2 border-accent pl-3">
              <p className="text-xs font-bold text-accent">
                У відповідь на повідомлення
              </p>

              <p className="mt-1 truncate text-xs text-secondary">
                {replyTo.text}
              </p>
            </div>

            <button
              type="button"
              onClick={onCancelReply}
              disabled={sending || deleting}
              aria-label="Скасувати відповідь"
              title="Скасувати відповідь"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-accent/20 hover:text-accent disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <div className="flex min-w-0 flex-1 items-center rounded-xl border border-border bg-input transition focus-within:border-accent focus-within:bg-input focus-within:ring-2 focus-within:ring-accent/20">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={disabled || sending || deleting}
              rows={1}
              placeholder={
                disabled || deleting
                  ? "Листування поки недоступне"
                  : replyTo
                    ? "Напишіть відповідь..."
                    : "Напишіть повідомлення..."
              }
              aria-label="Текст повідомлення"
              style={{
                height: MIN_INPUT_HEIGHT,
                minHeight: MIN_INPUT_HEIGHT,
                maxHeight: MAX_INPUT_HEIGHT,
              }}
              className="block w-full min-w-0 resize-none overflow-y-hidden break-words rounded-xl bg-transparent px-3.5 py-[12px] text-sm leading-5 text-primary outline-none placeholder:text-placeholder disabled:cursor-not-allowed"
            />
          </div>

          <button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            title="Надіслати повідомлення"
            aria-label="Надіслати повідомлення"
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-3 text-sm font-semibold text-on-brand shadow-card transition hover:bg-brand-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-muted disabled:text-tertiary sm:px-4"
          >
            {sending ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <Send size={17} strokeWidth={2} />
            )}

            <span>Надіслати</span>
          </button>
        </div>
      </div>
    </div>
  );
}
