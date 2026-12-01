import { useMemo } from 'preact/hooks';
import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import { useWebMCPTools } from '../../core/Context/WebMCPProvider';
import type UIElement from '../internal/UIElement';
import type { WebMCP } from 'webmcp-types';

interface SelectPaymentMethodToolProps {
    /** Returns the payment methods currently listed in Drop-in */
    getPaymentMethods: () => UIElement[];
    onSelect: (paymentMethod: UIElement) => void;
}

export const SELECT_PAYMENT_METHOD_TOOL_NAME = 'select_payment_method';

/**
 * WebMCP tool that selects (opens) one of the payment methods listed in Drop-in.
 *
 * ponytail: the input schema lists the payment methods available at registration time. If the list changes later
 * (e.g. a stored payment method is removed) the schema goes stale until the tool is re-registered (the next time
 * Drop-in becomes ready); `execute` validates against the current list.
 */
export const createSelectPaymentMethodTool = ({ getPaymentMethods, onSelect }: SelectPaymentMethodToolProps): WebMCP.ModelContextTool => {
    const paymentMethods = getPaymentMethods();

    return {
        name: SELECT_PAYMENT_METHOD_TOOL_NAME,
        title: 'Select payment method',
        description: 'Select one of the payment methods listed in the checkout so the shopper can fill in its details and pay.',
        inputSchema: {
            type: 'object',
            properties: {
                paymentMethodId: {
                    type: 'string',
                    description: 'Identifier of the payment method to select.',
                    enum: paymentMethods.map(paymentMethod => paymentMethod._id),
                    oneOf: paymentMethods.map(paymentMethod => ({ type: 'string', const: paymentMethod._id, title: paymentMethod.accessibleName }))
                }
            },
            required: ['paymentMethodId']
        },
        annotations: { readOnlyHint: false, consequentialHint: false, untrustedContentHint: false },
        execute: ({ paymentMethodId }) => {
            const paymentMethod = getPaymentMethods().find(({ _id }) => _id === paymentMethodId);

            if (!paymentMethod) {
                throw new AdyenCheckoutError('ERROR', `Payment method ${JSON.stringify(paymentMethodId)} is not available.`);
            }

            onSelect(paymentMethod);
            return `Selected payment method: ${paymentMethod.accessibleName}`;
        }
    };
};

/**
 * Registers the `select_payment_method` tool while mounted. Drop-in renders it only while its payment method list can
 * be used, so the tool is unregistered once the payment is in progress or finished (success, error or action screens).
 */
export const SelectPaymentMethodTool = ({ getPaymentMethods, onSelect }: Readonly<SelectPaymentMethodToolProps>) => {
    const tools = useMemo(
        () => (getPaymentMethods().length ? [createSelectPaymentMethodTool({ getPaymentMethods, onSelect })] : null),
        [getPaymentMethods, onSelect]
    );
    useWebMCPTools(tools);

    return null;
};
