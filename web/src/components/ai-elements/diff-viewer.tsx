import React from 'react';
import * as diff from 'diff';

interface DiffViewerProps {
    patch?: string;
    targetFile?: string;
    targetContent?: string;
    replacementContent?: string;
}

export function DiffViewer({ patch, targetFile, targetContent, replacementContent }: DiffViewerProps) {
    let diffLines: string[] = [];

    if (patch) {
        diffLines = patch.split('\n');
    } else if (typeof targetContent === 'string' && typeof replacementContent === 'string') {
        try {
            const generatedPatch = diff.createPatch(targetFile || 'file', targetContent, replacementContent);
            diffLines = generatedPatch.split('\n');
        } catch (e) {
            diffLines = [`Error generating diff: ${e}`];
        }
    }

    const firstHunk = diffLines.findIndex(l => l.startsWith('@@'));
    if (firstHunk < 0) return null;

    // The file names come before the first hunk. After it, `--- x` is a removed line that says `-- x`.
    const filtered = diffLines.slice(firstHunk).filter(l => l.trim() !== '\\ No newline at end of file');

    let oldLine = 0;
    let newLine = 0;

    return (
        <div className="flex flex-col font-mono text-xs mt-2 border border-border/50 rounded overflow-hidden bg-background">
            {filtered.map((line, idx) => {
                if (line.startsWith('@@')) {
                    const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
                    if (match) {
                        oldLine = parseInt(match[1]);
                        newLine = parseInt(match[2]);
                    }

                    let plusCount = 0;
                    let minusCount = 0;
                    for (let i = idx + 1; i < filtered.length; i++) {
                        if (filtered[i].startsWith('@@')) break;
                        if (filtered[i].startsWith('+')) plusCount++;
                        if (filtered[i].startsWith('-')) minusCount++;
                    }

                    return (
                        <div key={idx} className="flex items-center px-3 py-1.5 bg-muted/30 border-y border-border/50 text-muted-foreground">
                            <span className="opacity-50 tracking-widest mr-2">··</span>
                            {minusCount > 0 && <span className="text-destructive font-medium mr-2">-{minusCount}</span>}
                            {plusCount > 0 && <span className="text-green-500 font-medium mr-2">+{plusCount}</span>}
                            <span className="opacity-50">{(plusCount > 0 || minusCount > 0) ? 'lines' : 'Context'}</span>
                        </div>
                    );
                }

                let oldCol = '';
                let newCol = '';
                
                if (line.startsWith('+')) {
                    newCol = String(newLine++);
                    return (
                        <div key={idx} className="flex flex-row bg-green-500/10">
                            <div className="flex shrink-0 w-12 border-r border-border/30 opacity-50 px-1 py-0.5 justify-between select-none">
                                <span>{oldCol}</span>
                                <span>{newCol}</span>
                            </div>
                            <div className="text-green-500 px-2 py-0.5 whitespace-pre-wrap break-all">{line}</div>
                        </div>
                    );
                } else if (line.startsWith('-')) {
                    oldCol = String(oldLine++);
                    return (
                        <div key={idx} className="flex flex-row bg-destructive/10">
                            <div className="flex shrink-0 w-12 border-r border-border/30 opacity-50 px-1 py-0.5 justify-between select-none">
                                <span>{oldCol}</span>
                                <span>{newCol}</span>
                            </div>
                            <div className="text-destructive px-2 py-0.5 whitespace-pre-wrap break-all">{line}</div>
                        </div>
                    );
                } else {
                    oldCol = String(oldLine++);
                    newCol = String(newLine++);
                    return (
                        <div key={idx} className="flex flex-row hover:bg-muted/10">
                            <div className="flex shrink-0 w-12 border-r border-border/30 opacity-50 px-1 py-0.5 justify-between select-none">
                                <span>{oldCol}</span>
                                <span>{newCol}</span>
                            </div>
                            <div className="opacity-70 px-2 py-0.5 whitespace-pre-wrap break-all">{line}</div>
                        </div>
                    );
                }
            })}
        </div>
    );
}

interface Chunk {
    TargetContent?: string;
    ReplacementContent?: string;
    StartLine?: number;
    EndLine?: number;
    AllowMultiple?: boolean;
}

/** What an edit will change, or what it changed once there is a patch. */
export function EditDiff({ args, patch }: { args?: Chunk & { TargetFile?: string; ReplacementChunks?: Chunk[] }; patch?: string }) {
    const chunks = args?.ReplacementChunks;
    if (patch || !Array.isArray(chunks)) {
        return (
            <>
                {!patch && args?.AllowMultiple && <ChunkNote>Every place in the file where this is found</ChunkNote>}
                <DiffViewer targetFile={args?.TargetFile} targetContent={args?.TargetContent} replacementContent={args?.ReplacementContent} patch={patch} />
            </>
        );
    }
    return chunks.map((chunk, index) => (
        <div key={index} className="mt-3">
            <ChunkNote>{describe(chunk ?? {}, index, chunks.length)}</ChunkNote>
            <DiffViewer targetFile={args?.TargetFile} targetContent={chunk?.TargetContent} replacementContent={chunk?.ReplacementContent} />
        </div>
    ));
}

function describe({ StartLine, EndLine, AllowMultiple }: Chunk, index: number, count: number) {
    const lines = StartLine && EndLine ? `, in lines ${StartLine} to ${EndLine}` : StartLine ? `, from line ${StartLine}` : EndLine ? `, up to line ${EndLine}` : '';
    return `Change ${index + 1} of ${count}${lines}${AllowMultiple ? ', every place where this is found' : ''}`;
}

function ChunkNote({ children }: { children: React.ReactNode }) {
    return <div className="text-muted-foreground text-xs">{children}</div>;
}
