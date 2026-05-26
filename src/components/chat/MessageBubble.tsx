"use client";

import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { cn } from "@/lib/utils";

type Role = "user" | "assistant";

type Props = {
  role: Role;
  children: string;
};

export function MessageBubble({ role, children }: Props) {
  const isUser = role === "user";
  return (
    <Message
      from={role}
      aria-label={isUser ? "Your message" : "MindBridge reply"}
      className={cn(
        "max-w-[min(92%,34rem)] scroll-mt-4",
        isUser && "ml-auto"
      )}
    >
      <MessageContent
        className={cn(
          isUser &&
            "!rounded-[1.35rem] !border-0 !bg-[#ffd9cc] !px-[1.125rem] !py-3.5 !text-stone-900 shadow-[0_10px_36px_-14px_rgba(232,91,58,0.45)]",
          !isUser &&
            "!rounded-[1.35rem] !border !border-stone-100 !bg-white/95 !px-[1.125rem] !py-3.5 !text-stone-700 shadow-sm backdrop-blur-sm"
        )}
      >
        {role === "assistant" ? (
          <MessageResponse
            className={cn(
              "text-[15px] leading-[1.65] text-stone-700",
              "[&_a]:font-medium [&_a]:text-[#e85b3a] [&_a]:underline-offset-2 [&_a]:hover:text-[#cc4f32]",
              "[&_code]:rounded-md [&_code]:bg-stone-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.8125rem]",
              "[&_li]:marker:text-stone-300 [&_ol]:my-2 [&_ul]:my-2",
              "[&_p]:mb-3 [&_p:last-child]:mb-0 [&_*:first-child]:mt-0",
              "[&_blockquote]:border-l-2 [&_blockquote]:border-[#ffd9cc]/90 [&_blockquote]:pl-3 [&_blockquote]:text-stone-600 [&_blockquote]:italic",
              "[&_strong]:font-semibold [&_strong]:text-stone-900"
            )}
          >
            {children}
          </MessageResponse>
        ) : (
          <p className="text-[15px] leading-[1.65] whitespace-pre-wrap">
            {children}
          </p>
        )}
      </MessageContent>
    </Message>
  );
}
