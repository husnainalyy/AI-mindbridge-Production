"use client";

import { ChatInterface } from "@/components/chat/ChatInterface";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { useState } from "react";

export default function ChatPage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  return (
    <div className="relative flex h-[100dvh] overflow-hidden bg-white selection:bg-[#FBC2D1] selection:text-stone-900">
      {/* ambient blobs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-40 top-16 size-[28rem] rounded-full bg-[#FBC2D1]/20 blur-3xl" />
        <div className="absolute -left-32 bottom-24 size-80 rounded-full bg-[#dcafb7]/15 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#fafaf9_0%,#ffffff_45%,#fffafb_100%)]" />
      </div>

      {/* Sidebar */}
      <div className="relative z-10 hidden md:flex">
        <ChatSidebar
          activeSessionId={activeSessionId}
          onSelectSession={(id) => setActiveSessionId(id)}
        />
      </div>

      {/* Main chat */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <ChatInterface
          initialSessionId={activeSessionId}
          onSessionCreated={(id) => setActiveSessionId(id)}
        />
      </div>
    </div>
  );
}
