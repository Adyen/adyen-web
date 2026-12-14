import type { UIElementProps } from '../internal/UIElement/types';
import type CardElement from '../Card';
import type { CardConfiguration } from '../Card/types';
import type { PaymentAmount, PaymentData, RawPaymentMethod } from '../../types/global-types';
import type { UiTarget } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { TxVariants } from '../tx-variants';
import type { EMI_VALIDATION_STATUS } from './constants';

export enum EMISupportedPaymentMethod {
    CARD = TxVariants.card
}

export interface EMISupportedPaymentMethodElements {
    [EMISupportedPaymentMethod.CARD]: CardElement;
}

export type EMISupportedPaymentMethodElement = EMISupportedPaymentMethodElements[EMISupportedPaymentMethod];

export interface SupportedPaymentMethod {
    type: string;
    name?: string;
    brands?: string[];
}

export type EmiPlanTypeKey = 'standard' | 'noCost' | 'lowCost';

export type EmiIssuerFundingSource = 'credit' | 'debit';

export interface EmiTransactionAmounts {
    authorizationAmount: PaymentAmount;
    totalPayableAmount: PaymentAmount;
    monthlyPayableAmount: PaymentAmount;
    totalInterestAmount: PaymentAmount;
    totalInstantDiscountAmount?: PaymentAmount;
    interestDiscountAmount?: PaymentAmount;
    additionalDiscountAmount?: PaymentAmount;
}

export interface EmiProcessingAmounts {
    totalAmount: PaymentAmount;
    feeAmount: PaymentAmount;
    taxAmount: PaymentAmount;
    maxAmount?: PaymentAmount;
    type: string;
    message: string;
}

export interface EmiOffer {
    offerId: string;
}

export interface EmiPlan {
    type: EmiPlanTypeKey;
    tenureMonths: number;
    /** Basis points. 1599 = 15.99% p.a. */
    interestRateBps: number;
    transactionAmounts: EmiTransactionAmounts;
    processingAmounts: EmiProcessingAmounts;
    offers?: EmiOffer[];
    planId?: string;
}

export interface EmiIssuer {
    issuerName: string;
    issuerCode: string;
    fundingSource: EmiIssuerFundingSource;
    availablePlanTypes: EmiPlanTypeKey[];
    bestOffer?: PaymentAmount;
    termsAndConditionsUrl?: string;
    plans: EmiPlan[];
}

export interface EmiPlansResponse {
    issuers: EmiIssuer[];
}

export interface EmiSelection {
    issuer: EmiIssuer;
    plan: EmiPlan;
}

export type EmiSelectTarget = UiTarget.emiProvider | UiTarget.emiPlan;

export interface EmiPlanPayload {
    tenureMonths: number;
    issuerCode: string;
    fundingSource: EmiIssuerFundingSource;
    planType: EmiPlanTypeKey;
    interestRateBps: number;
    appliedOfferIds?: string[];
}

export interface EmiSessionsPlanPayload {
    token: string;
    planId: string;
}

export interface EMIPaymentData extends PaymentData {
    emiPlan?: EmiPlanPayload | EmiSessionsPlanPayload;
}

export type EmiValidationStatus = (typeof EMI_VALIDATION_STATUS)[keyof typeof EMI_VALIDATION_STATUS];

/** The plan part of the /emi/validate request. The backend rejects unknown fields, so it carries these and nothing else */
export interface EmiIssuerInstallment {
    issuerCode: string;
    tenureMonths: number;
    planType: EmiPlanTypeKey;
    appliedOfferIds: string[];
    fundingSource: EmiIssuerFundingSource;
}

/** The card part of the /emi/validate request. The backend rejects unknown fields, so it carries these and nothing else */
export interface EmiValidatePaymentMethod {
    type: `${TxVariants.scheme}`;
    encryptedCardNumber: string;
    encryptedExpiryMonth: string;
    encryptedExpiryYear: string;
    holderName?: string;
}

/** The encrypted card fields the /emi/validate request is built from */
export interface EmiCardData {
    encryptedCardNumber?: string;
    encryptedExpiryMonth?: string;
    encryptedExpiryYear?: string;
    holderName?: string;
}

export interface EmiValidateOffer {
    offerId: string;
    status: EmiValidationStatus;
}

export interface EmiValidateResponse {
    status: EmiValidationStatus;
    offers?: EmiValidateOffer[];
}

type EMICardOverrides = 'showPayButton' | '_disableClickToPay' | 'fundingSource' | 'disclaimerMessage' | 'onEnterKeyPressed' | 'onChange';

export interface EMIConfiguration extends UIElementProps {
    issuers?: EmiIssuer[];
    supportedPaymentMethodsConfiguration?: {
        card?: Partial<Omit<CardConfiguration, EMICardOverrides>>;
    };
}

export interface EmiPaymentMethodEntry extends Partial<RawPaymentMethod> {
    supportedPaymentMethods?: SupportedPaymentMethod[];
}
