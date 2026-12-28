import type { RefObject } from 'preact';

export interface TooltipProps<T extends HTMLElement = HTMLElement> {
    text?: string;
    visible?: boolean;
    anchorRef?: RefObject<T>;
    id?: string;
}

export type TooltipPosition = 'top' | 'bottom';
