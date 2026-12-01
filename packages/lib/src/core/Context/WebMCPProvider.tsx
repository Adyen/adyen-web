import { h, createContext } from 'preact';
import { useContext, useEffect } from 'preact/hooks';
import { useWebMCP } from '../../utils/useWebMCP';

import type { ComponentChildren } from 'preact';
import type { WebMCP } from 'webmcp-types';
import type { UseWebMCP } from '../../utils/useWebMCP';

const WebMCPContext = createContext<UseWebMCP | undefined>(undefined);

/**
 * Whether the components below may register WebMCP tools. Defaults to `true`.
 * Drop-in sets it to `false` for its tree and back to `true` only for the selected payment method, so tools with the
 * same name (e.g. `submit_payment`) are only registered by one payment method at a time.
 * Unlike WebMCPContext, nested WebMCPProviders don't reset it.
 */
const WebMCPActiveContext = createContext<boolean>(true);

/**
 * Every UIElement renders its own provider (no pass-through to a parent provider), so the tools a
 * component registers are unregistered when that component unmounts.
 */
const WebMCPProvider = ({ children }: Readonly<{ children: ComponentChildren }>) => {
    const webMCP = useWebMCP();
    return <WebMCPContext.Provider value={webMCP}>{children}</WebMCPContext.Provider>;
};

const useWebMCPContext = (): UseWebMCP => {
    const context = useContext(WebMCPContext);

    if (context === undefined) {
        throw new Error('"useWebMCPContext" must be used within a WebMCPProvider');
    }

    return context;
};

/**
 * Registers `tools` while the component is mounted, and unregisters them when `tools` changes or the component
 * unmounts. Pass `null` to register nothing. `tools` must be memoized, otherwise they are re-registered on every render.
 * Ignores WebMCPActiveContext, so only use it directly for tools that belong to Drop-in itself.
 */
const useRegisterWebMCPTools = (tools: WebMCP.ModelContextTool[] | null): void => {
    const context = useContext(WebMCPContext);

    useEffect(() => {
        if (!context || !tools?.length) return undefined;

        const controller = new AbortController();
        context.registerTools(tools, { signal: controller.signal }).catch(error => {
            console.warn('WebMCP: failed to register tools', error);
        });

        return () => controller.abort();
    }, [context, tools]);
};

/**
 * Like useRegisterWebMCPTools, but only while the component is WebMCP-active (see WebMCPActiveContext).
 * Use it for payment method tools.
 */
const useWebMCPTools = (tools: WebMCP.ModelContextTool[] | null): void => {
    const isActive = useContext(WebMCPActiveContext);
    useRegisterWebMCPTools(isActive ? tools : null);
};

export { WebMCPProvider, WebMCPContext, WebMCPActiveContext, useWebMCPContext, useRegisterWebMCPTools, useWebMCPTools };
