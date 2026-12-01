import { ADDRESS_SCHEMA } from '../Address/constants';
import type { AddressData, PersonalDetailsSchema } from '../../../types/global-types';
import type { WebMCP } from 'webmcp-types';

export const FILL_PAYMENT_FORM_TOOL_NAME = 'fill_payment_form';

export interface OpenInvoiceFillData {
    personalDetails?: PersonalDetailsSchema;
    billingAddress?: AddressData;
    deliveryAddress?: AddressData;
}

type OpenInvoiceFillFieldset = keyof OpenInvoiceFillData;

interface FillOpenInvoiceFormToolProps {
    /** Fieldsets the shopper can edit */
    fieldsets: OpenInvoiceFillFieldset[];
    personalDetailsFields: string[];
    allowedCountries: string[];
    fill: (data: OpenInvoiceFillData) => void;
}

const PERSONAL_DETAILS_PROPERTIES: Record<string, object> = {
    firstName: { type: 'string', description: 'First name of the shopper.' },
    lastName: { type: 'string', description: 'Last name of the shopper.' },
    dateOfBirth: { type: 'string', format: 'date', description: 'Date of birth of the shopper, as YYYY-MM-DD.' },
    shopperEmail: { type: 'string', format: 'email', description: 'Email address of the shopper.' },
    telephoneNumber: { type: 'string', description: 'Telephone number of the shopper.' }
};

const getAddressSchema = (description: string, allowedCountries: string[]): object => ({
    type: 'object',
    description,
    properties: {
        street: { type: 'string' },
        houseNumberOrName: { type: 'string' },
        postalCode: { type: 'string' },
        city: { type: 'string' },
        stateOrProvince: { type: 'string', description: 'State or province code, e.g. "CA" for California.' },
        country: { type: 'string', enum: allowedCountries, description: 'ISO 3166-1 alpha-2 country code.' }
    }
});

const pickStrings = (value: unknown, keys: readonly string[]): Record<string, string> | undefined => {
    if (!value || typeof value !== 'object') return undefined;
    const record = value as Record<string, unknown>;
    const picked = keys.reduce((acc, key) => (typeof record[key] === 'string' ? { ...acc, [key]: record[key] } : acc), {});
    return Object.keys(picked).length ? picked : undefined;
};

/**
 * WebMCP tool that fills in the personal details and addresses of an open invoice payment form (e.g. Affirm).
 * Only the fields passed by the agent are changed.
 */
export const createFillOpenInvoiceFormTool = ({
    fieldsets,
    personalDetailsFields,
    allowedCountries,
    fill
}: FillOpenInvoiceFormToolProps): WebMCP.ModelContextTool => {
    const fieldKeys: Record<OpenInvoiceFillFieldset, readonly string[]> = {
        personalDetails: personalDetailsFields,
        billingAddress: ADDRESS_SCHEMA,
        deliveryAddress: ADDRESS_SCHEMA
    };

    const schemas: Record<OpenInvoiceFillFieldset, object> = {
        personalDetails: {
            type: 'object',
            description: 'Personal details of the shopper.',
            properties: Object.fromEntries(
                personalDetailsFields.map(field => [field, PERSONAL_DETAILS_PROPERTIES[field]]).filter(([, schema]) => schema)
            )
        },
        billingAddress: getAddressSchema('Billing address of the shopper.', allowedCountries),
        deliveryAddress: getAddressSchema('Delivery address, only when it differs from the billing address.', allowedCountries)
    };

    return {
        name: FILL_PAYMENT_FORM_TOOL_NAME,
        title: 'Fill payment form',
        description: 'Fill in the personal details and addresses of the payment form. Only the fields that are provided are changed.',
        inputSchema: {
            type: 'object',
            properties: Object.fromEntries(fieldsets.map(fieldset => [fieldset, schemas[fieldset]]))
        },
        annotations: { readOnlyHint: false, consequentialHint: false, untrustedContentHint: false },
        execute: input => {
            const data: OpenInvoiceFillData = fieldsets.reduce((acc, fieldset) => {
                const fieldsetData = pickStrings(input[fieldset], fieldKeys[fieldset]);
                return fieldsetData ? { ...acc, [fieldset]: fieldsetData } : acc;
            }, {});

            fill(data);
            return `Filled in: ${Object.keys(data).join(', ') || 'no fields'}.`;
        }
    };
};
