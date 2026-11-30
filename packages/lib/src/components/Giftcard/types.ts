import { FunctionComponent } from 'preact';
import { GiftcardFieldsProps } from './components/types';
import { UIElementProps } from '../internal/UIElement/types';
import { Order, OrderUpdatedData, PaymentAmount, PaymentData } from '../../types/global-types';
import type { BrandConfiguration } from '../internal/SecuredFields/lib/types';
import type { Placeholders } from './components/types';

/** @group Payment methods @category Giftcard */
export interface GiftCardBrandConfiguration extends BrandConfiguration {
    /**
     * Placeholders for this gift card brand. Keys not set here fall back to the top-level `placeholders`.
     */
    placeholders?: Placeholders;
}

/** @group Payment methods @category Giftcard */
export type GiftCardBrandsConfiguration = Record<string, GiftCardBrandConfiguration>;

/** @group Payment methods @category Giftcard */
export interface GiftCardElementData {
    paymentMethod: {
        type: 'giftcard';
        brand: string;
        encryptedCardNumber: string;
        encryptedSecurityCode: string;
    };
}

/** @group Payment methods @category Giftcard */
export type balanceCheckResponseType = {
    sessionData?: string;
    pspReference?: string;
    resultCode?: string;
    balance?: PaymentAmount;
    transactionLimit?: PaymentAmount;
};

/** @group Payment methods @category Giftcard */
export type onBalanceCheckCallbackType = (
    resolve: (res: balanceCheckResponseType) => void,
    reject: (error: Error) => void,
    data: GiftCardElementData
) => Promise<void>;

/** @group Payment methods @category Giftcard */
export type onOrderUpdatedCallbackType = (data: OrderUpdatedData) => void;

/** @group Payment methods @category Giftcard */
export type onRequiringConfirmationCallbackType = (resolve: () => void, reject: (error: Error) => void) => Promise<void>;

/** @group Payment methods @category Giftcard */
export type onOrderRequestCallbackType = (resolve: (order: Order) => void, reject: (error: Error) => void, data: PaymentData) => Promise<void>;

// TODO: Fix these types
/** @group Payment methods @category Giftcard */
export interface GiftCardConfiguration extends UIElementProps {
    pinRequired?: boolean;
    expiryDateRequired?: boolean;
    brandsConfiguration?: GiftCardBrandsConfiguration;
    /**
     * Placeholders for the gift card fields. Used for every brand, unless a brand sets its own in `brandsConfiguration`.
     */
    placeholders?: Placeholders;
    brand?: string;
    onOrderUpdated?: onOrderUpdatedCallbackType;
    onBalanceCheck?: onBalanceCheckCallbackType;
    onOrderRequest?: onOrderRequestCallbackType;

    onRequiringConfirmation?: onRequiringConfirmationCallbackType;

    /**
     * @internal
     */
    fieldsLayoutComponent?: FunctionComponent<GiftcardFieldsProps>;
}

/**
 * Unified error interface that matches useForm error structure for gift cards
 * @group Payment methods
 * @category Giftcard
 */
export interface GiftCardValidationError {
    isValid: boolean;
    errorMessage: string;
    errorI18n?: string;
    error?: string; // Original error code
}

/**
 * Errors synthesized client-side from a successful (2xx) balance check response.
 * These are rendered inline, next to the gift card number field.
 * @group Payment methods
 * @category Giftcard
 */
export const BALANCE_CHECK_ERRORS = ['no-balance', 'card-error', 'currency-error'] as const;

/** @group Payment methods @category Giftcard */
export type KnownBalanceCheckError = (typeof BALANCE_CHECK_ERRORS)[number];

/**
 * `unknown-error` covers everything we cannot attribute to the card itself
 * (5xx, network, CORS, timeout, a merchant calling `reject()`) and is rendered
 * as a banner rather than an inline field error.
 * @group Payment methods
 * @category Giftcard
 */
export type GiftCardBalanceCheckErrorType = KnownBalanceCheckError | 'unknown-error';
