"use client";

import { useChat } from "@ai-sdk/react";
import type { AskWorkflowStep } from "@football-assistant/schemas";
import { cn } from "@football-assistant/utilities/cn";
import { DefaultChatTransport } from "ai";
import { AnimatePresence, motion } from "motion/react";
import {
  type FC,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AskChatMessage } from "@/types/ask";
import BuildupPitch from "./buildup-pitch";
import WorkflowStepRow from "./workflow-step-row";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const BUILDUP_PITCH_HEIGHT = 258;

const transport = new DefaultChatTransport<AskChatMessage>({ api: `${API_URL}/v1/ask` });

interface MeasuredHeightProps {
  children: ReactNode;
  className?: string;
}

const MeasuredHeight: FC<MeasuredHeightProps> = ({ children, className }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    const updateHeight = () => setHeight(element.offsetHeight);
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
      className={cn("overflow-hidden", className)}
    >
      <div ref={contentRef}>{children}</div>
    </motion.div>
  );
};

const SparkleIcon: FC = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
    <path
      d="M10 3.5c.6 2.4 1.6 3.4 4 4-2.4.6-3.4 1.6-4 4-.6-2.4-1.6-3.4-4-4 2.4-.6 3.4-1.6 4-4Z"
      fill="#18181b"
    />
    <circle cx="15.5" cy="13.5" r="1.3" fill="#18181b" />
  </svg>
);

interface AssistantTurnProps {
  message: AskChatMessage;
}

const AssistantTurn: FC<AssistantTurnProps> = ({ message }) => {
  // Render parts in stream order, grouping consecutive workflow steps into one
  // tight cluster. This keeps the second "Thinking" (emitted after the buildup)
  // visually below the visualization rather than in the top steps group.
  const blocks: ReactNode[] = [];
  let stepGroup: { key: string; step: AskWorkflowStep }[] = [];

  const flushSteps = () => {
    if (stepGroup.length === 0) return;
    const group = stepGroup;
    stepGroup = [];
    blocks.push(
      <div key={`steps-${group[0]?.key}`} className="flex flex-col gap-1.5">
        {group.map((item) => (
          <WorkflowStepRow key={item.key} step={item.step} />
        ))}
      </div>,
    );
  };

  message.parts.forEach((part, index) => {
    if (part.type === "data-workflow-step") {
      stepGroup.push({ key: part.id ?? part.data.id, step: part.data });
      return;
    }

    flushSteps();

    if (part.type === "data-buildup") {
      blocks.push(
        <motion.div
          key={`buildup-${index}`}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: BUILDUP_PITCH_HEIGHT }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-44 shrink-0 overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="absolute left-0 top-0 h-[258px] w-44"
          >
            <BuildupPitch buildup={part.data} />
          </motion.div>
        </motion.div>,
      );
    } else if (part.type === "text" && part.text) {
      blocks.push(
        <p key={`text-${index}`} className="text-[13px] leading-relaxed text-pretty text-zinc-700">
          {part.text}
        </p>,
      );
    }
  });

  flushSteps();

  return <div className="flex flex-col items-start gap-3">{blocks}</div>;
};

const AskBar: FC = () => {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat<AskChatMessage>({ transport });

  // Keep the transcript pinned to the latest content as it streams in.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const isBusy = status === "submitted" || status === "streaming";
  const hasConversation = messages.length > 0;
  const canSend = Boolean(input.trim()) && !isBusy;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) return;

    sendMessage({ text: input.trim() });
    setInput("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="absolute inset-x-5.5 bottom-5 flex flex-col gap-2.5 rounded-[18px] bg-white px-3.5 pb-3 pt-3.5 shadow-[0_1px_3px_rgba(24,24,27,0.05),0_16px_40px_rgba(24,24,27,0.12)]"
    >
      {/* @todo add a collapse/dismiss control + reset between questions; for the
          preview the transcript stays expanded once a question is asked. */}
      <AnimatePresence initial={false}>
        {hasConversation && (
          <MeasuredHeight className="rounded-xl bg-zinc-100">
            <motion.div
              ref={scrollRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex max-h-[58vh] flex-col gap-4 overflow-y-auto p-4"
            >
              {messages.map((message) =>
                message.role === "user" ? (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="self-end text-right text-xs font-medium text-zinc-700"
                  >
                    {message.parts
                      .filter((part) => part.type === "text")
                      .map((part) => part.text)
                      .join("")}
                  </motion.div>
                ) : (
                  <AssistantTurn key={message.id} message={message} />
                ),
              )}
            </motion.div>
          </MeasuredHeight>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-3 px-1.5 pb-0.5 pt-1">
        <SparkleIcon />
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about this match — tactics, players, key moments…"
          className="flex-1 bg-transparent text-[14.5px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <span className="hidden shrink-0 items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-1.5 text-[11px] text-zinc-400 sm:flex">
          <span className="font-medium">@</span> tag a player
        </span>
        <button
          type="submit"
          aria-label="Send"
          disabled={!canSend}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-zinc-900 transition-[transform,opacity] duration-150 ease-out active:scale-[0.96]",
            !canSend && "opacity-40",
          )}
        >
          <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path
              d="M9 14.5V4M4.5 8 9 3.5 13.5 8"
              stroke="#fff"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default AskBar;
