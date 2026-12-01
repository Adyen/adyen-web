import { useCallback, useEffect, useMemo, useRef } from 'preact/hooks';
import type { WebMCP } from 'webmcp-types';

export interface RegisterToolsOptions {
    /** Unregisters the tools when aborted, before the component unmounts */
    signal?: AbortSignal;
}

export interface UseWebMCP {
    registerTools: (tools: WebMCP.ModelContextTool[], options?: RegisterToolsOptions) => Promise<void>;
}

/**
 * Registers WebMCP tools (https://developer.chrome.com/docs/ai/webmcp/imperative-api) for the lifetime of the component.
 * All tools registered through `registerTools` are unregistered when the component unmounts, or earlier when the
 * optional `signal` aborts.
 * No-op in browsers that don't support WebMCP.
 */
export function useWebMCP(): UseWebMCP {
    const controllerRef = useRef<AbortController>(new AbortController());

    useEffect(() => () => controllerRef.current.abort(), []);

    const registerTools = useCallback(async (tools: WebMCP.ModelContextTool[], options: RegisterToolsOptions = {}): Promise<void> => {
        const { modelContext } = document;
        if (!modelContext) return;
        const signal = options.signal ? AbortSignal.any([controllerRef.current.signal, options.signal]) : controllerRef.current.signal;
        await Promise.all(tools.map(tool => modelContext.registerTool(tool, { signal })));
    }, []);

    return useMemo(() => ({ registerTools }), [registerTools]);
}
