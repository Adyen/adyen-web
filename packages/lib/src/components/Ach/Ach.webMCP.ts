import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import { SELECTOR_OPTIONS } from './components/AccountTypeSelector';
import type { WebMCP } from 'webmcp-types';

export const FILL_PAYMENT_FORM_TOOL_NAME = 'fill_payment_form';

const ACCOUNT_TYPES = SELECTOR_OPTIONS.map(({ id }) => id);

export interface AchFillData {
    selectedAccountType?: string;
    ownerName?: string;
    routingNumber?: string;
    accountNumber?: string;
}

interface FillAchFormToolProps {
    hasHolderName: boolean;
    fill: (data: AchFillData) => void;
}

/**
 * WebMCP tool that fills in the ACH bank account form. Only the fields passed by the agent are changed.
 */
export const createFillAchFormTool = ({ hasHolderName, fill }: FillAchFormToolProps): WebMCP.ModelContextTool => {
    const fields: (keyof AchFillData)[] = ['selectedAccountType', ...(hasHolderName ? ['ownerName' as const] : []), 'routingNumber', 'accountNumber'];

    return {
        name: FILL_PAYMENT_FORM_TOOL_NAME,
        title: 'Fill payment form',
        description: 'Fill in the ACH bank account payment form. Only the fields that are provided are changed.',
        inputSchema: {
            type: 'object',
            properties: {
                selectedAccountType: { type: 'string', enum: ACCOUNT_TYPES, description: 'Type of the bank account.' },
                ...(hasHolderName && { ownerName: { type: 'string', description: 'Full name of the bank account holder.' } }),
                routingNumber: { type: 'string', pattern: '^\\d{9}$', description: '9-digit ABA routing number of the bank.' },
                accountNumber: {
                    type: 'string',
                    pattern: '^\\d{4,17}$',
                    description: 'Bank account number (4 to 17 digits). Also fills in the account number verification field.'
                }
            }
        },
        annotations: { readOnlyHint: false, consequentialHint: false, untrustedContentHint: false },
        execute: input => {
            const data: AchFillData = fields.reduce((acc, field) => (typeof input[field] === 'string' ? { ...acc, [field]: input[field] } : acc), {});

            if (data.selectedAccountType && !ACCOUNT_TYPES.includes(data.selectedAccountType)) {
                throw new AdyenCheckoutError('ERROR', `selectedAccountType must be one of: ${ACCOUNT_TYPES.join(', ')}.`);
            }

            fill(data);
            return `Filled in: ${Object.keys(data).join(', ') || 'no fields'}.`;
        }
    };
};
