import { addons } from 'storybook/manager-api';
import theme from './theme';

/**
 * https://storybook.js.org/docs/html/configure/features-and-behavior
 */
addons.setConfig({
    panelPosition: 'right',
    theme
});

/**
 * Delegate the WebMCP `tools` permission to the preview iframe so components can register WebMCP tools
 * (https://developer.chrome.com/docs/ai/webmcp/imperative-api#permissions-policy).
 *
 * Storybook hardcodes `allow="clipboard-write;"` on its preview iframe and has no option to extend it, so the
 * attribute is patched once the iframe is rendered. A permissions policy only applies on the next navigation,
 * which is why the iframe is reloaded once after the attribute is changed.
 */
const WEBMCP_PERMISSION = 'tools';

const allowWebMCPTools = (iframe: HTMLIFrameElement): void => {
    const permissions = (iframe.getAttribute('allow') ?? '')
        .split(';')
        .map(permission => permission.trim())
        .filter(Boolean);
    if (permissions.includes(WEBMCP_PERMISSION)) return;

    iframe.setAttribute('allow', [...permissions, WEBMCP_PERMISSION].join('; '));
    const src = iframe.getAttribute('src');
    if (src) iframe.setAttribute('src', src);
};

new MutationObserver(() => {
    document.querySelectorAll<HTMLIFrameElement>('#storybook-preview-iframe').forEach(allowWebMCPTools);
}).observe(document.documentElement, { childList: true, subtree: true });
