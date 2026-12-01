import { createContext } from 'preact';
import { useContext, useImperativeHandle, useMemo, useState } from 'preact/hooks';
import { useWebMCPTools } from '../../../core/Context/WebMCPProvider';

import type { RefObject } from 'preact';
import type { WebMCP } from 'webmcp-types';

export const SUBMIT_PAYMENT_TOOL_NAME = 'submit_payment';

export interface SubmitPaymentToolRef {
    setIsValid(isValid: boolean): void;
}

interface SubmitPaymentContextValue {
    /** UIElement is not a Preact component, so it pushes validity changes through this ref */
    toolRef: RefObject<SubmitPaymentToolRef>;
    getIsValid: () => boolean;
    onSubmit: () => void;
}

/**
 * Provided by every UIElement, so any PayButton it renders (also from a `payButton` override) can register the tool
 */
export const SubmitPaymentContext = createContext<SubmitPaymentContextValue | undefined>(undefined);

const createSubmitPaymentTool = (onSubmit: () => void): WebMCP.ModelContextTool => ({
    name: SUBMIT_PAYMENT_TOOL_NAME,
    title: 'Submit payment',
    description: 'Submit the payment with the details entered in the payment form. Only available once the payment form is valid.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: false, consequentialHint: true, untrustedContentHint: false },
    execute: () => {
        onSubmit();
        return 'Payment submitted.';
    }
});

/**
 * Registers the `submit_payment` WebMCP tool while the pay button is ready and its payment method is valid.
 * Inside Drop-in, only the selected payment method is WebMCP-active (see WebMCPActiveContext).
 * No-op for a PayButton rendered outside a UIElement.
 *
 * @param isReady - the pay button is shown, not disabled, and the payment isn't loading or redirecting
 */
export const useSubmitPaymentTool = (isReady: boolean): void => {
    const context = useContext(SubmitPaymentContext);
    const [isValid, setIsValid] = useState(() => context?.getIsValid() ?? false);

    useImperativeHandle(context?.toolRef ?? null, () => ({ setIsValid }), []);

    const onSubmit = context?.onSubmit;
    const tools = useMemo(() => (onSubmit && isValid && isReady ? [createSubmitPaymentTool(onSubmit)] : null), [onSubmit, isValid, isReady]);
    useWebMCPTools(tools);
};
