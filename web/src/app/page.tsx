"use client";

import { Gear, Cpu, TerminalWindow, Warning, Trash, Question, Plus, ListDashes, Archive, PuzzlePiece, GitCommit, GitPullRequest, Atom, Minus, Square, X, Copy, SidebarSimple, ChatTeardrop, Strategy, Bug, Robot, Folder, FolderIcon, ClockCounterClockwiseIcon, ArrowsClockwise, Clock, SpinnerIcon } from "@phosphor-icons/react";
import { useState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import * as diff from 'diff';
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
    PromptInput,
    PromptInputTextarea,
    PromptInputFooter,
    PromptInputSubmit,
    PromptInputBody,
    PromptInputTools,
    PromptInputCommand,
    PromptInputCommandList,
    PromptInputCommandGroup,
    PromptInputCommandItem,
    PromptInputCommandEmpty
} from "@/components/ai-elements/prompt-input";
import {
    ModelSelector,
    ModelSelectorContent,
    ModelSelectorEmpty,
    ModelSelectorInput,
    ModelSelectorItem,
    ModelSelectorList,
    ModelSelectorLogo,
    ModelSelectorName,
    ModelSelectorTrigger,
    ModelSelectorGroup,
} from "@/components/ai-elements/model-selector";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
    DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { Plan, PlanHeader, PlanTitle, PlanDescription, PlanContent, PlanFooter, PlanTrigger } from "@/components/ai-elements/plan";
import { TodoList } from "@/components/ai-elements/todo-list";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { WorkGroup } from "@/components/dynamic-work-group";
import { Spinner } from "@/components/ui/spinner";
import { ChatBackground } from "@/components/chat-background";

type Block =
    | { type: 'user', id: string, text: string }
    | { type: 'assistant', id: string, text: string }
    | { type: 'thinking', id: string, text: string }
    | { type: 'tool-call', id: string, awaitConfirm?: boolean, awaitUserInput?: boolean, uiHint?: string, call: { id: string, name: string, args: any, status: 'calling' | 'done', result?: any } };

const API_URL = "http://localhost:3555";
const CODEX_MODEL = { id: 'codex:default', label: 'Codex default', provider: 'openai' };

const getWelcomeMessage = (name: string, overrideHour?: number | null) => {
    const hour = overrideHour !== undefined && overrideHour !== null ? overrideHour : new Date().getHours();
    const formattedName = name ? `, ${name}` : '';
    const justName = name ? ` ${name}` : '';

    const pick = (options: string[]) => options[Math.floor(Math.random() * options.length)];

    if (hour >= 1 && hour < 5) {
        return pick([
            `It's ${hour} AM${formattedName}. Go to sleep.`,
            `Nothing good compiles at ${hour} AM${formattedName}.`,
            `Running on fumes${formattedName}?`,
            `Still awake${formattedName}?`,
            `You know it's ${hour} AM, right?`,
            `No one is reviewing PRs right now${justName}.`,
            `Save your work and close the laptop.`,
            `Vampire hours${formattedName}.`,
            `Just one more commit? Sure.`
        ]);
    }

    if (hour >= 5 && hour < 12) {
        return pick([
            `Good morning${formattedName}.`,
            `Early start${formattedName}?`,
            `Coffee first. Then code.`,
            `Let's build something${justName}.`,
            `System booted${formattedName}.`,
            `Fresh start${formattedName}.`,
            `Don't push to main yet${justName}.`,
            `Blank canvas${formattedName}.`
        ]);
    }

    if (hour >= 12 && hour < 17) {
        return pick([
            `Good afternoon${formattedName}.`,
            `Keep the momentum going${justName}.`,
            `Focus time${formattedName}.`,
            `Halfway through the day${justName}.`,
            `Midday grind${formattedName}.`,
            `In the zone${formattedName}?`,
            `Afternoon push${formattedName}.`,
            `Keep shipping${justName}.`
        ]);
    }

    if (hour >= 17 && hour < 21) {
        return pick([
            `Good evening${formattedName}.`,
            `Winding down${formattedName}?`,
            `Evening shift${formattedName}.`,
            `Still at it${formattedName}?`,
            `Sun is down, screens are up.`,
            `Closing time soon${justName}?`,
            `Late afternoon push${formattedName}.`
        ]);
    }

    // 9 PM to 1 AM
    return pick([
        `Working late${formattedName}?`,
        `Midnight oil${formattedName}.`,
        `Dark mode activated${formattedName}.`,
        `Quiet hours${formattedName}.`,
        `Terminal glow${formattedName}.`,
        `Just one more line${justName}.`,
        `Night mode${formattedName}.`,
        `The servers are asleep. You aren't.`
    ]);
};
function parsePatch(fileName: string, patchText: string) {
    const diffLines = patchText.split('\n');
    const filtered = diffLines.filter(l => 
        !l.startsWith('===') && 
        !l.startsWith('---') && 
        !l.startsWith('+++') && 
        !l.startsWith('Index:') && 
        l.trim() !== '\\ No newline at end of file'
    );
    
    let additions = 0;
    let deletions = 0;
    const lines = filtered.map((line, idx) => {
        if (line.startsWith('+')) {
            additions++;
            return {
                id: idx,
                prefix: '+',
                content: line.slice(1),
                style: "bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-400"
            };
        } else if (line.startsWith('-')) {
            deletions++;
            return {
                id: idx,
                prefix: '-',
                content: line.slice(1),
                style: "bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-400"
            };
        } else if (line.startsWith('@@')) {
            return {
                id: idx,
                prefix: ' ',
                content: line,
                style: "text-muted-foreground/60 font-semibold border-y border-border/20 py-0.5 bg-muted/20"
            };
        } else {
            return {
                id: idx,
                prefix: ' ',
                content: line.startsWith(' ') ? line.slice(1) : line,
                style: "text-foreground/80"
            };
        }
    });
    
    return {
        name: fileName,
        additions: additions,
        deletions: deletions,
        lines: lines,
        isOpen: true
    };
}

