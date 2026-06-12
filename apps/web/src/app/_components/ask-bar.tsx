"use client";

import { type FC, useState } from "react";

const suggestions = [
  "Why did Argentina win the xG battle?",
  "What led to Mbappe's 2nd goal",
  "Pressing triggers",
];

const AskBar: FC = () => {
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(event) => {
        // AI is mocked in this MVP — the composer is intentionally inert.
        event.preventDefault();
      }}
      className="absolute inset-x-5.5 bottom-5 flex flex-col gap-2.5 rounded-[18px] bg-white px-3.5 pb-3 pt-3.5 shadow-[0_1px_3px_rgba(24,24,27,0.05),0_16px_40px_rgba(24,24,27,0.12)]"
    >
      <div className="flex items-center gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => setValue(suggestion)}
            className="rounded-lg bg-zinc-100 px-2.5 py-1.5 text-[12px] font-medium text-zinc-700 hover:bg-zinc-200"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 px-1.5 pb-0.5 pt-1">
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden
          className="shrink-0"
        >
          <path
            d="M10 3.5c.6 2.4 1.6 3.4 4 4-2.4.6-3.4 1.6-4 4-.6-2.4-1.6-3.4-4-4 2.4-.6 3.4-1.6 4-4Z"
            fill="#18181b"
          />
          <circle cx="15.5" cy="13.5" r="1.3" fill="#18181b" />
        </svg>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Ask about this match — tactics, players, key moments…"
          className="flex-1 bg-transparent text-[14.5px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <span className="hidden shrink-0 items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-1.5 text-[11px] text-zinc-400 sm:flex">
          <span className="font-medium">@</span> tag a player
        </span>
        <button
          type="submit"
          aria-label="Send"
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-zinc-900 transition hover:bg-zinc-800"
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
