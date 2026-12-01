import { useMemo } from 'preact/hooks';
import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import { useRegisterWebMCPTools } from '../../core/Context/WebMCPProvider';
import type UIElement from '../internal/UIElement';
import type { WebMCP } from 'webmcp-types';

export const SELECT_PAYMENT_METHOD_TOOL_NAME = 'select_payment_method';

/**
 * WebMCP tool that selects (opens) one of the given payment methods
 */
export const createSelectPaymentMethodTool = (
    paymentMethods: UIElement[],
    onSelect: (paymentMethod: UIElement) => void
): WebMCP.ModelContextTool => ({
    name: SELECT_PAYMENT_METHOD_TOOL_NAME,
    title: 'Select payment method',
    description: 'Select one of the payment methods listed in the checkout so the shopper can fill in its details and pay.',
    inputSchema: {
        type: 'object',
        properties: {
            paymentMethodId: {
                type: 'string',
                description: 'Identifier of the payment method to select.',
                enum: paymentMethods.map(({ _id }) => _id),
                oneOf: paymentMethods.map(({ _id, accessibleName }) => ({ type: 'string', const: _id, title: accessibleName }))
            }
        },
        required: ['paymentMethodId']
    },
    annotations: { readOnlyHint: false, consequentialHint: false, untrustedContentHint: false },
    execute: ({ paymentMethodId }) => {
        const paymentMethod = paymentMethods.find(({ _id }) => _id === paymentMethodId);

        if (!paymentMethod) {
            throw new AdyenCheckoutError('ERROR', `Payment method ${JSON.stringify(paymentMethodId)} is not available.`);
        }

        onSelect(paymentMethod);
        return `Selected payment method: ${paymentMethod.accessibleName}`;
    }
});

/**
 * Registers the `select_payment_method` tool for the given payment methods while `enabled`.
 * The tool is re-registered whenever the list changes, so its input schema always matches what the shopper sees.
 * It belongs to Drop-in itself, so it isn't limited to the selected payment method like payment method tools are.
 */
export const useSelectPaymentMethodTool = (paymentMethods: UIElement[], onSelect: (paymentMethod: UIElement) => void, enabled = true): void => {
    const tools = useMemo(
        () => (enabled && paymentMethods.length ? [createSelectPaymentMethodTool(paymentMethods, onSelect)] : null),
        [paymentMethods, onSelect, enabled]
    );
    useRegisterWebMCPTools(tools);
};