export default function Home() {
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [input, setInput] = useState("");
    const [streaming, setStreaming] = useState(false);
    const abortControllerRef = useRef<AbortController | null>(null);
    const [availableModels, setAvailableModels] = useState<{ id: string, label: string, provider: string, group: string }[]>([]);
    const [selectedModel, setSelectedModel] = useState(CODEX_MODEL);

    const [mode, setMode] = useState<'agent' | 'plan' | 'debug'>('agent');
    const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
    const [globalCommandOpen, setGlobalCommandOpen] = useState(false);
    const [slashCommandValue, setSlashCommandValue] = useState("");
    const [availableSessions, setAvailableSessions] = useState<{ id: string, mtime: number, messageCount: number, lastMessage?: string, displayName?: string, threadName?: string, cwd?: string }[]>([]);
    const [isMaximized, setIsMaximized] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [todos, setTodos] = useState<{ id: string, content: string, status: 'pending' | 'completed' }[]>([]);
    const [rateLimit, setRateLimit] = useState<null | { message: string; untilMs: number; attempt?: number; maxAttempts?: number }>(null);
    const [rateLimitNow, setRateLimitNow] = useState(0);
    const [currentCwd, setCurrentCwd] = useState<string | null>(null);
    const [username, setUsername] = useState<string>("");
    const [greetingSeed, setGreetingSeed] = useState(0);
    const [spoofHour, setSpoofHour] = useState<number | null>(null);
    const welcomeMessage = useMemo(() => getWelcomeMessage(username, spoofHour), [username, greetingSeed, spoofHour]);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [settingsModelSelectorOpen, setSettingsModelSelectorOpen] = useState(false);
    const [defaultModel, setDefaultModel] = useState(CODEX_MODEL);
    const [hiddenProviders, setHiddenProviders] = useState<string[]>([]);
    const [openingFolder, setOpeningFolder] = useState(false);
    const [connectionError, setConnectionError] = useState('');

    // New states and memos for layout & diffs
    const [diffPanelOpen, setDiffPanelOpen] = useState(false);
    const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
    const [collapsedDiffFiles, setCollapsedDiffFiles] = useState<Record<string, boolean>>({});

    const toggleDiffFile = (fileName: string) => {
        setCollapsedDiffFiles(prev => ({
            ...prev,
            [fileName]: !prev[fileName]
        }));
    };

    const activeDiffs = useMemo(() => {
        const fileMap: Record<string, { name: string; additions: number; deletions: number; lines: any[]; isOpen: boolean }> = {};
        
        blocks.forEach((b: any) => {
            if (b.type === 'tool-call' && b.call && b.call.status === 'done' && b.call.result) {
                const toolName = b.call.name.toLowerCase().replace(/_/g, '').replace(/-/g, '');
                
                // 1. replace_file_content or multi_replace_file_content
                if (['replacefilecontent', 'multireplacefilecontent'].includes(toolName)) {
                    const targetFile = b.call.args.TargetFile || b.call.args.targetFile || 'file';
                    const patch = b.call.result.diff || b.call.result.patch || '';
                    if (patch) {
                        const parsed = parsePatch(targetFile, patch);
                        fileMap[targetFile] = parsed;
                    } else if (b.call.args.TargetContent && b.call.args.ReplacementContent) {
                        try {
                            const generated = diff.createPatch(targetFile, b.call.args.TargetContent, b.call.args.ReplacementContent);
                            const parsed = parsePatch(targetFile, generated);
                            fileMap[targetFile] = parsed;
                        } catch (e) {}
                    }
                }
                // 2. write_to_file
                else if (['writetofile', 'writefile'].includes(toolName)) {
                    const targetFile = b.call.args.TargetFile || b.call.args.targetFile || 'file';
                    const content = b.call.args.CodeContent || b.call.args.codeContent || '';
                    try {
                        const generated = diff.createPatch(targetFile, '', content);
                        const parsed = parsePatch(targetFile, generated);
                        fileMap[targetFile] = parsed;
                    } catch (e) {}
                }
            }
        });
        
        return Object.values(fileMap);
    }, [blocks]);




    useEffect(() => {
        if (window.innerWidth < 768) setSidebarOpen(false);
        const storedName = localStorage.getItem("parallax-username");
        if (storedName) setUsername(storedName);

        const storedModel = localStorage.getItem("parallax-default-model");
        if (storedModel) {
            try {
                const parsed = JSON.parse(storedModel);
                if (parsed.id?.startsWith('codex:')) {
                    setDefaultModel(parsed);
                    setSelectedModel(parsed);
                }
            } catch (e) { }
        }

        const storedHidden = localStorage.getItem("parallax-hidden-providers");
        if (storedHidden) {
            try {
                const parsed = JSON.parse(storedHidden);
                setHiddenProviders(parsed);
            } catch (e) { }
        }
    }, []);

    useEffect(() => {
        if (!rateLimit) return;
        setRateLimitNow(Date.now());
        const interval = setInterval(() => setRateLimitNow(Date.now()), 200);
        return () => clearInterval(interval);
    }, [rateLimit]);

    const allProviders = useMemo(() => {
        return Array.from(new Set(availableModels.map(m => m.provider))).filter(Boolean).sort();
    }, [availableModels]);

    const pendingAskQuestion = useMemo(() => {
        for (let i = blocks.length - 1; i >= 0; i--) {
            const b: any = blocks[i];
            if (b?.type === 'tool-call' && b.call?.status === 'calling') {
                const name = String(b.call?.name || '').toLowerCase();
                if (name === 'askquestion') return b;
            }
        }
        return null;
    }, [blocks]);

    const [askAnswers, setAskAnswers] = useState<Record<string, string | string[]>>({});

    useEffect(() => {
        if (typeof window !== 'undefined' && (window as any).electronAPI?.onMaximizeChange) {
            (window as any).electronAPI.onMaximizeChange((maximized: boolean) => {
                setIsMaximized(maximized);
            });
        }

        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setGlobalCommandOpen((open) => !open);
            }
        };

        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, []);

    const refreshSessions = async () => {
        try {
            const sessions = await fetch(`${API_URL}/sessions`).then(r => r.json());
            if (Array.isArray(sessions)) setAvailableSessions(sessions);
        } catch (e) {
            console.error("Failed to fetch sessions", e);
        }
    };

    useEffect(() => {
        async function init() {
            try {
                const params = new URLSearchParams(window.location.search);
                const urlSession = params.get('session');
                const pingResponse = await fetch(`${API_URL}/ping`);
                const ping = await pingResponse.json();
                if (!pingResponse.ok) throw new Error(ping.error || 'The desktop bridge could not start.');
                setCurrentCwd(ping.cwd || null);

                const initialSessionId = urlSession || ping.sessionId;
                setSessionId(initialSessionId);

                if (typeof window !== 'undefined') {
                    window.history.replaceState(null, '', `?session=${initialSessionId}`);
                }

                const hist = await fetch(`${API_URL}/history/${initialSessionId}`).then(r => r.json());
                if (hist.error) throw new Error(hist.error);
                if (hist.cwd) setCurrentCwd(hist.cwd);
                if (hist.blocks) {
                    setBlocks(hist.blocks);
                }
                if (hist.mode) {
                    setMode(hist.mode);
                }
                if (hist.todos) {
                    setTodos(hist.todos);
                }

                try {
                    const response = await fetch(`${API_URL}/models`);
                    if (!response.ok) throw new Error('Could not load Codex models.');
                    const models = await response.json();
                    if (Array.isArray(models)) {
                        setAvailableModels(models);
                        const saved = localStorage.getItem('parallax-default-model');
                        let preferred = CODEX_MODEL.id;
                        try { preferred = saved ? JSON.parse(saved).id : preferred; } catch {}
                        const initialModel = models.find(m => m.id === preferred) || models[0];
                        if (initialModel) {
                            setSelectedModel(initialModel);
                            setDefaultModel(initialModel);
                        }
                    }
                } catch (e) {
                    console.error("Failed to fetch models", e);
                }

                await refreshSessions();
                setStatus('connected');

            } catch (e) {
                setConnectionError(e instanceof Error ? e.message : 'Could not connect to the desktop bridge.');
                setStatus('error');
            }
        }
        init();
    }, []);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            // Preserve Tab for keyboard navigation.
            if (e.altKey && e.key.toLowerCase() === 'm') {
                e.preventDefault();
                setMode(m => {
                    if (m === "agent") return "debug";
                    if (m === "debug") return "plan";
                    if (m === "plan") return "agent";
                    return "agent";
                });
            }

        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, []);

    const loadSession = async (id: string) => {
        if (streaming) return;
        try {
            const response = await fetch(`${API_URL}/history/${id}`);
            const hist = await response.json();
            if (!response.ok) throw new Error(hist.error || 'Could not load this thread.');
            setSessionId(id);
            setBlocks(hist.blocks || []);
            setMode(hist.mode || 'agent');
            setTodos(hist.todos || []);
            setCurrentCwd(hist.cwd || null);
            window.history.replaceState(null, '', `?session=${id}`);
            if (window.innerWidth < 768) setSidebarOpen(false);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not load this thread.');
        }
    };

    const createNewSession = async (cwd?: string) => {
        if (streaming) return;
        try {
            const response = await fetch(`${API_URL}/sessions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cwd: typeof cwd === 'string' ? cwd : currentCwd || undefined })
            });
            const session = await response.json();
            if (!response.ok) throw new Error(session.error || 'Could not create a thread.');
            setSessionId(session.sessionId);
            setBlocks([]);
            setTodos([]);
            setCurrentCwd(session.cwd || null);
            window.history.replaceState(null, '', `?session=${session.sessionId}`);
            await refreshSessions();
            if (window.innerWidth < 768) setSidebarOpen(false);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not create a thread.');
        }
    };

    const handleSelectDirectory = async () => {
        const promise = (window as any).electronAPI?.selectDirectory() as Promise<string | null> | undefined;
        if (!promise) {
            const dir = window.prompt('Workspace folder (absolute path)', currentCwd || '');
            if (dir?.trim()) await createNewSession(dir.trim());
            return;
        }
        setOpeningFolder(true);
        toast.promise(promise, {
            loading: 'Opening directory...',
            success: (dir: string | null) => {
                if (dir) {
                    void createNewSession(dir);
                    return `Opened ${dir.split(/[\\/]/).pop()}`;
                }
                return 'Cancelled directory selection';
            },
            error: 'Failed to open directory',
            finally: () => setOpeningFolder(false)
        });
    };

    const deleteSession = async (id: string) => {
        if (streaming || !window.confirm('Delete this thread and its saved messages?')) return;
        try {
            const response = await fetch(`${API_URL}/sessions/${id}`, { method: 'DELETE' });
            if (!response.ok) throw new Error('Could not delete this thread.');
            if (sessionId === id) {
                createNewSession();
            }
            await refreshSessions();
        } catch (e) {
            toast.error("Could not delete this thread. Try again.");
        }
    };

    const stopGeneration = () => {
        // Keep the composer locked until the stream acknowledges cancellation.
        void fetch(`${API_URL}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId })
        }).catch(() => abortControllerRef.current?.abort());
    };

    const onSubmit = async (overridePrompt?: string) => {
        const prompt = (overridePrompt || input).trim();
        if (!prompt || !sessionId || streaming) return;

        const cmd = prompt.split(' ')[0].toLowerCase();
        if (cmd === '/clear' || cmd === '/new') {
            setInput("");
            createNewSession();
            return;
        }

        let displayUserText = prompt;
        let sendUserText = prompt;

        if (cmd === '/help') {
            sendUserText = "List available capabilities and skills you have in this workspace";
        } else if (cmd === '/init') {
            sendUserText = "CRITICAL INSTRUCTION: Analyze the entire codebase in the current directory. Generate a 70-120 line comprehensive description of the codebase including architectural details, and write it to 'PARALLAX.md'. This file will be used as the agent's system prompt on subsequent initializations.";
        } else if (cmd === '/compact') {
            sendUserText = "CRITICAL INSTRUCTION: Provide an in-depth, highly comprehensive summary of our ENTIRE conversation history up to this point. Include all relevant technical context, code paths, goals, and decisions. This summary will be used to replace our entire context window to save tokens, so ensure no critical information is lost.";
        } else if (cmd.startsWith('/commit')) {
            if (cmd === '/commit:pr') {
                sendUserText = "CRITICAL INSTRUCTION: Analyze the changes made in this session. Generate a commit message and commit them locally. To open a PR, check if the user has push access to origin. If they do not, use the GitHub CLI to autonomously fork the repository and push to the fork instead. Finally, use `gh pr create --fill` to submit the Pull Request. Ensure all `gh` commands are run non-interactively to prevent terminal hanging.";
            } else if (cmd === '/commit:no-push') {
                sendUserText = "CRITICAL INSTRUCTION: Analyze the changes made in this session. Generate a commit message for the current changes and commit them locally. Do NOT push to origin.";
            } else {
                sendUserText = "CRITICAL INSTRUCTION: Analyze the changes made in this session. Generate a commit message for the current changes. Afterwards commit with that message and push to origin.";
            }
        } else if (cmd === '/parallax') {
            const objective = prompt.slice(9).trim();
            displayUserText = `/parallax ${objective}`;
            sendUserText = `CRITICAL INSTRUCTION: You are the Master Coordinator Agent. Your objective is: "${objective}".\nYou MUST NOT perform simple implementations directly. Instead, break this objective down into smaller tasks and use your \`subagent\` tool to spawn smaller execution agents to perform each sub-task. You MUST spawn all independent subagents concurrently in a SINGLE turn using parallel tool calls. Do not wait for one to finish before starting another unless they have strict dependencies. Coordinate their results and compile the complete solution.`;

        } else if (cmd === '/skills' || cmd === '/skills-install') {
            sendUserText = `CRITICAL INSTRUCTION: List the available skills and ask me which one to install using the skill command.`;
        } else if (cmd === '/mode') {
            const requestedMode = prompt.split(' ')[1]?.toLowerCase();
            if (['agent', 'plan', 'debug'].includes(requestedMode)) {
                setMode(requestedMode as any);
            }
            return; // Early return for mode command, just update local state
        }

        setInput("");
        setStreaming(true);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        const userBlockId = crypto.randomUUID();
        setBlocks(prev => [...prev, { type: 'user', id: userBlockId, text: displayUserText }]);

        try {
            const currentSession = availableSessions.find(s => s.id === sessionId);
            const res = await fetch(`${API_URL}/prompt`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: sendUserText, sessionId, model: selectedModel.id, mode: mode, cwd: currentCwd || currentSession?.cwd, username }),
                signal: controller.signal
            });

            if (!res.ok) {
                const failure = await res.json().catch(() => ({}));
                throw new Error(failure.error || 'Could not send this message. Try again.');
            }
            if (!res.body) throw new Error('The response stream is unavailable. Try again.');

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() || "";

                const events: any[] = [];
                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const dataStr = line.slice(6).trim();
                        if (!dataStr) continue;

                        try {
                            events.push(JSON.parse(dataStr));
                        } catch (err) {
                            console.warn("Dropped malformed SSE chunk:", dataStr);
                        }
                    }
                }

                if (events.length > 0) {
                    console.log("Processing batch of SSE events:", events);
                    setBlocks(prev => {
                        const newBlocks = [...prev];

                        for (const data of events) {
                            if (data.type === 'text-delta') {
                                const idx = newBlocks.findIndex(b => b.id === data.id);
                                if (idx >= 0) {
                                    const b = newBlocks[idx];
                                    if (b.type === 'assistant') {
                                        newBlocks[idx] = { ...b, text: b.text + (data.text || '') };
                                    }
                                } else {
                                    newBlocks.push({ type: 'assistant', id: data.id, text: data.text || '' });
                                }
                            }
                            else if (data.type === 'thinking-delta') {
                                const idx = newBlocks.findIndex(b => b.id === data.id);
                                if (idx >= 0) {
                                    const b = newBlocks[idx];
                                    if (b.type === 'thinking') {
                                        newBlocks[idx] = { ...b, text: b.text + (data.text || '') };
                                    }
                                } else {
                                    newBlocks.push({ type: 'thinking', id: data.id, text: data.text || '' });
                                }
                            }
                            else if (data.type === 'rate-limit') {
                                const retryAfterSeconds = Number(data.retryAfterSeconds || 10);
                                const untilMs = Date.now() + retryAfterSeconds * 1000;
                                setRateLimit({
                                    message: String(data.message || 'Rate limit exceeded. Retrying soon.'),
                                    untilMs,
                                    attempt: data.attempt ? Number(data.attempt) : undefined,
                                    maxAttempts: data.maxAttempts ? Number(data.maxAttempts) : undefined,
                                });
                            }
                            else if (data.type === 'tool-call') {
                                newBlocks.push({
                                    type: 'tool-call',
                                    id: data.id,
                                    awaitConfirm: data.awaitConfirm,
                                    awaitUserInput: data.awaitUserInput,
                                    uiHint: data.uiHint,
                                    call: { id: data.id, name: data.name, args: data.input, status: 'calling' }
                                });
                            }
                            else if (data.type === 'tool-result') {
                                const idx = newBlocks.findIndex(b => b.type === 'tool-call' && (b as any).call.id === data.id);
                                if (idx >= 0) {
                                    const callBlock = newBlocks[idx] as any;
                                    newBlocks[idx] = { ...callBlock, call: { ...callBlock.call, status: 'done', result: data.output } };
                                }
                            }
                            else if (data.type === 'mode-change') {
                                setMode(data.mode);
                            }
                            else if (data.type === 'done') {
                                if (data.cancelled) {
                                    for (let i = 0; i < newBlocks.length; i++) {
                                        const block = newBlocks[i];
                                        if (block.type === 'tool-call' && block.call.status === 'calling') {
                                            newBlocks[i] = { ...block, awaitConfirm: false, call: { ...block.call, status: 'done', result: 'Cancelled before completion.' } };
                                        }
                                    }
                                }
                                if (data.todos) setTodos(data.todos);
                            }
                            else if (data.type === 'error') {
                                const msg = String(data.message || 'Unknown error');
                                // Heuristic: surface rate-limit errors as a dedicated UI banner
                                if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) {
                                    setRateLimit({
                                        message: msg,
                                        untilMs: Date.now() + 10000,
                                    });
                                } else {
                                    newBlocks.push({ type: 'assistant', id: crypto.randomUUID(), text: `Error: ${msg}` });
                                }
                            }
                        }

                        console.log("New blocks state:", newBlocks);
                        return newBlocks;
                    });
                }
            }
        } catch (err: any) {
            if (err.name === 'AbortError') {
                console.log('Stream aborted by user');
            } else {
                console.error(err);
                toast.error(err instanceof Error ? err.message : 'Could not send this message. Try again.');
            }
        } finally {
            abortControllerRef.current = null;
            setStreaming(false);
            refreshSessions();
        }
    };

    const groupedBlocks = useMemo(() => {
        const groups: ({ type: 'single', block: Block } | { type: 'work', id: string, blocks: Block[], isDone: boolean, duration: number })[] = [];
        let currentWorkGroup: { type: 'work', id: string, blocks: Block[], duration: number } | null = null;

        for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i];
            if (b.type === 'thinking' || b.type === 'tool-call') {
                if (!currentWorkGroup) {
                    currentWorkGroup = { type: 'work', id: `work-${b.id}`, blocks: [], duration: 0 };
                }
                currentWorkGroup.blocks.push(b);
                if (b.type === 'thinking' && (b as any).duration) {
                    currentWorkGroup.duration += (b as any).duration;
                }
            } else {
                if (currentWorkGroup) {
                    groups.push({ ...currentWorkGroup, isDone: true });
                    currentWorkGroup = null;
                }
                groups.push({ type: 'single', block: b });
            }
        }

        if (currentWorkGroup) {
            groups.push({ ...currentWorkGroup, isDone: !streaming });
        }

        return groups;
    }, [blocks, streaming]);

    const groupedSessions = useMemo(() => {
        const groups: Record<string, typeof availableSessions> = {};
        availableSessions.forEach(s => {
            const folder = s.cwd || 'Global';
            if (!groups[folder]) groups[folder] = [];
            groups[folder].push(s);
        });
        return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
    }, [availableSessions]);

    const confirmTool = async (blockId: string, callId: string, approve: boolean) => {
        try {
            const response = await fetch(`${API_URL}/confirm`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, toolCallId: callId, approve })
            });
            if (!response.ok) throw new Error('Could not send your tool decision. Try again.');
            setBlocks(prev => prev.map(block => block.id === blockId
                ? { ...block, awaitConfirm: false } : block));
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not send your tool decision.');
        }
    };
    const handleApprove = (blockId: string, callId: string) => void confirmTool(blockId, callId, true);
    const handleReject = (blockId: string, callId: string) => void confirmTool(blockId, callId, false);

    const handleToggleTodo = async (id: string) => {
        if (!sessionId) return;

        const nextTodos = todos.map(t => {
            if (t.id === id) {
                return { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } as any;
            }
            return t;
        });

        setTodos(nextTodos);

        try {
            await fetch(`${API_URL}/sessions/${sessionId}/todos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ todos: nextTodos })
            });
        } catch (e) {
            console.error("Failed to update todos", e);
        }
    };


    if (status === 'connecting') {
        return (
            <main className="flex min-h-dvh flex-col items-center justify-center p-6 bg-background">
                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                    <Shimmer>Connecting to Parallax server...</Shimmer>
                </div>
            </main>
        );
    }

    if (status === 'error') {
        return (
            <main className="flex min-h-dvh flex-col items-center justify-center p-6 bg-background">
                <div className="flex flex-col items-center gap-4 text-destructive">
                    <Warning weight="duotone" className="w-12 h-12" />
                    <h1 className="text-lg font-semibold">Could not connect to Parallax</h1>
                    <div className="bg-destructive/10 text-destructive p-4 border border-destructive/20 rounded-md text-sm text-center max-w-md">
                        <p>{connectionError}</p>
                        <p className="text-sm mt-2">Start the desktop bridge with <code className="font-mono">pnpm dev:bridge</code> from the desktop checkout, then retry.</p>
                    </div>
                    <Button onClick={() => window.location.reload()}>Retry connection</Button>
                </div>
            </main>
        );
    }

    return (
        <main className="flex min-h-dvh flex-col bg-background text-foreground h-dvh overflow-hidden codex-mini dark">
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
                
                .codex-mini button:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
                .codex-mini [data-slot="input-group"] { min-width: 0; }
                @media (max-width: 767px) {
                    .codex-mini textarea { font-size: 16px; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .codex-mini *, .codex-mini *::before, .codex-mini *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
                }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}} />
            {openingFolder ? <div className="fixed inset-0 flex items-center justify-center bg-background/50 backdrop-blur-md z-50">
                <div className="flex flex-col items-center gap-4">
                    <SpinnerIcon className="w-10 h-10 animate-spin" />
                    <span className="text-sm text-muted-foreground">Opening folder...</span>
                </div>
            </div> : null}

            <div className="flex-1 flex overflow-hidden w-full max-w-[1600px] mx-auto relative">
                {/* Sidebar */}
                {sidebarOpen && (
                    <aside className="absolute inset-y-0 left-0 z-40 md:relative shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar backdrop-blur-xl transition-[width,opacity,transform,padding] duration-200 ease-out flex flex-col h-full py-1.5 opacity-100 translate-x-0 w-64 px-2">
                        {/* Sidebar Controls Header */}
                        <div className="mb-2 flex items-center justify-between shrink-0">
                          <div className="flex items-center gap-1.5 pl-1">
                            <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-red"></div>
                            <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-yellow"></div>
                            <div className="h-2.5 w-2.5 rounded-full border border-border bg-mac-dot-green"></div>
                          </div>
                          <button 
                            onClick={() => setSidebarOpen(false)}
                            className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors outline-none w-7 px-0 text-foreground/80 hover:bg-black/5 dark:hover:bg-white/5" 
                            type="button" aria-label="Toggle sidebar"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="h-3.5 w-3.5"><path d="M5.46777 3.19993C5.10663 3.20327 4.81117 3.20975 4.5584 3.2304C4.24966 3.25562 4.03104 3.29812 3.85762 3.36008L3.69746 3.42883C3.34592 3.60795 3.05179 3.88027 2.84668 4.21477L2.76465 4.36165C2.66391 4.55936 2.59985 4.81082 2.56621 5.22258C2.53207 5.64051 2.53184 6.17507 2.53184 6.9304V9.06165C2.53184 9.81698 2.53207 10.3515 2.56621 10.7695C2.59985 11.1812 2.66391 11.4327 2.76465 11.6304L2.84668 11.7773C3.05179 12.1118 3.34593 12.3841 3.69746 12.5632L3.85762 12.632C4.03103 12.6939 4.24967 12.7364 4.5584 12.7616C4.81099 12.7823 5.10621 12.7888 5.46699 12.7921L5.46777 3.19993ZM14.5318 9.06165C14.5318 9.79945 14.5321 10.3849 14.4936 10.8562C14.4594 11.2739 14.3931 11.6378 14.2498 11.9718L14.1834 12.1132C13.915 12.64 13.5065 13.0809 13.0053 13.3882L12.785 13.5116C12.4124 13.7014 12.0053 13.7828 11.5279 13.8218C11.0566 13.8603 10.4712 13.8601 9.7334 13.8601H6.26621C5.52838 13.8601 4.94299 13.8603 4.47168 13.8218C4.05386 13.7877 3.69015 13.7206 3.35605 13.5773L3.21465 13.5116C2.68792 13.2433 2.24699 12.8347 2.60664 12.339L2.4832 12.1187C2.29338 11.7461 2.21207 11.3391 2.17305 10.8617C2.13454 10.3903 2.13477 9.80433 2.13477 9.06637ZM6.53105 12.796H9.7334C10.4887 12.796 11.0233 12.7958 11.4412 12.7616C11.853 12.728 12.1044 12.6639 12.3021 12.5632L12.449 12.4812C12.7835 12.2761 13.0558 11.9819 13.235 11.6304L13.3037 11.4702C13.3657 11.2968 13.4082 11.0782 13.4334 10.7695C13.4675 10.3515 13.4678 9.81698 13.4678 9.06165V6.9304C13.4678 6.17507 13.4675 5.64051 13.4334 5.22258C13.4082 4.91385 13.3657 4.69522 13.3037 4.5218L13.235 4.36165C13.0558 4.0101 12.7835 3.71597 12.449 3.51086L12.3021 3.42883C12.1044 3.32809 11.853 3.26404 11.4412 3.2304C11.0233 3.19626 10.4887 3.19602 9.7334 3.19602H6.53105C6.53106 3.19732 6.53184 3.19862 6.53184 3.19993L6.53105 12.796Z" fill="currentColor"></path></svg>
                          </button>
                        </div>

                        {/* Nav Toolbar */}
                        <div className="shrink-0 flex flex-col gap-0.5 mb-2">
                          <button 
                            onClick={() => createNewSession(currentCwd || undefined)}
                            className="inline-flex h-7 items-center whitespace-nowrap transition-colors outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-white/5" 
                            type="button"
                          >
                            <span className="text-foreground/55">
                              <Plus weight="bold" className="w-3.5 h-3.5" />
                            </span>
                            <span>New thread</span>
                          </button>
                        </div>

                        {/* Separator Section Title */}
                        <div className="px-2 pt-4 pb-2 text-xs font-medium text-muted-foreground shrink-0 flex items-center justify-between">
                            <span>Threads</span>
                            <button
                                onClick={handleSelectDirectory}
                                className="text-[10px] hover:text-foreground px-1.5 py-0.5 rounded border border-border/30 bg-white/5 transition-colors"
                                title="Open Workspace Directory"
                            >
                                Open...
                            </button>
                        </div>

                        {/* List of folders and active threads */}
                        <div className="flex-1 overflow-y-auto space-y-0.5 no-scrollbar pb-6">
                          {availableSessions.length === 0 ? (
                            <div className="px-3 py-4 text-xs text-muted-foreground text-center">No recent sessions</div>
                          ) : (
                            groupedSessions.map(([folder, sessions]) => {
                              const folderName = folder.split(/[\\/]/).pop() || folder;
                              const isFolderExpanded = expandedFolders[folder] !== false; // default expanded

                              return (
                                <div key={folder}>
                                  {/* Folder Header Button */}
                                  <button 
                                    onClick={() => {
                                      setExpandedFolders(prev => ({
                                        ...prev,
                                        [folder]: !isFolderExpanded
                                      }));
                                    }}
                                    className="inline-flex h-7 items-center whitespace-nowrap transition-colors outline-none w-full justify-start gap-2.5 rounded-lg px-2 text-foreground/80 hover:text-foreground/80 text-sm font-normal hover:bg-white/5" 
                                    type="button"
                                  >
                                    <span className="text-foreground/55">
                                      <Folder weight="bold" className="w-3.5 h-3.5 text-muted-foreground" />
                                    </span>
                                    <span className="truncate flex-1 text-left text-xs font-semibold text-muted-foreground" title={folder}>{folderName}</span>
                                    <span className="text-foreground/55">
                                      <svg 
                                        width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" 
                                        className={cn("h-2.5 w-2.5 text-muted-foreground transition-transform duration-200", isFolderExpanded ? "" : "-rotate-90")}
                                      >
                                        <path d="M11.1003 6.45825C11.2939 6.33037 11.5576 6.35152 11.728 6.52197C11.8985 6.69243 11.9196 6.95606 11.7918 7.14966L11.728 7.22803L8.35303 10.603C8.15826 10.7978 7.84175 10.7978 7.64697 10.603L4.27197 7.22803L4.20825 7.14966C4.08037 6.95606 4.10152 6.69243 4.27197 6.52197C4.44243 6.35152 4.70606 6.33037 4.89966 6.45825L4.97803 6.52197L8 9.54395L11.022 6.52197L11.1003 6.45825Z" fill="currentColor"></path>
                                      </svg>
                                    </span>
                                  </button>
                                  
                                  {/* Folder Threads list (if folder is expanded) */}
                                  {isFolderExpanded && (
                                    <div className="mt-0.5 space-y-0.5 pl-3">
                                      {sessions.map((session) => {
                                        const isCurrentActive = sessionId === session.id;
                                        return (
                                          <div
                                            key={session.id}
                                            className={cn(
                                              "group flex items-center justify-between rounded-md transition-colors w-full px-2 py-1 relative hover:bg-white/5",
                                              isCurrentActive ? "bg-white/10" : ""
                                            )}
                                          >
                                            <button 
                                              disabled={streaming}
                                              title={session.threadName || session.displayName || session.id}
                                              onClick={() => loadSession(session.id)}
                                              className="inline-flex h-7 items-center whitespace-nowrap text-xs transition-colors outline-none flex-1 justify-start gap-2 text-foreground/80 hover:text-foreground/80 relative font-normal truncate"
                                              type="button"
                                            >
                                              <span className="text-foreground/55">
                                                <ChatTeardrop weight={isCurrentActive ? "fill" : "regular"} className="w-3.5 h-3.5 text-muted-foreground" />
                                              </span>
                                              <span className="min-w-0 truncate text-[13px] text-foreground/70">{session.threadName || session.displayName || session.id}</span>
                                            </button>
                                            <Button
                                              variant="ghost"
                                              size="icon-xs"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                deleteSession(session.id);
                                              }}
                                              className="md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive transition-all focus:outline-none rounded shrink-0"
                                              title="Delete Session"
                                            >
                                              <Trash weight="fill" className="w-3 h-3" />
                                            </Button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Settings Button */}
                        <div className="p-2 border-t border-border/50 shrink-0">
                            <Button
                                variant="ghost"
                                className="w-full flex items-center justify-start gap-2.5 px-2 py-1.5 text-sm font-normal text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-md transition-colors"
                                onClick={() => setSettingsOpen(true)}
                            >
                                <Gear className="w-4 h-4" />
                                <span>Settings</span>
                            </Button>
                        </div>
                    </aside>
                )}

                {/* MAIN CONTAINER */}
                <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
                    {/* Dynamic Header */}
                    <header className="flex items-center justify-between gap-2 px-3 md:px-4 py-2 border-b border-border shrink-0 bg-background [-webkit-app-region:drag]">
                        <div className="flex min-w-0 items-center gap-3 [-webkit-app-region:no-drag]">
                            {!sidebarOpen && (
                              <button 
                                onClick={() => setSidebarOpen(true)}
                                className="text-foreground/80 hover:bg-white/5 p-1 rounded transition-colors focus:outline-none"
                                title="Open sidebar"
                              >
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5"><path d="M5.46777 3.19993C5.10663 3.20327 4.81117 3.20975 4.5584 3.2304C4.24966 3.25562 4.03104 3.29812 3.85762 3.36008L3.69746 3.42883C3.34592 3.60795 3.05179 3.88027 2.84668 4.21477L2.76465 4.36165C2.66391 4.55936 2.59985 4.81082 2.56621 5.22258C2.53207 5.64051 2.53184 6.17507 2.53184 6.9304V9.06165C2.53184 9.81698 2.53207 10.3515 2.56621 10.7695C2.59985 11.1812 2.66391 11.4327 2.76465 11.6304L2.84668 11.7773C3.05179 12.1118 3.34593 12.3841 3.69746 12.5632L3.85762 12.632C4.03103 12.6939 4.24967 12.7364 4.5584 12.7616C4.81099 12.7823 5.10621 12.7888 5.46699 12.7921L5.46777 3.19993ZM14.5318 9.06165C14.5318 9.79945 14.5321 10.3849 14.4936 10.8562C14.4594 11.2739 14.3931 11.6378 14.2498 11.9718L14.1834 12.1132C13.915 12.64 13.5065 13.0809 13.0053 13.3882L12.785 13.5116C12.4124 13.7014 12.0053 13.7828 11.5279 13.8218C11.0566 13.8603 10.4712 13.8601 9.7334 13.8601H6.26621C5.52838 13.8601 4.94299 13.8603 4.47168 13.8218C4.05386 13.7877 3.69015 13.7206 3.35605 13.5773L3.21465 13.5116C2.68792 13.2433 2.24699 12.8347 2.60664 12.339L2.4832 12.1187C2.29338 11.7461 2.21207 11.3391 2.17305 10.8617C2.13454 10.3903 2.13477 9.80433 2.13477 9.06637ZM6.53105 12.796H9.7334C10.4887 12.796 11.0233 12.7958 11.4412 12.7616C11.853 12.728 12.1044 12.6639 12.3021 12.5632L12.449 12.4812C12.7835 12.2761 13.0558 11.9819 13.235 11.6304L13.3037 11.4702C13.3657 11.2968 13.4082 11.0782 13.4334 10.7695C13.4675 10.3515 13.4678 9.81698 13.4678 9.06165V6.9304C13.4678 6.17507 13.4675 5.64051 13.4334 5.22258C13.4082 4.91385 13.3657 4.69522 13.3037 4.5218L13.235 4.36165C13.0558 4.0101 12.7835 3.71597 12.449 3.51086L12.3021 3.42883C12.1044 3.32809 11.853 3.26404 11.4412 3.2304C11.0233 3.19626 10.4887 3.19602 9.7334 3.19602H6.53105C6.53106 3.19732 6.53184 3.19862 6.53184 3.19993L6.53105 12.796Z" fill="currentColor"></path></svg>
                              </button>
                            )}
                            <div className="flex items-center gap-2 text-sm font-semibold select-none min-w-0">
                                <span className="text-foreground/70 truncate max-w-24 md:max-w-40" title={availableSessions.find(s => s.id === sessionId)?.threadName}>
                                    {availableSessions.find(s => s.id === sessionId)?.threadName || 'New Session'}
                                </span>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-foreground/45 shrink-0"><path d="M13.2943 7.46565H2.70527V10.1602C2.70527 10.7003 2.70571 11.075 2.72949 11.3664C2.7528 11.6517 2.79576 11.8128 2.85684 11.9328L2.91074 12.0289C3.04475 12.2475 3.23727 12.4259 3.46699 12.543L3.56543 12.5852C3.6747 12.6243 3.81909 12.6528 4.0334 12.6703C4.3248 12.6941 4.69956 12.6946 5.23965 12.6946H10.76C11.3001 12.6946 11.6748 12.6941 11.9662 12.6703C12.2515 12.647 12.4126 12.6041 12.5326 12.543L12.6287 12.4891C12.8473 12.3551 13.0257 12.1626 13.1428 11.9328L13.185 11.8344C13.2241 11.7251 13.2526 11.5807 13.2701 11.3664C13.2939 11.075 13.2943 10.7003 13.2943 10.1602V7.46565ZM14.3053 10.1602C14.3053 10.6838 14.3059 11.1071 14.2779 11.4492C14.253 11.7538 14.2032 12.028 14.0936 12.2836L14.0428 12.3922C13.841 12.7882 13.5344 13.1197 13.1576 13.3508L12.992 13.443C12.7057 13.5889 12.3971 13.6497 12.049 13.6782C11.7069 13.7061 11.2836 13.7055 10.76 13.7055H5.23965C4.71601 13.7055 4.29274 13.7061 3.95059 13.6782C3.64602 13.6533 3.37185 13.6035 3.11621 13.4938L3.00762 13.443C2.61167 13.2412 2.2801 12.9346 2.04902 12.5578L1.95684 12.3922C1.81096 12.1059 1.75012 11.7973 1.72168 11.4492C1.69373 11.1071 1.69434 10.6838 1.69434 10.1602V5.83987C1.69434 5.31623 1.69373 4.89296 1.72168 4.55081C1.75012 4.20277 1.81096 3.89414 1.95684 3.60784L2.04902 3.44221C2.2801 3.06546 2.61167 2.75886 3.00762 2.55706L3.11621 2.50628C3.37185 2.39659 3.64602 2.34679 3.95059 2.3219C4.29274 2.29395 4.71601 2.29456 5.23965 2.29456H5.7959C5.91081 2.29456 5.98954 2.29448 6.06699 2.29924L6.26777 2.32034C6.73181 2.38832 7.16785 2.59068 7.52012 2.90471L7.71465 3.09456C7.80417 3.18485 7.83455 3.21451 7.86387 3.24065L7.95371 3.31487C8.17119 3.47832 8.43283 3.57536 8.70606 3.59221L8.91543 3.59456H10.76C11.2836 3.59456 11.7069 3.59395 12.049 3.6219C12.3971 3.65034 12.7057 3.71118 12.992 3.85706L13.1576 3.94924C13.5344 4.18032 13.841 4.51189 14.0428 4.90784L14.0936 5.01643C14.2032 5.27207 14.253 5.54624 14.2779 5.85081C14.3059 6.19296 14.3053 6.61623 14.3053 7.13987V10.1602ZM2.70527 6.45471H13.2912C13.2882 6.25215 13.2822 6.08207 13.2701 5.93362C13.2526 5.71931 13.2241 5.57492 13.185 5.46565L13.1428 5.36721C13.0257 5.13749 12.8473 4.94497 12.6287 4.81096L12.5326 4.75706C12.4126 4.69598 12.2515 4.65302 11.9662 4.62971C11.6748 4.60593 11.3001 4.60549 10.76 4.60549H8.91543L8.64356 4.60081C8.17248 4.57175 7.72169 4.40518 7.34668 4.12346L7.19121 3.99534C7.13319 3.94361 7.07778 3.88729 6.99668 3.80549L6.84746 3.6594C6.64314 3.47725 6.39007 3.3597 6.1209 3.32034L6.00527 3.30784C5.96603 3.30542 5.92325 3.30549 5.7959 3.30549H5.23965C4.69956 3.30549 4.3248 3.30593 4.0334 3.32971C3.81909 3.34722 3.6747 3.37575 3.56543 3.41487L3.46699 3.45706C3.23727 3.57411 3.04475 3.75251 2.91074 3.97112L2.85684 4.06721C2.79576 4.18726 2.7528 4.34837 2.72949 4.63362C2.70527 4.92502 2.70527 5.29978 2.70527 5.83987V6.45471Z" fill="currentColor"></path></svg>
                                <span className="text-muted-foreground font-mono truncate max-w-28 md:max-w-60" title={currentCwd || undefined}>
                                    {currentCwd || 'No folder open'}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 [-webkit-app-region:no-drag] shrink-0">
                            <button
                                onClick={handleSelectDirectory}
                                className="inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-semibold transition-colors outline-none border border-border bg-background/70 text-foreground shadow-none hover:bg-foreground/5 text-xs"
                            >
                                <span>Open</span>
                            </button>

                            {/* Collapsible Diff Panel Toggle Button! */}
                            <button
                                onClick={() => setDiffPanelOpen(!diffPanelOpen)}
                                className={cn(
                                    "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-semibold transition-colors outline-none border text-xs select-none",
                                    diffPanelOpen
                                        ? "bg-primary text-primary-foreground border-transparent"
                                        : "border-border bg-background/70 text-foreground hover:bg-foreground/5"
                                )}
                                title="Toggle Diff Panel"
                            >
                                <span>Diffs</span>
                                {activeDiffs.length > 0 && (
                                    <span className={cn(
                                        "text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-0.5",
                                        diffPanelOpen ? "bg-primary-foreground text-primary" : "bg-primary/10 text-primary"
                                    )}>
                                        {activeDiffs.length}
                                    </span>
                                )}
                            </button>

                            {/* Electron Window Actions */}
                            <div className="hidden md:flex items-center gap-1.5 border-l border-border/60 pl-2">
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Minimize window"
                                    onClick={() => (window as any).electronAPI?.windowMinimize()}
                                    className="text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors focus:outline-none"
                                >
                                    <Minus weight="bold" className="w-4 h-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Toggle maximize window"
                                    onClick={() => (window as any).electronAPI?.windowToggleMaximize()}
                                    className="text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors focus:outline-none"
                                >
                                    {isMaximized ? (
                                        <Copy weight="bold" className="w-4 h-4" />
                                    ) : (
                                        <Square weight="bold" className="w-4 h-4" />
                                    )}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Close window"
                                    onClick={() => (window as any).electronAPI?.windowClose()}
                                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus:outline-none"
                                >
                                    <X weight="bold" className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </header>

                    {/* Main Content split columns */}
                    <section className="min-w-0 min-h-0 flex-1 overflow-hidden text-foreground">
                        <div className="grid h-full min-h-0 min-w-0" style={{ gridTemplateColumns: diffPanelOpen ? "minmax(0, 1fr) 8px min(450px, 45%)" : "minmax(0, 1fr)" }}>
                            
                            {/* CHAT AREA (Grid Column 1) */}
                            <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-background relative">
                                {blocks.length === 0 && (
                                    <div className="absolute inset-0 z-0 pointer-events-none">
                                        <ChatBackground />
                                    </div>
                                )}
                                
                                {/* Chat Messages container */}
                                <div className="flex-1 overflow-hidden relative z-10 w-full">
                                    <Conversation className="h-full">
                                        <ConversationContent className="px-3 md:px-6 py-8 gap-1">
                                            {blocks.length === 0 ? (
                                                <div className="py-12 md:py-24 flex flex-col gap-5 relative px-3 md:px-8 w-full min-w-0 max-w-3xl mx-auto">
                                                    <div className="absolute inset-0 bg-black/60 blur-3xl pointer-events-none rounded-3xl" />
                                                    <div className="relative z-10 flex flex-col gap-5">
                                                        <div>
                                                            <div className="flex items-center gap-2 group justify-between">
                                                                <h1 className="min-w-0 font-semibold text-xl md:text-2xl text-white" suppressHydrationWarning>{welcomeMessage}</h1>
                                                                {process.env.NODE_ENV === 'development' && (
                                                                    <div>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-8 w-8 text-white/30 hover:text-white/80 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                            onClick={() => setSpoofHour(h => h === null ? 3 : (h + 5) % 24)}
                                                                            title={`Spoof Hour (Current: ${spoofHour === null ? 'Real Time' : spoofHour})`}
                                                                        >
                                                                            <Clock className="w-4 h-4" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-8 w-8 text-white/30 hover:text-white/80 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                            onClick={() => setGreetingSeed(s => s + 1)}
                                                                            title="Reroll Greeting"
                                                                        >
                                                                            <ArrowsClockwise className="w-4 h-4" />
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <p className="text-xl text-zinc-400 md:text-2xl">What are we building?</p>
                                                        </div>
                                                        <Button
                                                            variant="outline"
                                                            onClick={handleSelectDirectory}
                                                            className="w-full min-w-0 flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 rounded-md transition-colors border border-white/10 bg-black/20 backdrop-blur-md"
                                                        >
                                                            <Folder weight="bold" className="w-4 h-4" />
                                                            <span className="truncate">{currentCwd ? currentCwd.split(/[\\/]/).pop() : 'Open Folder...'}</span>
                                                        </Button>
                                                        {currentCwd && <div className="flex flex-col gap-2 mt-4">
                                                            <div className="flex flex-row items-center gap-2 text-zinc-400 text-sm"><ClockCounterClockwiseIcon /> Recent in this folder</div>
                                                            <div>
                                                                {availableSessions.length === 0 ? (
                                                                    <div className="px-3 py-4 text-xs text-zinc-500 text-center">No recent sessions</div>
                                                                ) : (
                                                                    groupedSessions.map(([folder, sessions]) => {
                                                                        if (folder !== currentCwd) return null;
                                                                        return (
                                                                            <div key={folder} className="flex flex-col gap-1">
                                                                                {sessions.map((session) => (
                                                                                    <div
                                                                                        key={session.id}
                                                                                        className={`group flex items-start justify-between px-3 py-2.5 rounded-md cursor-pointer transition-colors ${sessionId === session.id
                                                                                            ? "bg-white/20"
                                                                                            : "hover:bg-white/10"
                                                                                            }`}
                                                                                        role="button"
                                                                                        tabIndex={0}
                                                                                        aria-disabled={streaming}
                                                                                        onKeyDown={e => {
                                                                                            if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                                                                                e.preventDefault();
                                                                                                void loadSession(session.id);
                                                                                            }
                                                                                        }}
                                                                                        title={session.threadName || session.displayName || session.id}
                                                                                        onClick={() => loadSession(session.id)}
                                                                                    >
                                                                                        <div className="flex min-w-0 flex-col gap-0.5 truncate w-full pr-2">
                                                                                            <div className="flex items-center gap-2">
                                                                                                <ChatTeardrop weight={sessionId === session.id ? "fill" : "regular"} className={`w-3.5 h-3.5 shrink-0 ${sessionId === session.id ? "text-white" : "text-zinc-400"}`} />
                                                                                                <span className={`truncate text-sm ${sessionId === session.id ? "text-white font-medium" : "text-zinc-300"}`}>{session.displayName || session.id}</span>
                                                                                            </div>
                                                                                            <div className="text-[11px] text-zinc-500 pl-5 truncate font-sans italic">
                                                                                                {session.lastMessage || 'Empty session...'}
                                                                                            </div>
                                                                                        </div>
                                                                                        <Button
                                                                                            variant="ghost"
                                                                                            size="icon-xs"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                deleteSession(session.id);
                                                                                            }}
                                                                                            className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-destructive transition-all focus:outline-none rounded"
                                                                                            title="Delete Session"
                                                                                        >
                                                                                            <Trash weight="fill" className="w-3.5 h-3.5" />
                                                                                        </Button>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        )
                                                                    })
                                                                )}
                                                            </div>
                                                        </div>}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="max-w-3xl mx-auto w-full">
                                                    {groupedBlocks.map((group, groupIdx) => {
                                                        const isLast = groupIdx === groupedBlocks.length - 1;

                                                        if (group.type === 'single') {
                                                            const b = group.block;
                                                            if (b.type === 'user') {
                                                                return (
                                                                    <Message key={b.id} from="user">
                                                                        <MessageContent className="whitespace-pre-wrap font-sans text-sm pb-8">
                                                                            {b.text}
                                                                        </MessageContent>
                                                                    </Message>
                                                                );
                                                            }

                                                            if (b.type === 'assistant') {
                                                                const isStreamingBlock = streaming && isLast && groupIdx === groupedBlocks.length - 1;

                                                                // Find if there's an associated plan in the current conversation turn
                                                                const previousBlocks = blocks.slice(0, blocks.indexOf(b));
                                                                const lastUserIdx = previousBlocks.map(x => x.type).lastIndexOf('user');
                                                                const currentTurnPlan = previousBlocks.slice(lastUserIdx + 1).find(x => x.type === 'tool-call' && x.call.name.toLowerCase() === 'createplan' && x.call.status === 'done') as any;

                                                                return (
                                                                    <Message key={b.id} from="assistant">
                                                                        <MessageContent>
                                                                            <MessageResponse className="font-sans text-sm text-foreground opacity-90 leading-relaxed pb-6">
                                                                                {b.text || (isStreamingBlock ? '' : '<empty response>')}
                                                                            </MessageResponse>

                                                                            {currentTurnPlan && (
                                                                                <Plan className="my-2 border-border/40 overflow-hidden">
                                                                                    <PlanHeader className="">
                                                                                        <div className="flex items-center gap-3">
                                                                                            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                                                                <Strategy weight="duotone" className="w-4 h-4" />
                                                                                            </div>
                                                                                            <div className="flex-1">
                                                                                                <PlanTitle className="text-sm font-bold tracking-tight">Active Strategic Plan</PlanTitle>
                                                                                                <PlanDescription className="text-[11px] opacity-70">
                                                                                                    {currentTurnPlan.call.args.name || "Implementation roadmap"}
                                                                                                </PlanDescription>
                                                                                            </div>
                                                                                        </div>
                                                                                        <PlanTrigger />
                                                                                    </PlanHeader>
                                                                                    <PlanContent className="pt-4 px-6 pb-6 border-t border-border/10">
                                                                                        <div className="space-y-5">
                                                                                            {currentTurnPlan.call.args.overview && (
                                                                                                <div className="space-y-1.5">
                                                                                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Mission Overview</h4>
                                                                                                    <p className="text-sm leading-relaxed text-foreground/80">{currentTurnPlan.call.args.overview}</p>
                                                                                                </div>
                                                                                            )}
                                                                                            {currentTurnPlan.call.args.plan && (
                                                                                                <div className="space-y-1.5">
                                                                                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Execution Strategy</h4>
                                                                                                    <div className="text-sm whitespace-pre-wrap leading-relaxed text-foreground/80 font-sans">{currentTurnPlan.call.args.plan}</div>
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    </PlanContent>
                                                                                    <PlanFooter className="bg-card flex items-center justify-between py-3 px-6 border-t border-border/10">
                                                                                        <div className="text-[10px] font-mono text-muted-foreground/60">
                                                                                            ID: {currentTurnPlan.call.result.artifactId}
                                                                                        </div>
                                                                                        <Button
                                                                                            onClick={() => onSubmit("Confirming plan execution. Please start.")}
                                                                                        >
                                                                                            <PuzzlePiece weight="bold" className="w-3.5 h-3.5" />
                                                                                            Build
                                                                                        </Button>
                                                                                    </PlanFooter>
                                                                                </Plan>
                                                                            )}
                                                                        </MessageContent>
                                                                    </Message>
                                                                );
                                                            }
                                                        }

                                                        if (group.type === 'work') {
                                                            return (
                                                                <WorkGroup
                                                                    key={group.id}
                                                                    group={group}
                                                                    streaming={streaming}
                                                                    isLast={isLast}
                                                                    onApprove={handleApprove}
                                                                    onReject={handleReject}
                                                                    onSubmit={onSubmit}
                                                                />
                                                            );
                                                        }

                                                        return null;
                                                    })}
                                                </div>
                                            )}

                                            {(() => {
                                                const lastGroup = groupedBlocks[groupedBlocks.length - 1];
                                                const isWorkPending = streaming && (!lastGroup || lastGroup.type === 'work' || (lastGroup.type === 'single' && lastGroup.block.type === 'user'));

                                                if (isWorkPending) {
                                                    return (
                                                        <div className="max-w-3xl mx-auto w-full">
                                                            <Message from="assistant">
                                                                <MessageContent>
                                                                    <Shimmer>Working...</Shimmer>
                                                                </MessageContent>
                                                            </Message>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            })()}
                                            <ConversationScrollButton />
                                        </ConversationContent>
                                    </Conversation>
                                </div>

                                {/* Bottom Chat Input Form */}
                                <div className="shrink-0 p-3 md:p-6 bg-black/90 rounded-2xl relative z-10 w-full">
                                    <div className="max-w-3xl mx-auto relative group">
                                        {blocks.length > 0 && (
                                            <TodoList
                                                todos={todos as any}
                                                onToggle={handleToggleTodo}
                                                className="mb-8"
                                            />
                                        )}
                                        {rateLimit && (
                                            <div className="mb-3 rounded-lg border border-border/60 bg-destructive/5 p-3">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="text-sm text-destructive font-medium">
                                                        Rate limited
                                                    </div>
                                                    <div className="text-xs text-muted-foreground font-mono">
                                                        {(() => {
                                                            const remaining = Math.max(0, rateLimit.untilMs - (rateLimitNow || Date.now()));
                                                            const s = (remaining / 1000).toFixed(1);
                                                            const attemptText = rateLimit.attempt && rateLimit.maxAttempts ? ` • attempt ${rateLimit.attempt}/${rateLimit.maxAttempts}` : '';
                                                            return `retrying in ${s}s${attemptText}`;
                                                        })()}
                                                    </div>
                                                </div>
                                                <div className="mt-1 text-xs text-muted-foreground font-mono wrap-break-word">
                                                    {rateLimit.message}
                                                </div>
                                            </div>
                                        )}
                                        {pendingAskQuestion && (
                                            <Card className="mb-4 shadow-xl shadow-black/20 overflow-hidden border-border/40">
                                                <CardHeader className="border-b bg-muted/5 py-3">
                                                    <div className="flex items-center justify-between">
                                                        <CardTitle className="text-sm font-bold flex items-center gap-2">
                                                            <Question className="w-4 h-4 text-primary" />
                                                            {pendingAskQuestion.call.args?.title || "Clarification Required"}
                                                        </CardTitle>
                                                    </div>
                                                </CardHeader>
                                                <CardContent className="py-5">
                                                    <div className="space-y-6">
                                                        {(pendingAskQuestion.call.args?.questions || []).map((q: any) => {
                                                            const allowMultiple = !!q.allow_multiple;
                                                            const current = askAnswers[q.id];
                                                            const currentSet = new Set(Array.isArray(current) ? current : current ? [String(current)] : []);

                                                            return (
                                                                <div key={q.id} className="space-y-3">
                                                                    <div className="text-sm font-medium leading-none">{q.prompt}</div>
                                                                    <div className="flex flex-col gap-1.5">
                                                                        {(q.options || []).map((opt: any) => {
                                                                            const checked = currentSet.has(String(opt.id));
                                                                            return (
                                                                                <div
                                                                                    key={opt.id}
                                                                                    onClick={() => {
                                                                                        setAskAnswers((prev) => {
                                                                                            const next = { ...prev };
                                                                                            const prevVal = next[q.id];
                                                                                            const prevSet = new Set(Array.isArray(prevVal) ? prevVal : prevVal ? [String(prevVal)] : []);
                                                                                            const id = String(opt.id);
                                                                                            if (allowMultiple) {
                                                                                                if (!checked) prevSet.add(id);
                                                                                                else prevSet.delete(id);
                                                                                                next[q.id] = Array.from(prevSet);
                                                                                            } else {
                                                                                                next[q.id] = id;
                                                                                            }
                                                                                            return next;
                                                                                        });
                                                                                    }}
                                                                                    className={cn(
                                                                                        "flex items-center gap-3 px-3 py-2 text-sm rounded-lg cursor-pointer transition-all border border-transparent",
                                                                                        checked
                                                                                            ? "bg-primary/10 border-primary/20 text-primary ring-1 ring-primary/20"
                                                                                            : "bg-muted/5 hover:bg-muted/10 text-muted-foreground border-border/10"
                                                                                    )}
                                                                                >
                                                                                    <div className={cn(
                                                                                        "size-4 rounded border flex items-center justify-center transition-all",
                                                                                        checked ? "bg-primary border-primary text-primary-foreground" : "border-border/60 bg-transparent",
                                                                                        !allowMultiple && "rounded-full"
                                                                                    )}>
                                                                                        {checked && <div className={cn("size-1.5 bg-current", !allowMultiple ? "rounded-full" : "rounded-sm")} />}
                                                                                    </div>
                                                                                    <span className="flex-1">{opt.label}</span>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </CardContent>
                                                <CardFooter className="bg-muted/10 flex items-center justify-between py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            size="sm"
                                                            onClick={async () => {
                                                                const callId = pendingAskQuestion.call.id;
                                                                await fetch(`${API_URL}/tool-response`, {
                                                                    method: 'POST',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ toolCallId: callId, payload: { answers: askAnswers } })
                                                                });
                                                                setAskAnswers({});
                                                            }}
                                                        >
                                                            Submit Answers
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={async () => {
                                                                const callId = pendingAskQuestion.call.id;
                                                                await fetch(`${API_URL}/tool-response`, {
                                                                    method: 'POST',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ toolCallId: callId, payload: { cancelled: true } })
                                                                });
                                                                setAskAnswers({});
                                                            }}
                                                        >
                                                            Cancel
                                                        </Button>
                                                    </div>
                                                </CardFooter>
                                            </Card>
                                        )}

                                        {(() => {
                                            const showSlashMenu = input.startsWith('/');
                                            const slashCommands = [
                                                { value: '/model', label: '/model', desc: 'Change the current model', action: () => setModelSelectorOpen(true), icon: <Cpu weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/new', label: '/new (or /clear)', desc: 'Starts a brand new session and clears the screen', action: createNewSession, icon: <Trash weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/init', label: '/init', desc: 'Analyze codebase and create PARALLAX.md', action: () => onSubmit('/init'), icon: <TerminalWindow weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/compact', label: '/compact', desc: 'Summarize and compress conversation history to save tokens', action: () => onSubmit('/compact'), icon: <Archive weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/load', label: '/load', desc: 'Loads or switches to a historical session memory', action: () => setSidebarOpen(true), icon: <ListDashes weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/skills', label: '/skills', desc: 'Install new agent skills from skills.sh locally or globally', action: () => onSubmit('/skills'), icon: <PuzzlePiece weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/commit', label: '/commit', desc: 'Creates a commit with the current changes, then pushes', action: () => onSubmit('/commit'), icon: <GitCommit weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/commit:pr', label: '/commit:pr', desc: 'Creates a commit, pushes, and uses the GitHub CLI to open a pull request', action: () => onSubmit('/commit:pr'), icon: <GitPullRequest weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/commit:no-push', label: '/commit:no-push', desc: 'Creates a commit with the current changes without pushing', action: () => onSubmit('/commit:no-push'), icon: <GitCommit weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/parallax', label: '/parallax', desc: 'Spawns a Master Coordinator Agent to orchestrate subagents for a large task', action: () => onSubmit('/parallax'), icon: <Atom weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> },
                                                { value: '/help', label: '/help', desc: 'Show available capabilities', action: () => onSubmit("/help"), icon: <Question weight="duotone" className="w-4 h-4 text-muted-foreground mr-2" /> }
                                            ];
                                            const filtered = slashCommands.filter(c => c.value.startsWith(input.trim().toLowerCase()));

                                            return showSlashMenu && (
                                                <div className="absolute bottom-[calc(100%+8px)] left-0 w-100 rounded-lg border border-border/60 bg-popover/90 backdrop-blur-md shadow-lg overflow-hidden animate-in slide-in-from-bottom-2 fade-in z-50">
                                                    <PromptInputCommand
                                                        className="bg-transparent border-none outline-none"
                                                        value={slashCommandValue}
                                                        onValueChange={setSlashCommandValue}
                                                    >
                                                        <PromptInputCommandList>
                                                            {filtered.length === 0 && (
                                                                <PromptInputCommandEmpty className="py-6 text-center text-sm text-muted-foreground">No command found.</PromptInputCommandEmpty>
                                                            )}
                                                            {filtered.length > 0 && (
                                                                <PromptInputCommandGroup heading="Slash Commands">
                                                                    {filtered.map(cmd => (
                                                                        <PromptInputCommandItem
                                                                            key={cmd.value}
                                                                            value={cmd.value}
                                                                            onSelect={() => {
                                                                                setInput("");
                                                                                cmd.action();
                                                                            }}
                                                                            className="flex items-center cursor-pointer py-2 px-3"
                                                                        >
                                                                            {cmd.icon}
                                                                            <span className="font-medium mr-2">{cmd.label}</span>
                                                                            <span className="text-muted-foreground text-xs">{cmd.desc}</span>
                                                                        </PromptInputCommandItem>
                                                                    ))}
                                                                </PromptInputCommandGroup>
                                                            )}
                                                        </PromptInputCommandList>
                                                    </PromptInputCommand>
                                                </div>
                                            );
                                        })()}
                                        <PromptInput onSubmit={({ text }) => { if (!streaming) { setInput(text); onSubmit(text); } }}>
                                            <PromptInputBody className="relative has-disabled:opacity-100 disabled:opacity-100">
                                                <PromptInputTextarea
                                                    aria-label="Message Parallax"
                                                    value={input}
                                                    onChange={e => setInput(e.target.value)}
                                                    onKeyDown={e => {
                                                        if (input.startsWith('/')) {
                                                            const slashCommands = [
                                                                { value: '/model', action: () => setModelSelectorOpen(true) },
                                                                { value: '/new', action: createNewSession },
                                                                { value: '/clear', action: createNewSession },
                                                                { value: '/init', action: () => onSubmit('/init') },
                                                                { value: '/compact', action: () => onSubmit('/compact') },
                                                                { value: '/load', action: () => setSidebarOpen(true) },
                                                                { value: '/skills', action: () => onSubmit('/skills') },
                                                                { value: '/commit', action: () => onSubmit('/commit') },
                                                                { value: '/commit:pr', action: () => onSubmit('/commit:pr') },
                                                                { value: '/commit:no-push', action: () => onSubmit('/commit:no-push') },
                                                                { value: '/parallax', action: () => onSubmit(input) }, // pass full input for parallax args
                                                                { value: '/help', action: () => onSubmit('/help') }
                                                            ];
                                                            const filtered = slashCommands.filter(c => c.value.startsWith(input.trim().toLowerCase()));

                                                            if (filtered.length > 0) {
                                                                const currentIndex = filtered.findIndex(c => c.value === slashCommandValue);

                                                                if (e.key === 'ArrowDown') {
                                                                    e.preventDefault();
                                                                    const nextIdx = currentIndex === -1 ? 0 : (currentIndex + 1) % filtered.length;
                                                                    setSlashCommandValue(filtered[nextIdx].value);
                                                                } else if (e.key === 'ArrowUp') {
                                                                    e.preventDefault();
                                                                    const nextIdx = currentIndex === -1 ? filtered.length - 1 : (currentIndex - 1 + filtered.length) % filtered.length;
                                                                    setSlashCommandValue(filtered[nextIdx].value);
                                                                } else if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    const selected = filtered.find(c => c.value === slashCommandValue) || filtered[0];
                                                                    if (selected) {
                                                                        setInput("");
                                                                        selected.action();
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    disabled={streaming || !!pendingAskQuestion}
                                                    placeholder="Command Parallax..."
                                                />
                                            </PromptInputBody>
                                            <PromptInputFooter>
                                                <PromptInputTools>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-1.5 border border-border/40 hover:bg-white/5 rounded-md transition-colors cursor-pointer outline-none">
                                                            {mode === 'agent' && <Robot weight="duotone" className="w-4 h-4 text-primary" />}
                                                            {mode === 'plan' && <Strategy weight="duotone" className="w-4 h-4 text-amber-500" />}
                                                            {mode === 'debug' && <Bug weight="duotone" className="w-4 h-4 text-destructive" />}
                                                            <span className="text-xs font-medium capitalize">{mode}</span>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="start" className="w-48">
                                                            <DropdownMenuGroup>
                                                                <DropdownMenuLabel>Select Mode</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                {([
                                                                    { id: 'agent', label: 'Agent Mode', icon: Robot, color: 'text-primary' },
                                                                    { id: 'plan', label: 'Plan Mode', icon: Strategy, color: 'text-amber-500' },
                                                                    { id: 'debug', label: 'Debug Mode', icon: Bug, color: 'text-destructive' }
                                                                ] as const).map((m) => {
                                                                    return (
                                                                        <DropdownMenuItem key={m.id} onSelect={() => setMode(m.id)} onClick={() => setMode(m.id)} className="gap-2">
                                                                            <m.icon weight="duotone" className={`w-4 h-4 ${m.color}`} />
                                                                            <span>{m.label}</span>
                                                                        </DropdownMenuItem>
                                                                    )
                                                                })}
                                                            </DropdownMenuGroup>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                    <ModelSelector open={modelSelectorOpen} onOpenChange={setModelSelectorOpen}>
                                                        <ModelSelectorTrigger aria-label="Select model" className="flex items-center gap-2 px-3 py-1.5 border border-border/40 hover:bg-white/5 rounded-md transition-colors cursor-pointer outline-none max-w-50">
                                                            <ModelSelectorLogo provider={selectedModel.provider.replace("ollama", "ollama-cloud")} />
                                                            <ModelSelectorName>{selectedModel.label}</ModelSelectorName>
                                                        </ModelSelectorTrigger>
                                                        <ModelSelectorContent title="Select Model" className="sm:max-w-106.25">
                                                            <ModelSelectorInput placeholder="Search models..." />
                                                            <ModelSelectorList>
                                                                <ModelSelectorEmpty>No models found.</ModelSelectorEmpty>
                                                                {Object.entries(
                                                                    availableModels.filter(m => !hiddenProviders.includes(m.provider)).reduce((acc, m) => {
                                                                        if (!acc[m.group]) acc[m.group] = [];
                                                                        acc[m.group].push(m);
                                                                        return acc;
                                                                    }, {} as Record<string, typeof availableModels>)
                                                                ).map(([group, models]) => (
                                                                    <ModelSelectorGroup key={group} heading={group}>
                                                                        {models.map(m => {
                                                                            return (
                                                                                <ModelSelectorItem
                                                                                    key={m.id}
                                                                                    onSelect={() => {
                                                                                        setSelectedModel({ id: m.id, label: m.label, provider: m.provider });
                                                                                        setModelSelectorOpen(false);
                                                                                    }}
                                                                                >
                                                                                    <ModelSelectorLogo provider={m.provider.replace("ollama", "ollama-cloud")} className="mr-2" />
                                                                                    {m.label}
                                                                                </ModelSelectorItem>
                                                                            )
                                                                        })}
                                                                    </ModelSelectorGroup>
                                                                ))}
                                                            </ModelSelectorList>
                                                        </ModelSelectorContent>
                                                    </ModelSelector>
                                                </PromptInputTools>
                                                <PromptInputSubmit
                                                    disabled={!!pendingAskQuestion ? true : (streaming ? false : !input.trim())}
                                                    status={streaming ? "streaming" : "ready"}
                                                    onStop={stopGeneration}
                                                    onClick={e => {
                                                        if (streaming) e.preventDefault();
                                                    }}
                                                />
                                            </PromptInputFooter>
                                        </PromptInput>
                                    </div>

                                    <div className="mt-2 flex flex-wrap justify-between max-w-3xl mx-auto w-full">
                                        <span
                                            className={cn(
                                                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-500 transition-colors"
                                            )}
                                        >
                                            <span>Tool approval required</span>
                                        </span>
                                        <span
                                            className={cn(
                                                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-500 transition-colors"
                                            )}
                                        >
                                            <span>Alt+M to cycle modes</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Separator between Chat and Diff Column */}
                            {diffPanelOpen && (
                                <div role="separator" aria-orientation="vertical" className="group relative h-full w-full cursor-col-resize select-none border-r border-border shrink-0 bg-background">
                                    <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border"></div>
                                </div>
                            )}

                            {/* DIFF PANEL (Grid Column 3) */}
                            {diffPanelOpen && (
                                <div className="min-h-0 min-w-0 overflow-hidden bg-background flex flex-col h-full border-l border-border/40">
                                    {/* Header */}
                                    <div className="sticky top-0 z-10 py-3 bg-background shrink-0 border-b border-border">
                                        <div className="flex items-center justify-between gap-2 px-4">
                                            <div className="min-w-0 flex items-center gap-3">
                                                <div className="truncate text-sm font-semibold text-foreground">
                                                    {activeDiffs.length} {activeDiffs.length === 1 ? 'file' : 'files'} changed
                                                </div>
                                                {activeDiffs.length > 0 && (
                                                    <div className="flex items-center gap-2 text-sm text-foreground/45">
                                                        <span className="flex items-center gap-1.5">
                                                            <span className="text-emerald-500 text-xs font-bold">
                                                                +{activeDiffs.reduce((acc, f) => acc + f.additions, 0)}
                                                            </span>
                                                            <span className="text-rose-500 text-xs font-bold">
                                                                -{activeDiffs.reduce((acc, f) => acc + f.deletions, 0)}
                                                            </span>
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <button 
                                                onClick={() => setDiffPanelOpen(false)}
                                                className="text-foreground/55 hover:text-foreground/75 p-1 rounded hover:bg-white/5 transition-colors" 
                                                title="Close panel"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Diffs List Container */}
                                    <div className="min-h-0 flex-1 overflow-auto p-3 space-y-3 no-scrollbar">
                                        {activeDiffs.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground gap-2">
                                                <Atom className="w-8 h-8 opacity-40 animate-pulse text-primary" suppressHydrationWarning />
                                                <div className="text-sm font-medium">No active file changes</div>
                                                <div className="text-xs max-w-xs opacity-60">
                                                    When the agent modifies files in your workspace, the git-style code diffs will appear here in real-time.
                                                </div>
                                            </div>
                                        ) : (
                                            activeDiffs.map((file) => {
                                                const isCollapsed = collapsedDiffFiles[file.name] === true;
                                                return (
                                                    <div key={file.name} className="rounded-lg bg-[color:var(--codex-mini-file-pill-bg)] border border-border/30 overflow-hidden">
                                                        <button 
                                                            onClick={() => toggleDiffFile(file.name)}
                                                            type="button" 
                                                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left bg-black/10 hover:bg-black/25 transition-colors"
                                                        >
                                                            <div className="min-w-0 flex items-center gap-3 text-sm font-semibold">
                                                                <span className="min-w-0 truncate text-xs">
                                                                    {file.name}
                                                                </span>
                                                                <div className="flex items-center gap-2 text-xs text-foreground/45">
                                                                    <span className="text-emerald-500 font-bold">+{file.additions}</span>
                                                                    <span className="text-rose-500 font-bold">-{file.deletions}</span>
                                                                </div>
                                                            </div>
                                                            <span className="shrink-0 flex items-center gap-2 text-foreground/55">
                                                                <svg 
                                                                    width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" 
                                                                    className={cn("h-3 w-3 text-muted-foreground transition-transform duration-200", isCollapsed ? "-rotate-90" : "")}
                                                                >
                                                                    <path d="M11.1003 6.45825C11.2939 6.33037 11.5576 6.35152 11.728 6.52197C11.8985 6.69243 11.9196 6.95606 11.7918 7.14966L11.728 7.22803L8.35303 10.603C8.15826 10.7978 7.84175 10.7978 7.64697 10.603L4.27197 7.22803L4.20825 7.14966C4.08037 6.95606 4.10152 6.69243 4.27197 6.52197C4.44243 6.35152 4.70606 6.33037 4.89966 6.45825L4.97803 6.52197L8 9.54395L11.022 6.52197L11.1003 6.45825Z" fill="currentColor"></path>
                                                                </svg>
                                                            </span>
                                                        </button>

                                                        {!isCollapsed && (
                                                            <div className="min-h-0 overflow-hidden border-t border-border/20">
                                                                <div className="px-3 py-2 space-y-0.5 font-mono text-[11px] leading-[16px] overflow-x-auto bg-black/40">
                                                                    {file.lines.map((line, lineIdx) => (
                                                                        <div key={lineIdx} className={cn("flex gap-2 whitespace-pre rounded px-1.5 py-0.5", line.style)}>
                                                                            <span className="w-4 shrink-0 text-foreground/45 select-none">{line.prefix}</span>
                                                                            <span>{line.content}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>

            <CommandDialog open={globalCommandOpen} onOpenChange={setGlobalCommandOpen}>
                <CommandInput placeholder="Type a command or search..." />
                <CommandList>
                    <CommandEmpty>No results found.</CommandEmpty>
                    <CommandGroup heading="Actions">
                        <CommandItem onSelect={() => {
                            setGlobalCommandOpen(false);
                            createNewSession();
                        }} className="cursor-pointer py-3">
                            <Plus weight="bold" className="mr-2 h-4 w-4" />
                            <span>New Chat</span>
                        </CommandItem>
                        <CommandItem onSelect={() => {
                            setGlobalCommandOpen(false);
                            setSidebarOpen(true);
                        }} className="cursor-pointer py-3">
                            <ListDashes weight="bold" className="mr-2 h-4 w-4" />
                            <span>Switch Session</span>
                        </CommandItem>
                        <CommandItem onSelect={() => {
                            setGlobalCommandOpen(false);
                            setModelSelectorOpen(true);
                        }} className="cursor-pointer py-3">
                            <Cpu weight="bold" className="mr-2 h-4 w-4" />
                            <span>Select Model</span>
                        </CommandItem>
                        <CommandItem onSelect={() => {
                            setGlobalCommandOpen(false);
                            onSubmit("List available capabilities and skills you have in this workspace");
                        }} className="cursor-pointer py-3">
                            <Question weight="bold" className="mr-2 h-4 w-4" />
                            <span>Help</span>
                        </CommandItem>
                    </CommandGroup>
                </CommandList>
            </CommandDialog>
            <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Settings</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-6 py-4">
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    localStorage.setItem("parallax-username", e.target.value);
                                }}
                                placeholder="Your name..."
                                className="bg-transparent border border-border/50 rounded-md px-3 py-2 text-sm w-full focus:outline-none focus:border-primary transition-colors"
                            />
                            <p className="text-xs text-muted-foreground">The AI will use this name to personalize its responses.</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium">Hidden Providers</label>
                            <div className="flex items-center gap-2">
                                {allProviders.map(provider => (
                                    <label key={provider} className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={hiddenProviders.includes(provider)}
                                            onChange={(e) => {
                                                const newHiddenProviders = e.target.checked
                                                    ? [...hiddenProviders, provider]
                                                    : hiddenProviders.filter(p => p !== provider);
                                                setHiddenProviders(newHiddenProviders);
                                                localStorage.setItem("parallax-hidden-providers", JSON.stringify(newHiddenProviders));
                                            }}
                                        />
                                        <span>{provider}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium">Default Model</label>
                            <ModelSelector open={settingsModelSelectorOpen} onOpenChange={setSettingsModelSelectorOpen}>
                                <ModelSelectorTrigger className="flex items-center gap-2 px-3 py-2 border border-border/40 hover:bg-white/5 rounded-md transition-colors cursor-pointer outline-none w-full">
                                    <ModelSelectorLogo provider={defaultModel.provider.replace("ollama", "ollama-cloud")} />
                                    <ModelSelectorName>{defaultModel.label}</ModelSelectorName>
                                </ModelSelectorTrigger>
                                <ModelSelectorContent title="Select Default Model" className="w-full sm:max-w-md">
                                    <ModelSelectorInput placeholder="Search models..." />
                                    <ModelSelectorList>
                                        <ModelSelectorEmpty>No models found.</ModelSelectorEmpty>
                                        {Array.from(new Set(availableModels.filter(m => !hiddenProviders.includes(m.provider)).map(m => m.group))).map(group => (
                                            <ModelSelectorGroup key={group} heading={group}>
                                                {availableModels.filter(m => !hiddenProviders.includes(m.provider) && m.group === group).map(m => (
                                                    <ModelSelectorItem
                                                        key={m.id}
                                                        onSelect={() => {
                                                            const newModel = { id: m.id, label: m.label, provider: m.provider };
                                                            setDefaultModel(newModel);
                                                            localStorage.setItem("parallax-default-model", JSON.stringify(newModel));
                                                            setSettingsModelSelectorOpen(false);
                                                        }}
                                                    >
                                                        <ModelSelectorLogo provider={m.provider.replace("ollama", "ollama-cloud")} className="mr-2" />
                                                        {m.label}
                                                    </ModelSelectorItem>
                                                ))}
                                            </ModelSelectorGroup>
                                        ))}
                                    </ModelSelectorList>
                                </ModelSelectorContent>
                            </ModelSelector>
                            <p className="text-xs text-muted-foreground">The model to use for new sessions.</p>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    );
}
