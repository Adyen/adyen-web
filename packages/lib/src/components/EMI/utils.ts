import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import { ErrorEventCode } from '../../core/Analytics/events/AnalyticsErrorEvent';
import { getLocalisedPercentageFromBasisPoints } from '../../utils/percentage-util';
import { TxVariants } from '../tx-variants';
import { EMI_PLANS_ERROR_PREFIX, EMI_VALIDATION_STATUS, PLAN_TAGS } from './constants';
import type Language from '../../language/Language';
import type { TagProps } from '../internal/Tag/types';
import type {
    EmiCardData,
    EmiIssuer,
    EmiIssuerInstallment,
    EmiPlan,
    EmiPlanPayload,
    EmiPlanTypeKey,
    EmiSessionsPlanPayload,
    EmiValidatePaymentMethod,
    EmiValidateResponse
} from './types';

export const buildEmiPlanPayload = (issuer: EmiIssuer, plan: EmiPlan, emiToken?: string): EmiPlanPayload | EmiSessionsPlanPayload => {
    if (emiToken && plan.planId) return { token: emiToken, planId: plan.planId };

    const appliedOfferIds = plan.offers?.map(offer => offer.offerId);

    return {
        tenureMonths: plan.tenureMonths,
        issuerCode: issuer.issuerCode,
        fundingSource: issuer.fundingSource,
        planType: plan.type,
        interestRateBps: plan.interestRateBps,
        ...(appliedOfferIds?.length && { appliedOfferIds })
    };
};

export const buildEmiIssuerInstallment = (issuer: EmiIssuer, plan: EmiPlan): EmiIssuerInstallment => ({
    issuerCode: issuer.issuerCode,
    tenureMonths: plan.tenureMonths,
    planType: plan.type,
    appliedOfferIds: plan.offers?.map(offer => offer.offerId) ?? [],
    fundingSource: issuer.fundingSource
});

export const buildEmiValidatePaymentMethod = (cardData?: EmiCardData): EmiValidatePaymentMethod | null => {
    const { encryptedCardNumber, encryptedExpiryMonth, encryptedExpiryYear, holderName } = cardData ?? {};
    if (!encryptedCardNumber || !encryptedExpiryMonth || !encryptedExpiryYear) return null;

    return {
        type: TxVariants.scheme,
        encryptedCardNumber,
        encryptedExpiryMonth,
        encryptedExpiryYear,
        ...(holderName?.trim() && { holderName })
    };
};

export const isEmiValidateResponse = (response: unknown): response is EmiValidateResponse => {
    if (!response || typeof response !== 'object') return false;

    const { status, offers } = response as Partial<EmiValidateResponse>;
    const isKnownStatus = status === EMI_VALIDATION_STATUS.ELIGIBLE || status === EMI_VALIDATION_STATUS.INELIGIBLE;

    return isKnownStatus && (offers === undefined || Array.isArray(offers));
};

export const isEmiValidationIneligible = ({ status, offers }: EmiValidateResponse): boolean =>
    status === EMI_VALIDATION_STATUS.INELIGIBLE || !!offers?.some(offer => offer?.status === EMI_VALIDATION_STATUS.INELIGIBLE);

export const isValidIssuer = (issuer: unknown): issuer is EmiIssuer => {
    if (!issuer || typeof issuer !== 'object') return false;

    const { issuerCode, availablePlanTypes, plans } = issuer as Partial<EmiIssuer>;
    if (typeof issuerCode !== 'string' || !Array.isArray(availablePlanTypes)) return false;
    if (!Array.isArray(plans) || !plans.length) return false;

    return plans.every(plan => !!plan?.transactionAmounts && !!plan.processingAmounts);
};

export const areValidIssuers = (issuers: unknown): issuers is EmiIssuer[] => Array.isArray(issuers) && issuers.every(isValidIssuer);

export const getPlanTags = (types: EmiPlanTypeKey[], i18n: Language): TagProps[] | undefined => {
    const tags = PLAN_TAGS.filter(({ type }) => types.includes(type)).map(({ translationKey, variant }) => ({
        label: i18n.get(translationKey),
        variant
    }));

    return tags.length ? tags : undefined;
};

export const formatInterestRate = (interestRateBps: number, i18n: Language): string =>
    `${getLocalisedPercentageFromBasisPoints(interestRateBps, i18n.locale)} ${i18n.get('emi.perAnnum')}`;

export const getPlanLabel = (plan: EmiPlan, i18n: Language): string => {
    const { monthlyPayableAmount } = plan.transactionAmounts;
    const tenure = i18n.get('installmentOptionMonths', { values: { times: String(plan.tenureMonths) } });
    const label = `${i18n.amount(monthlyPayableAmount.value, monthlyPayableAmount.currency)} x ${tenure}`;

    if (plan.type === 'noCost') return label;

    return `${label} | @${formatInterestRate(plan.interestRateBps, i18n)}`;
};

export const getSelectionAnnouncement = (plan: EmiPlan, i18n: Language): string => {
    const { authorizationAmount, totalPayableAmount } = plan.transactionAmounts;
    const reservedAmount = i18n.amount(authorizationAmount.value, authorizationAmount.currency);
    const totalAmount = i18n.amount(totalPayableAmount.value, totalPayableAmount.currency);

    return `${getPlanLabel(plan, i18n)}. ${i18n.get('emi.amountReservedOnCard')}: ${reservedAmount}. ${i18n.get('emi.totalAmountOverTime')}: ${totalAmount}`;
};

interface EmiPlansErrorCause {
    title?: string;
    status?: number;
    message?: string;
}

const getEmiPlansErrorCause = (error: unknown): EmiPlansErrorCause => {
    if (!(error instanceof AdyenCheckoutError)) return {};
    return error.options.cause ?? {};
};

const getEmiPlansErrorDetail = ({ status, title, message }: EmiPlansErrorCause): string => {
    if (!status) return message ? `: ${message}` : '';

    const statusDetail = ` (${status})`;
    return title ? `${statusDetail}: ${title}` : statusDetail;
};

export const getEmiPlansError = (error: unknown): { code: ErrorEventCode; message: string } => ({
    code: ErrorEventCode.EMI_PLANS_FETCH_FAILED,
    message: `${EMI_PLANS_ERROR_PREFIX}${getEmiPlansErrorDetail(getEmiPlansErrorCause(error))}`
});
