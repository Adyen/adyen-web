import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { WebMCP } from 'webmcp-types';

/**
 * Debugging aid for WebMCP tools. Toggle it from the Storybook toolbar ("WebMCP debugger"); it is
 * mounted globally by .storybook/preview.tsx.
 *
 * `installWebMCPLogger()` runs as soon as the preview loads, so tools registered before the overlay
 * is opened are still logged. It wraps `document.modelContext.registerTool` to record:
 *  - REGISTER   / REGISTER_FAILED  the registerTool() promise resolving or rejecting
 *  - EXECUTE    / RESULT / ERROR   a tool's execute() being called, returning or throwing
 *  - UNREGISTER                    the registration AbortSignal firing (e.g. the component unmounted)
 * and listens for the native `toolactivated`, `toolcancel` and `toolchange` events.
 *
 * WebMCP must be available in the browser (Chrome origin trial or chrome://flags), otherwise
 * nothing is logged.
 */

type EventKind = 'REGISTER' | 'REGISTER_FAILED' | 'EXECUTE' | 'RESULT' | 'ERROR' | 'UNREGISTER' | 'ACTIVATED' | 'CANCEL' | 'CHANGE' | 'INFO';

interface LogEntry {
    id: number;
    t: string;
    kind: EventKind;
    text: string;
}

const COLORS: Record<EventKind, string> = {
    REGISTER: '#2e7d32',
    REGISTER_FAILED: '#d32f2f',
    EXECUTE: '#1565c0',
    RESULT: '#1565c0',
    ERROR: '#d32f2f',
    UNREGISTER: '#ef6c00',
    ACTIVATED: '#6a1b9a',
    CANCEL: '#ef6c00',
    CHANGE: '#777',
    INFO: '#777'
};

const MAX_ENTRIES = 200;
const MAX_VALUE_LENGTH = 300;

let entries: LogEntry[] = [];
let nextId = 0;
const listeners = new Set<(entries: LogEntry[]) => void>();
const start = performance.now();

const stringify = (value: unknown): string => {
    try {
        const text = typeof value === 'string' ? value : JSON.stringify(value);
        return text && text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH)}…` : String(text);
    } catch {
        return '[unserializable]';
    }
};

const push = (kind: EventKind, text: string): void => {
    const t = ((performance.now() - start) / 1000).toFixed(2) + 's';
    entries = [...entries, { id: nextId++, t, kind, text }].slice(-MAX_ENTRIES);
    listeners.forEach(listener => listener(entries));
};

const clear = (): void => {
    entries = [];
    listeners.forEach(listener => listener(entries));
};

const installWebMCPLogger = (): void => {
    const { modelContext } = document;
    if (!modelContext) {
        push('INFO', 'document.modelContext is not available, enable WebMCP in this browser to log tool events');
        return;
    }

    const originalRegisterTool = modelContext.registerTool.bind(modelContext) as (
        tool: WebMCP.ModelContextTool,
        options?: WebMCP.ModelContextRegisterToolOptions
    ) => Promise<void>;

    const registerTool = async (tool: WebMCP.ModelContextTool, options?: WebMCP.ModelContextRegisterToolOptions): Promise<void> => {
        const loggedTool: WebMCP.ModelContextTool = {
            ...tool,
            execute: async (input, executeOptions) => {
                push('EXECUTE', `${tool.name} ${stringify(input)}`);
                try {
                    const result = await tool.execute(input, executeOptions);
                    push('RESULT', `${tool.name} ${stringify(result)}`);
                    return result;
                } catch (error) {
                    push('ERROR', `${tool.name} ${error instanceof Error ? error.message : stringify(error)}`);
                    throw error;
                }
            }
        };

        try {
            await originalRegisterTool(loggedTool, options);
            push('REGISTER', `${tool.name} - ${tool.description}`);
            if (options?.signal?.aborted) push('UNREGISTER', tool.name);
            else options?.signal?.addEventListener('abort', () => push('UNREGISTER', tool.name), { once: true });
        } catch (error) {
            push('REGISTER_FAILED', `${tool.name} ${error instanceof Error ? error.message : stringify(error)}`);
            throw error;
        }
    };

    modelContext.registerTool = registerTool;
    modelContext.addEventListener('toolactivated', event => push('ACTIVATED', event.toolName));
    modelContext.addEventListener('toolcancel', event => push('CANCEL', event.toolName));
    modelContext.addEventListener('toolchange', () => push('CHANGE', 'list of available tools changed'));
    push('INFO', 'logging WebMCP tool events');
};

installWebMCPLogger();

export const WebMCPDebugger = () => {
    const [log, setLog] = useState<LogEntry[]>(entries);
    const listRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        listeners.add(setLog);
        return () => {
            listeners.delete(setLog);
        };
    }, []);

    useEffect(() => {
        if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    }, [log]);

    return (
        <div
            style={{
                position: 'fixed',
                left: '12px',
                bottom: '12px',
                width: '440px',
                maxHeight: '45vh',
                display: 'flex',
                flexDirection: 'column',
                background: '#fff',
                border: '2px solid #333',
                borderRadius: '6px',
                fontFamily: 'monospace',
                fontSize: '11px',
                zIndex: 99999,
                boxShadow: '0 4px 16px rgba(0,0,0,.25)'
            }}
        >
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px',
                    borderBottom: '1px solid #ddd',
                    fontWeight: 'bold'
                }}
            >
                <span>WebMCP tool events ({log.length})</span>
                <button type="button" onClick={clear} style={{ fontFamily: 'monospace', fontSize: '11px', cursor: 'pointer' }}>
                    clear
                </button>
            </div>
            <div ref={listRef} style={{ overflowY: 'auto', padding: '4px 8px' }}>
                {log.length === 0 && <div style={{ color: '#999' }}>no events yet…</div>}
                {log.map(e => (
                    <div key={e.id} style={{ color: COLORS[e.kind], whiteSpace: 'pre-wrap' }}>
                        {e.t} {e.kind} {e.text}
                    </div>
                ))}
            </div>
        </div>
    );
};
