import { TxVariants } from '../tx-variants';
import { TagVariant } from '../internal/Tag/types';
import { EMISupportedPaymentMethod } from './types';
import type { EmiPlanTypeKey } from './types';

export const SUPPORTED_PAYMENT_METHODS: Record<string, EMISupportedPaymentMethod> = {
    [TxVariants.scheme]: EMISupportedPaymentMethod.CARD
};

export const PLAN_TAGS: { type: EmiPlanTypeKey; translationKey: string; variant: TagVariant }[] = [
    { type: 'noCost', translationKey: 'emi.noCost', variant: TagVariant.SUCCESS },
    { type: 'lowCost', translationKey: 'emi.lowCost', variant: TagVariant.INFO }
];

export const EMI_PLANS_TIMEOUT_MS = 10000;

export const EMI_NO_INSTALLMENT_PLANS = '949';

export const EMI_PLANS_ERROR_PREFIX = 'EMI: /emi/plans';

export const EMI_NO_INSTALLMENT_PLANS_MESSAGE = `${EMI_PLANS_ERROR_PREFIX}: No installment plans available`;

export const EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE = 'EMI: No valid supported payment methods available';

export const EMI_MISSING_PLANS_MESSAGE =
    'EMI: The issuers property is required when not using sessions and must be a non-empty issuers array of the /emi/plans response';

export const EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE =
    'EMI: The issuers property is not supported with sessions and will be ignored, the plans are fetched from the session';
