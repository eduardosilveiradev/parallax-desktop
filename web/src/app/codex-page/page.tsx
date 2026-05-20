"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface Thread {
  name: string;
  time: string;
}

interface Folder {
  name: string;
  threads: Thread[];
}

export default function ParallaxBrandPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeThread, setActiveThread] = useState("Create Parallax app CTA");
  const [activeFolder, setActiveFolder] = useState("Parallax");
  
  const folders: Folder[] = [
    {
      name: "Parallax",
      threads: [
        { name: "Create Parallax app CTA", time: "4h" },
        { name: "Implement dark mode", time: "8h" }
      ]
    },
    {
      name: "ChatGPT",
      threads: [
        { name: "Voice mode shortcuts", time: "2h" }
      ]
    },
    {
      name: "Sora",
      threads: [
        { name: "Persist prompt presets", time: "5h" }
      ]
    },
    {
      name: "Atlas",
      threads: [
        { name: "Add Status filter facet", time: "3h" }
      ]
    }
  ];

  // Diffs State
  const [diffs, setDiffs] = useState([
    {
      name: "src/hero.tsx",
      additions: "+8",
      deletions: "-5",
      isOpen: true,
      lines: [
        { prefix: " ", content: "export const hero = {", style: "text-foreground/80" },
        { prefix: "-", content: '  eyebrow: "New",', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "-", content: '  title: "Codex",', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "-", content: '  subtitle: "AI for developers",', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "+", content: '  eyebrow: "Introducing",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  title: "Parallax app",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  subtitle: "Your AI pair programmer",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  primaryCta: "Get started",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  secondaryCta: "Download the CLI",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: " ", content: "};", style: "text-foreground/80" },
        { prefix: " ", content: "", style: "text-foreground/80" },
        { prefix: " ", content: "export const heroBullets = [", style: "text-foreground/80" },
        { prefix: "-", content: '  "Write code faster",', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "-", content: '  "Understand any repo",', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "+", content: '  "Understands your repo in seconds",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  "Executes commands safely in a sandbox",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: "+", content: '  "Turns issues into reviewed, production-ready PRs",', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: " ", content: "];", style: "text-foreground/80" }
      ]
    },
    {
      name: "tools/build.py",
      additions: "+1",
      deletions: "-1",
      isOpen: true,
      lines: [
        { prefix: " ", content: "def build():", style: "text-foreground/80" },
        { prefix: "-", content: '    print("building")', style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400" },
        { prefix: "+", content: '    print("building launch hero…")', style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400" },
        { prefix: " ", content: "", style: "text-foreground/80" },
        { prefix: " ", content: 'if __name__ == "__main__":', style: "text-foreground/80" },
        { prefix: " ", content: "    build()", style: "text-foreground/80" }
      ]
    }
  ]);

  // Messages state
  const [messages, setMessages] = useState([
    {
      id: "msg-1",
      isUser: true,
      content: "Create a compelling launch hero for the new Parallax app on parallax.dev"
    },
    {
      id: "msg-2",
      isUser: false,
      content: "I’ll update the hero copy to clearly communicate what Parallax app does, add outcome-focused bullets, and ensure the CTAs align with launch goals.",
      thoughtTime: "7s",
      exploredFilesCount: "2 files",
      steps: [
        { type: "edited", name: "hero.tsx" },
        { type: "read", name: "build.py" },
        { type: "edited", name: "build.py" }
      ],
      postContent: "Updated the launch hero to emphasize real developer outcomes (repo understanding, safe execution, PR delivery), and aligned the CTAs with launch intent."
    }
  ]);

  const [inputText, setInputText] = useState("");
  const [selectedModel, setSelectedModel] = useState("GPT-5.5");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      isUser: true,
      content: inputText
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");

    setTimeout(() => {
      const assistantMsg = {
        id: `assist-${Date.now()}`,
        isUser: false,
        content: "I've processed your prompt. Executing tool configurations.",
        thoughtTime: "4s",
        exploredFilesCount: "1 file",
        steps: [
          { type: "edited", name: "build.py" }
        ],
        postContent: "Completed execution configuration updates."
      };
      setMessages(prev => [...prev, assistantMsg]);
    }, 1000);
  };

  const toggleDiff = (idx: number) => {
    setDiffs(prev => prev.map((d, i) => i === idx ? { ...d, isOpen: !d.isOpen } : d));
  };

  return (
    <div data-codex-mini-mount="" style={{ width: "100%", height: "100vh" }}>
      {/* Styles to inject raw mockup colors and scroll hides */}
      <style dangerouslySetInnerHTML={{ __html: `
        .codex-mini {
          --sidebar: #131116;
          --sidebar-border: #1d1b22;
          --border: #211f26;
          --background: #09090b;
          --muted: #1e1e24;
          --foreground: #eaeaea;
          --muted-foreground: #a1a1aa;
          --codex-mini-file-pill-bg: #1c1921;
          --primary: #ffffff;
          --primary-foreground: #000000;
        }
        .codex-mini .bg-mac-dot-red { background-color: #ff5f56; }
        .codex-mini .bg-mac-dot-yellow { background-color: #ffbd2e; }
        .codex-mini .bg-mac-dot-green { background-color: #27c93f; }
        
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />

      <div className="codex-mini h-full w-full dark">
        <div className="flex h-full w-full">
          
          {/* SIDEBAR */}
          <aside 
            data-state={sidebarOpen ? "open" : "closed"} 
            className={cn(
              "shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar backdrop-blur-xl transition-[width,opacity,transform,padding] duration-200 ease-out flex flex-col h-full py-1.5 opacity-100 translate-x-0",
              sidebarOpen ? "w-64 px-2" : "w-0 px-0 opacity-0 -translate-x-2 pointer-events-none"
            )}
          >
            {/* Sidebar Controls Header */}
            <div className="mb-2 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 pl-1">
                <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-red"></div>
                <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-yellow"></div>
                <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-green"></div>
              </div>
              <button 
                onClick={() => setSidebarOpen(false)}
                data-slot="button" data-variant="ghost" data-kind="icon" 
                className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-7 px-0 text-foreground/80 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground/80" 
                type="button" aria-label="Toggle sidebar"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M5.46777 3.19993C5.10663 3.20327 4.81117 3.20975 4.5584 3.2304C4.24966 3.25562 4.03104 3.29812 3.85762 3.36008L3.69746 3.42883C3.34592 3.60795 3.05179 3.88027 2.84668 4.21477L2.76465 4.36165C2.66391 4.55936 2.59985 4.81082 2.56621 5.22258C2.53207 5.64051 2.53184 6.17507 2.53184 6.9304V9.06165C2.53184 9.81698 2.53207 10.3515 2.56621 10.7695C2.59985 11.1812 2.66391 11.4327 2.76465 11.6304L2.84668 11.7773C3.05179 12.1118 3.34593 12.3841 3.69746 12.5632L3.85762 12.632C4.03103 12.6939 4.24967 12.7364 4.5584 12.7616C4.81099 12.7823 5.10621 12.7888 5.46699 12.7921L5.46777 3.19993ZM14.5318 9.06165C14.5318 9.79945 14.5321 10.3849 14.4936 10.8562C14.4594 11.2739 14.3931 11.6378 14.2498 11.9718L14.1834 12.1132C13.915 12.64 13.5065 13.0809 13.0053 13.3882L12.785 13.5116C12.4124 13.7014 12.0053 13.7828 11.5279 13.8218C11.0566 13.8603 10.4712 13.8601 9.7334 13.8601H6.26621C5.52838 13.8601 4.94299 13.8603 4.47168 13.8218C4.05386 13.7877 3.69015 13.7206 3.35605 13.5773L3.21465 13.5116C2.68792 13.2433 2.24699 12.8347 2.60664 12.339L2.4832 12.1187C2.29338 11.7461 2.21207 11.3391 2.17305 10.8617C2.13454 10.3903 2.13477 9.80433 2.13477 9.06637ZM10.7715 2.49059C11.5359 1.86716 12.6629 1.91171 13.3754 2.62418L13.509 2.77184C14.0911 3.48544 14.0913 4.51535 13.509 5.22887L13.3754 5.37653L9.33789 9.41481C8.90963 9.84304 8.36969 10.1396 7.78242 10.2726L7.52852 10.3195L6.07461 10.5265C5.9089 10.5501 5.74141 10.4949 5.62305 10.3765C5.5047 10.2581 5.44939 10.0907 5.47305 9.92496L5.68086 8.47184L5.72773 8.21715C5.86076 7.62995 6.15734 7.08989 6.58555 6.66168L10.623 2.62418L10.7715 2.49059ZM12.623 3.37653C12.3 3.05358 11.7891 3.03295 11.4426 3.31559L11.3754 3.37653L7.33789 7.41481C7.05213 7.70059 6.85399 8.06043 6.76523 8.45231L6.73398 8.62184L6.62617 9.37262L7.37773 9.26559L7.54727 9.23434C7.93921 9.14558 8.29973 8.9475 8.58555 8.66168L12.623 4.62418L12.684 4.557C12.9478 4.23351 12.9479 3.76636 12.684 3.44293L12.623 3.37653Z" fill="currentColor"></path></svg>
              </button>
            </div>

            {/* Nav Toolbar */}
            <div className="shrink-0 flex flex-col gap-0.5 mb-2">
              <button data-slot="button" data-variant="ghost" data-kind="sidebar" className="inline-flex h-7 items-center whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-black/5 dark:hover:bg-white/10" type="button">
                <span className="text-foreground/55">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M2.13477 9.06637V6.93356C2.13477 6.1956 2.13454 5.60961 2.17305 5.13825C2.21207 4.66086 2.2934 4.25381 2.4832 3.88121L2.60664 3.6609C2.91398 3.15976 3.35494 2.75192 3.88164 2.48356L4.02305 2.41715C4.35714 2.27383 4.72087 2.20676 5.13867 2.17262C5.60998 2.13411 6.19537 2.13434 6.9332 2.13434H7.3332C7.62695 2.13434 7.86512 2.37265 7.86523 2.66637C7.86523 2.96019 7.62702 3.1984 7.3332 3.1984H6.9332C6.17788 3.1984 5.64331 3.19864 5.22539 3.23278C4.91669 3.258 4.69802 3.30051 4.52461 3.36246L4.36445 3.43121C4.01296 3.61031 3.71878 3.88272 3.51367 4.21715L3.43164 4.36403C3.33091 4.56173 3.26685 4.81327 3.2332 5.22496C3.19905 5.64295 3.19883 6.17804 3.19883 6.93356V9.06637C3.19883 9.82189 3.19905 10.357 3.2332 10.775C3.26685 11.1866 3.33092 11.4382 3.43164 11.6359L3.51367 11.7828C3.71877 12.1172 4.01299 12.3896 4.36445 12.5687L4.52461 12.6375C4.69801 12.6994 4.91671 12.7412 5.22539 12.7664C5.64332 12.8005 6.17785 12.8015 6.9332 12.8015H9.0668C9.82213 12.8015 10.3567 12.8005 10.7746 12.7664C11.1861 12.7327 11.4379 12.6694 11.6355 12.5687L11.7832 12.4859C12.1174 12.2808 12.3901 11.9872 12.5691 11.6359L12.6379 11.4757C12.6999 11.3024 12.7416 11.0836 12.7668 10.775C12.8009 10.357 12.8012 9.82189 12.8012 9.06637V8.66637C12.8013 8.37274 13.0396 8.13448 13.3332 8.13434C13.6269 8.13434 13.8651 8.37265 13.8652 8.66637V9.06637C13.8652 9.80433 13.8662 10.3903 13.8277 10.8617C13.7936 11.2794 13.7265 11.6433 13.5832 11.9773L13.5168 12.1187C13.2485 12.6453 12.8404 13.0856 12.3395 13.3929L12.1191 13.5164C11.7464 13.7063 11.3389 13.7883 10.8613 13.8273C10.39 13.8658 9.80462 13.8656 9.0668 13.8656H6.9332C6.19537 13.8656 5.60998 13.8658 5.13867 13.8273C4.72089 13.7932 4.35713 13.7261 4.02305 13.5828L3.88164 13.5164C3.35497 13.248 2.91398 12.8401 2.60664 12.339L2.4832 12.1187C2.29338 11.7461 2.21207 11.3391 2.17305 10.8617C2.13454 10.3903 2.13477 9.80433 2.13477 9.06637ZM10.7715 2.49059C11.5359 1.86716 12.6629 1.91171 13.3754 2.62418L13.509 2.77184C14.0911 3.48544 14.0913 4.51535 13.509 5.22887L13.3754 5.37653L9.33789 9.41481C8.90963 9.84304 8.36969 10.1396 7.78242 10.2726L7.52852 10.3195L6.07461 10.5265C5.9089 10.5501 5.74141 10.4949 5.62305 10.3765C5.5047 10.2581 5.44939 10.0907 5.47305 9.92496L5.68086 8.47184L5.72773 8.21715C5.86076 7.62995 6.15734 7.08989 6.58555 6.66168L10.623 2.62418L10.7715 2.49059ZM12.623 3.37653C12.3 3.05358 11.7891 3.03295 11.4426 3.31559L11.3754 3.37653L7.33789 7.41481C7.05213 7.70059 6.85399 8.06043 6.76523 8.45231L6.73398 8.62184L6.62617 9.37262L7.37773 9.26559L7.54727 9.23434C7.93921 9.14558 8.29973 8.9475 8.58555 8.66168L12.623 4.62418L12.684 4.557C12.9478 4.23351 12.9479 3.76636 12.684 3.44293L12.623 3.37653Z" fill="currentColor"></path></svg>
                </span>
                <span>New thread</span>
              </button>
              <button data-slot="button" data-variant="ghost" data-kind="sidebar" className="inline-flex h-7 items-center whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-black/5 dark:hover:bg-white/10" type="button">
                <span className="text-foreground/55">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M13.268 8C13.268 5.09056 10.9094 2.73203 8 2.73203C5.09056 2.73203 2.73203 5.09056 2.73203 8C2.73203 10.9094 5.09056 13.268 8 13.268C10.9094 13.268 13.268 10.9094 13.268 8ZM7.46797 4.8C7.46797 4.50619 7.70619 4.26797 8 4.26797C8.29381 4.26797 8.53203 4.50619 8.53203 4.8V8C8.53203 8.1058 8.5008 8.20856 8.44297 8.29531L8.37656 8.37656L6.77656 9.97656C6.5688 10.1843 6.2312 10.1843 6.02344 9.97656C5.81568 9.7688 5.81568 9.4312 6.02344 9.22344L7.46797 7.77891V4.8ZM14.332 8C14.332 11.4971 11.4971 14.332 8 14.332C4.50293 14.332 1.66797 11.4971 1.66797 8C1.66797 4.50293 4.50293 1.66797 8 1.66797C11.4971 1.66797 14.332 4.50293 14.332 8Z" fill="currentColor"></path></svg>
                </span>
                <span>Automations</span>
              </button>
              <button data-slot="button" data-variant="ghost" data-kind="sidebar" className="inline-flex h-7 items-center whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-black/5 dark:hover:bg-white/10" type="button">
                <span className="text-foreground/55">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M9.79 18.5102C9.48333 18.6969 9.15333 18.7869 8.8 18.7802C8.45333 18.7736 8.13 18.6669 7.83 18.4602L4.35 16.0802C4.07666 15.8936 3.86333 15.6569 3.71 15.3702C3.55666 15.0836 3.48 14.7802 3.48 14.4602V6.53024C3.48 6.20358 3.55333 5.90691 3.7 5.64024C3.85333 5.37358 4.07333 5.15358 4.36 4.98024L10.08 1.46024C10.4067 1.26024 10.76 1.16358 11.14 1.17024C11.52 1.17024 11.87 1.27691 12.19 1.49024L15.71 3.89024C15.97 4.07691 16.17 4.30024 16.31 4.56024C16.45 4.81358 16.52 5.09358 16.52 5.40024V13.2902C16.52 13.6236 16.4367 13.9402 16.27 14.2402C16.1033 14.5402 15.8733 14.7769 15.58 14.9502L9.79 18.5102ZM14.38 4.66024L11.42 2.64024C11.3267 2.57358 11.2233 2.54024 11.11 2.54024C11.0033 2.53358 10.9033 2.56024 10.81 2.62024L5.5 5.89024L8.77 8.11024L14.38 4.66024ZM8.14 9.33025L4.86 7.11024V10.2102L8.14 12.4502V9.33025ZM8.14 14.0402L4.86 11.8002V14.4602C4.86 14.5602 4.88 14.6536 4.92 14.7402C4.96 14.8202 5.02333 14.8902 5.11 14.9502L8.14 17.0202V14.0402ZM15.14 8.89024V5.81024L9.52 9.26025V12.3502L15.14 8.89024ZM14.86 13.7902C14.9533 13.7302 15.0233 13.6602 15.07 13.5802C15.1167 13.4936 15.14 13.3969 15.14 13.2902V10.4802L9.52 13.9402V17.0702L14.86 13.7902Z" fill="currentColor"></path></svg>
                </span>
                <span>Skills</span>
              </button>
            </div>

            {/* Separator Section Title */}
            <div className="px-2 pt-4 pb-2 text-xs font-medium text-muted-foreground shrink-0">Threads</div>

            {/* List of folders and active threads */}
            <div className="flex-1 overflow-y-auto space-y-0.5 no-scrollbar pb-6">
              {folders.map((folder) => {
                return (
                  <div key={folder.name}>
                    {/* Folder Header Button */}
                    <button 
                      onClick={() => {
                        if (activeFolder === folder.name) {
                          setActiveFolder("");
                        } else {
                          setActiveFolder(folder.name);
                        }
                      }}
                      data-slot="button" data-variant="ghost" data-kind="sidebar" 
                      className="inline-flex h-7 items-center whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-black/5 dark:hover:bg-white/10" 
                      type="button"
                    >
                      <span className="text-foreground/55">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M13.2943 7.46565H2.70527V10.1602C2.70527 10.7003 2.70571 11.075 2.72949 11.3664C2.7528 11.6517 2.79576 11.8128 2.85684 11.9328L2.91074 12.0289C3.04475 12.2475 3.23727 12.4259 3.46699 12.543L3.56543 12.5852C3.6747 12.6243 3.81909 12.6528 4.0334 12.6703C4.3248 12.6941 4.69956 12.6946 5.23965 12.6946H10.76C11.3001 12.6946 11.6748 12.6941 11.9662 12.6703C12.2515 12.647 12.4126 12.6041 12.5326 12.543L12.6287 12.4891C12.8473 12.3551 13.0257 12.1626 13.1428 11.9328L13.185 11.8344C13.2241 11.7251 13.2526 11.5807 13.2701 11.3664C13.2939 11.075 13.2943 10.7003 13.2943 10.1602V7.46565ZM14.3053 10.1602C14.3053 10.6838 14.3059 11.1071 14.2779 11.4492C14.253 11.7538 14.2032 12.028 14.0936 12.2836L14.0428 12.3922C13.841 12.7882 13.5344 13.1197 13.1576 13.3508L12.992 13.443C12.7057 13.5889 12.3971 13.6497 12.049 13.6782C11.7069 13.7061 11.2836 13.7055 10.76 13.7055H5.23965C4.71601 13.7055 4.29274 13.7061 3.95059 13.6782C3.64602 13.6533 3.37185 13.6035 3.11621 13.4938L3.00762 13.443C2.61167 13.2412 2.2801 12.9346 2.04902 12.5578L1.95684 12.3922C1.81096 12.1059 1.75012 11.7973 1.72168 11.4492C1.69373 11.1071 1.69434 10.6838 1.69434 10.1602V5.83987C1.69434 5.31623 1.69373 4.89296 1.72168 4.55081C1.75012 4.20277 1.81096 3.89414 1.95684 3.60784L2.04902 3.44221C2.2801 3.06546 2.61167 2.75886 3.00762 2.55706L3.11621 2.50628C3.37185 2.39659 3.64602 2.34679 3.95059 2.3219C4.29274 2.29395 4.71601 2.29456 5.23965 2.29456H5.7959C5.91081 2.29456 5.98954 2.29448 6.06699 2.29924L6.26777 2.32034C6.73181 2.38832 7.16785 2.59068 7.52012 2.90471L7.71465 3.09456C7.80417 3.18485 7.83455 3.21451 7.86387 3.24065L7.95371 3.31487C8.17119 3.47832 8.43283 3.57536 8.70606 3.59221L8.91543 3.59456H10.76C11.2836 3.59456 11.7069 3.59395 12.049 3.6219C12.3971 3.65034 12.7057 3.71118 12.992 3.85706L13.1576 3.94924C13.5344 4.18032 13.841 4.51189 14.0428 4.90784L14.0936 5.01643C14.2032 5.27207 14.253 5.54624 14.2779 5.85081C14.3059 6.19296 14.3053 6.61623 14.3053 7.13987V10.1602ZM2.70527 6.45471H13.2912C13.2882 6.25215 13.2822 6.08207 13.2701 5.93362C13.2526 5.71931 13.2241 5.57492 13.185 5.46565L13.1428 5.36721C13.0257 5.13749 12.8473 4.94497 12.6287 4.81096L12.5326 4.75706C12.4126 4.69598 12.2515 4.65302 11.9662 4.62971C11.6748 4.60593 11.3001 4.60549 10.76 4.60549H8.91543L8.64356 4.60081C8.17248 4.57175 7.72169 4.40518 7.34668 4.12346L7.19121 3.99534C7.13319 3.94361 7.07778 3.88729 6.99668 3.80549L6.84746 3.6594C6.64314 3.47725 6.39007 3.3597 6.1209 3.32034L6.00527 3.30784C5.96603 3.30542 5.92325 3.30549 5.7959 3.30549H5.23965C4.69956 3.30549 4.3248 3.30593 4.0334 3.32971C3.81909 3.34722 3.6747 3.37575 3.56543 3.41487L3.46699 3.45706C3.23727 3.57411 3.04475 3.75251 2.91074 3.97112L2.85684 4.06721C2.79576 4.18726 2.7528 4.34837 2.72949 4.63362C2.70571 4.92502 2.70527 5.29978 2.70527 5.83987V6.45471Z" fill="currentColor"></path></svg>
                      </span>
                      <span>{folder.name}</span>
                    </button>
                    
                    {/* Folder Threads list (if folder is expanded) */}
                    {activeFolder === folder.name && (
                      <div className="mt-0.5 space-y-0.5 pl-3">
                        {folder.threads.map((t) => {
                          const isCurrentActive = activeThread === t.name;
                          return (
                            <button 
                              key={t.name}
                              onClick={() => setActiveThread(t.name)}
                              data-slot="button" data-variant="ghost" data-kind="sidebarMeta" 
                              className={cn(
                                "inline-flex h-7 items-center whitespace-nowrap text-xs transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-full justify-between gap-2.5 rounded-md px-2 text-foreground/80 hover:text-foreground/80 relative font-normal hover:bg-black/5 dark:hover:bg-white/10",
                                isCurrentActive ? "bg-black/5 dark:bg-white/10" : ""
                              )}
                              type="button"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-3.5 w-3.5 flex-none items-center justify-center" aria-hidden="true"></span>
                                <span className="min-w-0 truncate text-sm text-foreground/70">{t.name}</span>
                              </span>
                              <span className="shrink-0 text-xs text-muted-foreground">{t.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* MAIN CONTAINER */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
            
            {/* Header */}
            <header className="flex items-center justify-between px-2.5 py-1.5 text-sm border-b border-border shrink-0 bg-background">
              <div className="flex min-w-0 items-center gap-2">
                {!sidebarOpen && (
                  <button 
                    onClick={() => setSidebarOpen(true)}
                    className="mr-1 text-foreground/80 hover:bg-white/5 p-1 rounded"
                    title="Open sidebar"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5"><path d="M5.46777 3.19993C5.10663 3.20327 4.81117 3.20975 4.5584 3.2304C4.24966 3.25562 4.03104 3.29812 3.85762 3.36008L3.69746 3.42883C3.34592 3.60795 3.05179 3.88027 2.84668 4.21477L2.76465 4.36165C2.66391 4.55936 2.59985 4.81082 2.56621 5.22258C2.53207 5.64051 2.53184 6.17507 2.53184 6.9304V9.06165C2.53184 9.81698 2.53207 10.3515 2.56621 10.7695C2.59985 11.1812 2.66391 11.4327 2.76465 11.6304L2.84668 11.7773C3.05179 12.1118 3.34593 12.3841 3.69746 12.5632L3.85762 12.632C4.03103 12.6939 4.24967 12.7364 4.5584 12.7616C4.81099 12.7823 5.10621 12.7888 5.46699 12.7921L5.46777 3.19993ZM14.5318 9.06165C14.5318 9.79945 14.5321 10.3849 14.4936 10.8562C14.4594 11.2739 14.3931 11.6378 14.2498 11.9718L14.1834 12.1132C13.915 12.64 13.5065 13.0809 13.0053 13.3882L12.785 13.5116C12.4124 13.7014 12.0053 13.7828 11.5279 13.8218C11.0566 13.8603 10.4712 13.8601 9.7334 13.8601H6.26621C5.52838 13.8601 4.94299 13.8603 4.47168 13.8218C4.05386 13.7877 3.69015 13.7206 3.35605 13.5773L3.21465 13.5116C2.68792 13.2433 2.24699 12.8347 2.60664 12.339L2.4832 12.1187C2.29338 11.7461 2.21207 11.3391 2.17305 10.8617C2.13454 10.3903 2.13477 9.80433 2.13477 9.06637ZM6.53105 12.796H9.7334C10.4887 12.796 11.0233 12.7958 11.4412 12.7616C11.853 12.728 12.1044 12.6639 12.3021 12.5632L12.449 12.4812C12.7835 12.2761 13.0558 11.9819 13.235 11.6304L13.3037 11.4702C13.3657 11.2968 13.4082 11.0782 13.4334 10.7695C13.4675 10.3515 13.4678 9.81698 13.4678 9.06165V6.9304C13.4678 6.17507 13.4675 5.64051 13.4334 5.22258C13.4082 4.91385 13.3657 4.69522 13.3037 4.5218L13.235 4.36165C13.0558 4.0101 12.7835 3.71597 12.449 3.51086L12.3021 3.42883C12.1044 3.32809 11.853 3.26404 11.4412 3.2304C11.0233 3.19626 10.4887 3.19602 9.7334 3.19602H6.53105C6.53106 3.19732 6.53184 3.19862 6.53184 3.19993L6.53105 12.796Z" fill="currentColor"></path></svg>
                  </button>
                )}
                <div className="min-w-0 truncate font-semibold text-foreground/70">{activeThread}</div>
                <div>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5 text-foreground/45"><path d="M13.2943 7.46565H2.70527V10.1602C2.70527 10.7003 2.70571 11.075 2.72949 11.3664C2.7528 11.6517 2.79576 11.8128 2.85684 11.9328L2.91074 12.0289C3.04475 12.2475 3.23727 12.4259 3.46699 12.543L3.56543 12.5852C3.6747 12.6243 3.81909 12.6528 4.0334 12.6703C4.3248 12.6941 4.69956 12.6946 5.23965 12.6946H10.76C11.3001 12.6946 11.6748 12.6941 11.9662 12.6703C12.2515 12.647 12.4126 12.6041 12.5326 12.543L12.6287 12.4891C12.8473 12.3551 13.0257 12.1626 13.1428 11.9328L13.185 11.8344C13.2241 11.7251 13.2526 11.5807 13.2701 11.3664C13.2939 11.075 13.2943 10.7003 13.2943 10.1602V7.46565ZM14.3053 10.1602C14.3053 10.6838 14.3059 11.1071 14.2779 11.4492C14.253 11.7538 14.2032 12.028 14.0936 12.2836L14.0428 12.3922C13.841 12.7882 13.5344 13.1197 13.1576 13.3508L12.992 13.443C12.7057 13.5889 12.3971 13.6497 12.049 13.6782C11.7069 13.7061 11.2836 13.7055 10.76 13.7055H5.23965C4.71601 13.7055 4.29274 13.7061 3.95059 13.6782C3.64602 13.6533 3.37185 13.6035 3.11621 13.4938L3.00762 13.443C2.61167 13.2412 2.2801 12.9346 2.04902 12.5578L1.95684 12.3922C1.81096 12.1059 1.75012 11.7973 1.72168 11.4492C1.69373 11.1071 1.69434 10.6838 1.69434 10.1602V5.83987C1.69434 5.31623 1.69373 4.89296 1.72168 4.55081C1.75012 4.20277 1.81096 3.89414 1.95684 3.60784L2.04902 3.44221C2.2801 3.06546 2.61167 2.75886 3.00762 2.55706L3.11621 2.50628C3.37185 2.39659 3.64602 2.34679 3.95059 2.3219C4.29274 2.29395 4.71601 2.29456 5.23965 2.29456H5.7959C5.91081 2.29456 5.98954 2.29448 6.06699 2.29924L6.26777 2.32034C6.73181 2.38832 7.16785 2.59068 7.52012 2.90471L7.71465 3.09456C7.80417 3.18485 7.83455 3.21451 7.86387 3.24065L7.95371 3.31487C8.17119 3.47832 8.43283 3.57536 8.70606 3.59221L8.91543 3.59456H10.76C11.2836 3.59456 11.7069 3.59395 12.049 3.6219C12.3971 3.65034 12.7057 3.71118 12.992 3.85706L13.1576 3.94924C13.5344 4.18032 13.841 4.51189 14.0428 4.90784L14.0936 5.01643C14.2032 5.27207 14.253 5.54624 14.2779 5.85081C14.3059 6.19296 14.3053 6.61623 14.3053 7.13987V10.1602ZM2.70527 6.45471H13.2912C13.2882 6.25215 13.2822 6.08207 13.2701 5.93362C13.2526 5.71931 13.2241 5.57492 13.185 5.46565L13.1428 5.36721C13.0257 5.13749 12.8473 4.94497 12.6287 4.81096L12.5326 4.75706C12.4126 4.69598 12.2515 4.65302 11.9662 4.62971C11.6748 4.60593 11.3001 4.60549 10.76 4.60549H8.91543L8.64356 4.60081C8.17248 4.57175 7.72169 4.40518 7.34668 4.12346L7.19121 3.99534C7.13319 3.94361 7.07778 3.88729 6.99668 3.80549L6.84746 3.6594C6.64314 3.47725 6.39007 3.3597 6.1209 3.32034L6.00527 3.30784C5.96603 3.30542 5.92325 3.30549 5.7959 3.30549H5.23965C4.69956 3.30549 4.3248 3.30593 4.0334 3.32971C3.81909 3.34722 3.6747 3.37575 3.56543 3.41487L3.46699 3.45706C3.23727 3.57411 3.04475 3.75251 2.91074 3.97112L2.85684 4.06721C2.79576 4.18726 2.7528 4.34837 2.72949 4.63362C2.70571 4.92502 2.70527 5.29978 2.70527 5.83987V6.45471Z" fill="currentColor"></path></svg>
                </div>
                <div className="min-w-0 truncate text-muted-foreground">eduardosilveiradev/parallax-desktop</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button data-slot="button" data-variant="outline" data-kind="default" className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none border border-border bg-background/70 text-foreground shadow-none hover:bg-foreground/5 text-xs">
                  <span>Open</span>
                </button>
                <button data-slot="button" data-variant="outline" data-kind="default" className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none border border-border bg-background/70 text-foreground shadow-none hover:bg-foreground/5 text-xs">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5 mr-0.5"><path d="M10.8759 11.4014C11.206 11.4018 11.4743 11.6697 11.4744 11.9999C11.4744 12.3302 11.2061 12.598 10.8759 12.5984H7.12559C6.79504 12.5984 6.52705 12.3304 6.52705 11.9999C6.52722 11.6695 6.79515 11.4014 7.12559 11.4014H10.8759Z" fill="currentColor"></path><path d="M9.00029 5.02666C9.33063 5.0269 9.59883 5.2948 9.59883 5.6252V6.90137H10.8759C11.206 6.90176 11.4743 7.16974 11.4744 7.4999C11.4744 7.8302 11.2061 8.09804 10.8759 8.09844H9.59883V9.37549C9.59867 9.70575 9.33054 9.97379 9.00029 9.97402C8.66998 9.97387 8.40192 9.7058 8.40176 9.37549V8.09844H7.12559C6.79504 8.09844 6.52705 7.83045 6.52705 7.4999C6.52721 7.1695 6.79514 6.90137 7.12559 6.90137H8.40176V5.6252C8.40176 5.29475 8.66989 5.02682 9.00029 5.02666Z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M11.4006 2.40137C12.0205 2.40137 12.5222 2.4008 12.9272 2.43389C13.3393 2.46758 13.7054 2.53891 14.0443 2.71162C14.5801 2.98472 15.0158 3.42119 15.2889 3.95703C15.4615 4.29594 15.5329 4.6613 15.5666 5.07324C15.5997 5.47839 15.5991 5.97986 15.5991 6.5999V11.3996C15.5991 12.0195 15.5997 12.5211 15.5666 12.9263C15.5329 13.3383 15.4615 13.7044 15.2889 14.0434C15.0159 14.579 14.5799 15.0148 14.0443 15.2879C13.7054 15.4606 13.3393 15.5319 12.9272 15.5656C12.5222 15.5987 12.0205 15.5981 11.4006 15.5981H6.60088C5.98091 15.5981 5.47936 15.5987 5.07422 15.5656C4.66226 15.532 4.29693 15.4605 3.95801 15.2879C3.42207 15.0148 2.9857 14.5793 2.7126 14.0434C2.53985 13.7043 2.46854 13.3384 2.43486 12.9263C2.40179 12.5211 2.40234 12.0196 2.40234 11.3996V6.5999C2.40234 5.97986 2.40176 5.47839 2.43486 5.07324C2.46855 4.66137 2.54002 4.29589 2.7126 3.95703C2.98571 3.42124 3.42217 2.98465 3.95801 2.71162C4.29683 2.53917 4.6624 2.46754 5.07422 2.43389C5.47936 2.40082 5.98093 2.40137 6.60088 2.40137H11.4006ZM6.60088 3.59844C5.96123 3.59844 5.51688 3.59928 5.17178 3.62744C4.83402 3.65504 4.64333 3.70628 4.50117 3.77861C4.19059 3.93687 3.93793 4.18967 3.77959 4.5002C3.70716 4.64236 3.65606 4.83288 3.62842 5.1708C3.60022 5.51591 3.59942 5.96013 3.59941 6.5999V11.3996C3.59941 12.0392 3.60026 12.4836 3.62842 12.8287C3.65603 13.1667 3.7072 13.3571 3.77959 13.4993C3.93793 13.8101 4.19042 14.0634 4.50117 14.2218C4.64334 14.2941 4.83395 14.3453 5.17178 14.373C5.51689 14.4011 5.9612 14.4011 6.60088 14.4011H11.4006C12.0401 14.4011 12.4846 14.4011 12.8297 14.373C13.1672 14.3453 13.3582 14.2941 13.5003 14.2218C13.8108 14.0634 14.0645 13.8099 14.2228 13.4993C14.295 13.3572 14.3464 13.1662 14.3739 12.8287C14.4021 12.4836 14.4021 12.0392 14.4021 11.3996V6.5999C14.4021 5.96013 14.4021 5.51591 14.3739 5.1708C14.3463 4.83296 14.2951 4.64235 14.2228 4.5002C14.0645 4.18955 13.8109 3.93695 13.5003 3.77861C13.3582 3.70623 13.1675 3.65507 12.8297 3.62744C12.4846 3.59926 12.0402 3.59844 11.4006 3.59844H6.60088Z" fill="currentColor"></path></svg>
                  <span>Commit</span>
                </button>
              </div>
            </header>

            {/* Main Content split columns */}
            <section className="min-w-[240px] min-h-0 flex-1 overflow-hidden text-foreground">
              <div className="h-full w-full min-h-0 min-w-0 overflow-x-auto overflow-y-hidden scroll-smooth no-scrollbar">
                <div className="grid h-full min-h-0" style={{ minWidth: "568px", gridTemplateColumns: "421px 8px 1fr" }}>
                  
                  {/* CHAT AREA (Grid Column 1) */}
                  <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-background">
                    
                    {/* Chat Messages container */}
                    <div className="min-h-0 flex-1 overflow-auto p-2.5 pb-5 no-scrollbar">
                      <div className="space-y-3">
                        {messages.map((msg) => (
                          <div key={msg.id} className="w-full">
                            {msg.isUser ? (
                              /* User Message (Right Aligned) */
                              <div className="flex justify-end">
                                <div className="max-w-[70%] rounded-2xl px-3.5 py-2 text-sm bg-muted text-foreground">
                                  <div className="whitespace-pre-wrap">{msg.content}</div>
                                </div>
                              </div>
                            ) : (
                              /* Assistant Message (Left Aligned) */
                              <div className="flex justify-start">
                                <div className="w-full text-sm text-foreground">
                                  <div className="space-y-1">
                                    {/* Main Text Content */}
                                    <div>
                                      <div className="text-foreground">
                                        <span className="whitespace-pre-wrap">{msg.content}</span>
                                      </div>
                                    </div>
                                    
                                    {/* Thinking Time */}
                                    {msg.thoughtTime && (
                                      <div>
                                        <div className="text-xs text-muted-foreground">
                                          <span className="font-semibold">Thought</span> {msg.thoughtTime}
                                        </div>
                                      </div>
                                    )}

                                    {/* Files Explored */}
                                    {msg.exploredFilesCount && (
                                      <div>
                                        <div className="text-xs text-muted-foreground">
                                          <span className="font-semibold">Explored</span> {msg.exploredFilesCount}
                                        </div>
                                      </div>
                                    )}

                                    {/* Steps logs */}
                                    {msg.steps && msg.steps.map((step, idx) => (
                                      <div key={idx} className="my-0.5">
                                        {step.type === "read" && (
                                          <div className="text-xs text-muted-foreground">
                                            <span className="font-semibold">Read</span> {step.name}
                                          </div>
                                        )}
                                        {step.type === "edited" && (
                                          <div className="flex items-center gap-2 rounded-md bg-[color:var(--codex-mini-file-pill-bg)] px-2 py-1 text-xs text-muted-foreground w-fit max-w-full">
                                            <span className="font-semibold">Edited</span>
                                            <span className="min-w-0 flex-1 inline-flex items-center">
                                              <span className="min-w-0 truncate">{step.name}</span>
                                            </span>
                                            <span className="inline-flex h-3 w-3 items-center justify-center">
                                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3 w-3 text-muted-foreground"><path d="M12.0961 2.91371C12.3297 2.68688 12.6984 2.64794 12.9779 2.83852C13.2571 3.02905 13.3554 3.38601 13.2299 3.68618L13.1615 3.81118L6.91152 12.9772C6.79412 13.1494 6.60631 13.2604 6.39882 13.2799C6.19137 13.2994 5.98565 13.226 5.83828 13.0788L2.08828 9.32875L1.99843 9.2184C1.81921 8.94677 1.84928 8.57767 2.08828 8.33852C2.3274 8.0994 2.69648 8.06947 2.96816 8.24868L3.07851 8.33852L6.23085 11.4909L12.0053 3.02211L12.0961 2.91371Z" fill="currentColor"></path></svg>
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    ))}

                                    {/* Follow Up Post Content */}
                                    {msg.postContent && (
                                      <div className="pt-1">
                                        <div className="text-foreground">
                                          <span className="whitespace-pre-wrap">{msg.postContent}</span>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Chat Input Form */}
                    <div className="shrink-0 p-2.5 bg-background">
                      <form onSubmit={handleSend} className="w-full rounded-[24px] border border-border bg-background flex flex-col focus-within:border-foreground/30 transition-colors">
                        <div className="px-4 pt-3 pb-2">
                          <textarea 
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSend(e);
                              }
                            }}
                            placeholder="Ask Parallax anything" 
                            rows={1} 
                            className="w-full resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none" 
                            style={{ maxHeight: "6.25rem", overflowY: "auto", height: "20px" }}
                          />
                        </div>
                        
                        <div className="flex items-center justify-between p-2.5">
                          <div className="flex items-center gap-1">
                            {/* Attachment button */}
                            <button 
                              type="button"
                              data-slot="button" data-variant="ghost" data-kind="icon" 
                              className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none w-7 px-0 text-foreground/80 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground/80" 
                              aria-label="Attach"
                            >
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M7.46758 13.2V8.53201H2.79961C2.50579 8.53201 2.26758 8.29379 2.26758 7.99998C2.26758 7.70616 2.50579 7.46794 2.79961 7.46794H7.46758V2.79998C7.46758 2.50616 7.70579 2.26794 7.99961 2.26794C8.29342 2.26794 8.53164 2.50616 8.53164 2.79998V7.46794H13.1996L13.3066 7.47888C13.5491 7.52843 13.7316 7.74283 13.7316 7.99998C13.7316 8.25712 13.5491 8.47152 13.3066 8.52107L13.1996 8.53201H8.53164V13.2C8.53164 13.4938 8.29342 13.732 7.99961 13.732C7.70579 13.732 7.46758 13.4938 7.46758 13.2Z" fill="currentColor"></path></svg>
                            </button>
                            
                            {/* Model Select button */}
                            <button 
                              type="button"
                              data-slot="dropdown-menu-trigger" data-variant="ghost" data-kind="default" 
                              className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&amp;_svg]:pointer-events-none shrink-0 [&amp;_svg]:shrink-0 outline-none text-foreground/80 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground/80" 
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span className="max-w-40 truncate">{selectedModel}</span>
                              </span>
                              <span className="opacity-50">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M11.1003 6.45825C11.2939 6.33037 11.5576 6.35152 11.728 6.52197C11.8985 6.69243 11.9196 6.95606 11.7918 7.14966L11.728 7.22803L8.35303 10.603C8.15826 10.7978 7.84175 10.7978 7.64697 10.603L4.27197 7.22803L4.20825 7.14966C4.08037 6.95606 4.10152 6.69243 4.27197 6.52197C4.44243 6.35152 4.70606 6.33037 4.89966 6.45825L4.97803 6.52197L8 9.54395L11.022 6.52197L11.1003 6.45825Z" fill="currentColor"></path></svg>
                              </span>
                            </button>
                          </div>

                          {/* Send Submit arrow */}
                          <button 
                            type="submit"
                            disabled={!inputText.trim()}
                            data-slot="button" data-variant="default" data-kind="icon" 
                            className={cn(
                              "inline-flex h-7 w-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors disabled:pointer-events-none outline-none px-0 shrink-0 select-none",
                              inputText.trim() 
                                ? "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80" 
                                : "bg-primary/20 text-primary-foreground/70 disabled:opacity-50"
                            )} 
                            aria-label="Send"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M7.20014 12.8V5.13121L4.56576 7.76558C4.25334 8.078 3.74693 8.078 3.43451 7.76558C3.12209 7.45316 3.12209 6.94675 3.43451 6.63433L7.43451 2.63433L7.49545 2.57965C7.80967 2.32337 8.27287 2.34144 8.56576 2.63433L12.5658 6.63433L12.6204 6.69527C12.8767 7.00949 12.8587 7.47269 12.5658 7.76558C12.2729 8.05848 11.8097 8.07655 11.4954 7.82027L11.4345 7.76558L8.80014 5.13121V12.8C8.80014 13.2418 8.44196 13.6 8.00014 13.6C7.55831 13.6 7.20014 13.2418 7.20014 12.8Z" fill="currentColor"></path></svg>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>

                  {/* SPLIT COLUMN RESIZER Separator (Grid Column 2) */}
                  <div role="separator" aria-orientation="vertical" aria-label="Resize panels" className="group relative h-full w-full cursor-col-resize select-none border-r border-border shrink-0 bg-background">
                    <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border group-hover:bg-border/80"></div>
                  </div>

                  {/* DIFF PANEL (Grid Column 3) */}
                  <div className="min-h-0 min-w-0 overflow-hidden bg-background flex flex-col h-full">
                    
                    {/* Header */}
                    <div className="sticky top-0 z-10 py-2.5 bg-background shrink-0 border-b border-border">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-3 pl-4 pr-5">
                          <div className="truncate text-sm font-semibold text-foreground">2 files changed</div>
                          <div className="flex items-center gap-3 text-sm text-foreground/45">
                            <span className="flex items-center gap-2">
                              <span className="text-emerald-700 text-xs font-bold">+9</span>
                              <span className="text-rose-700 text-xs font-bold">-6</span>
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 flex items-center gap-2 pl-4 pr-5">
                          <button type="button" className="text-foreground/55 hover:text-foreground/75" aria-label="Discard">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M11.1152 3.91503C11.3868 3.73594 11.756 3.7658 11.9951 4.00488C12.2341 4.24395 12.264 4.61309 12.0849 4.88476L11.9951 4.99511L8.99018 7.99999L11.9951 11.0049L12.0849 11.1152C12.264 11.3869 12.2341 11.756 11.9951 11.9951C11.756 12.2342 11.3868 12.2641 11.1152 12.085L11.0048 11.9951L7.99995 8.99023L4.99506 11.9951C4.7217 12.2685 4.2782 12.2685 4.00483 11.9951C3.73146 11.7217 3.73146 11.2782 4.00483 11.0049L7.00971 7.99999L4.00483 4.99511L3.91499 4.88476C3.73589 4.61309 3.76575 4.24395 4.00483 4.00488C4.24391 3.7658 4.61305 3.73594 4.88471 3.91503L4.99506 4.00488L7.99995 7.00976L11.0048 4.00488L11.1152 3.91503Z" fill="currentColor"></path></svg>
                          </button>
                          <button type="button" className="text-foreground/55 hover:text-foreground/75" aria-label="Commit">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M12.0961 2.91371C12.3297 2.68688 12.6984 2.64794 12.9779 2.83852C13.2571 3.02905 13.3554 3.38601 13.2299 3.68618L13.1615 3.81118L6.91152 12.9772C6.79412 13.1494 6.60631 13.2604 6.39882 13.2799C6.19137 13.2994 5.98565 13.226 5.83828 13.0788L2.08828 9.32875L1.99843 9.2184C1.81921 8.94677 1.84928 8.57767 2.08828 8.33852C2.3274 8.0994 2.69648 8.06947 2.96816 8.24868L3.07851 8.33852L6.23085 11.4909L12.0053 3.02211L12.0961 2.91371Z" fill="currentColor"></path></svg>
                          </button>
                        </span>
                      </div>
                    </div>

                    {/* Diffs List Container */}
                    <div className="min-h-0 flex-1 overflow-auto p-2 pb-5 space-y-3 no-scrollbar">
                      {diffs.map((file, fileIdx) => (
                        <div key={file.name} className="rounded-lg bg-[color:var(--codex-mini-file-pill-bg)] overflow-hidden">
                          <button 
                            onClick={() => toggleDiff(fileIdx)}
                            type="button" className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left bg-black/10 hover:bg-black/25 transition-colors"
                          >
                            <div className="min-w-0 flex items-center gap-3 text-sm font-semibold">
                              <span className="min-w-0 truncate">
                                <span className="text-muted-foreground">{file.name.substring(0, file.name.indexOf('/') + 1)}</span>
                                <span className="text-foreground">{file.name.substring(file.name.indexOf('/') + 1)}</span>
                              </span>
                              <div className="flex items-center gap-3 text-sm text-foreground/45 ">
                                <span className="flex items-center gap-2">
                                  <span className="text-emerald-700 text-xs font-bold">{file.additions}</span>
                                  <span className="text-rose-700 text-xs font-bold">{file.deletions}</span>
                                </span>
                              </div>
                            </div>
                            
                            <span className="shrink-0 flex items-center gap-2 text-foreground/55">
                              {/* Chevron Collapse */}
                              <svg 
                                width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" 
                                className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200", file.isOpen ? "" : "-rotate-90")}
                              >
                                <path d="M11.1003 6.45825C11.2939 6.33037 11.5576 6.35152 11.728 6.52197C11.8985 6.69243 11.9196 6.95606 11.7918 7.14966L11.728 7.22803L8.35303 10.603C8.15826 10.7978 7.84175 10.7978 7.64697 10.603L4.27197 7.22803L4.20825 7.14966C4.08037 6.95606 4.10152 6.69243 4.27197 6.52197C4.44243 6.35152 4.70606 6.33037 4.89966 6.45825L4.97803 6.52197L8 9.54395L11.022 6.52197L11.1003 6.45825Z" fill="currentColor"></path>
                              </svg>
                              
                              {/* Apply checkmark */}
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3 w-3"><path d="M12.0961 2.91371C12.3297 2.68688 12.6984 2.64794 12.9779 2.83852C13.2571 3.02905 13.3554 3.38601 13.2299 3.68618L13.1615 3.81118L6.91152 12.9772C6.79412 13.1494 6.60631 13.2604 6.39882 13.2799C6.19137 13.2994 5.98565 13.226 5.83828 13.0788L2.08828 9.32875L1.99843 9.2184C1.81921 8.94677 1.84928 8.57767 2.08828 8.33852C2.3274 8.0994 2.69648 8.06947 2.96816 8.24868L3.07851 8.33852L6.23085 11.4909L12.0053 3.02211L12.0961 2.91371Z" fill="currentColor"></path></svg>
                            </span>
                          </button>

                          {/* Collapsible content */}
                          {file.isOpen && (
                            <div className="min-h-0 overflow-hidden">
                              <div className="px-3 py-2 space-y-0.5 font-mono text-[12px] leading-[18px]">
                                {file.lines.map((line, lineIdx) => (
                                  <div key={lineIdx} className={cn("flex gap-2 whitespace-pre rounded px-1.5 py-0.5", line.style)}>
                                    <span className="w-4 shrink-0 text-foreground/50 select-none">{line.prefix}</span>
                                    <span>{line.content}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                  </div>

                </div>
              </div>
            </section>

          </div>

        </div>
      </div>
    </div>
  );
}
