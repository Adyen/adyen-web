import AdyenCheckoutError, { NETWORK_ERROR } from '../../core/Errors/AdyenCheckoutError';
import { ErrorEventCode } from '../../core/Analytics/events/AnalyticsErrorEvent';
import { TagVariant } from '../internal/Tag/types';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import {
    buildEmiIssuerInstallment,
    buildEmiPlanPayload,
    buildEmiValidatePaymentMethod,
    isEmiValidateResponse,
    isEmiValidationIneligible,
    formatInterestRate,
    getEmiPlansError,
    getPlanLabel,
    getPlanTags,
    getSelectionAnnouncement,
    isValidIssuer,
    areValidIssuers
} from './utils';
import { EMI_PLANS_ERROR_PREFIX, EMI_VALIDATION_STATUS } from './constants';
import { emiPlansResponseMock } from './stories/mocks';
import type { EmiIssuer, EmiPlan, EmiPlanPayload } from './types';

const buildPlanPayload = (issuer: EmiIssuer, plan: EmiPlan) => buildEmiPlanPayload(issuer, plan) as EmiPlanPayload;

describe('buildEmiPlanPayload', () => {
    const [hdfc, icici] = emiPlansResponseMock.issuers;

    const [hdfcNoCost, hdfcStandard] = hdfc.plans;
    const [iciciLowCost, iciciStandard] = icici.plans;

    test('should build the payment request object of the selected plan', () => {
        expect(buildPlanPayload(hdfc, hdfcNoCost)).toEqual({
            tenureMonths: 3,
            issuerCode: 'HDFC',
            fundingSource: 'credit',
            planType: 'noCost',
            interestRateBps: 1800,
            appliedOfferIds: ['offer-hdfc-cashback', 'offer-hdfc-nocost']
        });
    });

    test('should echo every plan type as the response spells it', () => {
        expect(buildPlanPayload(hdfc, hdfcNoCost).planType).toBe(hdfcNoCost.type);
        expect(buildPlanPayload(hdfc, hdfcStandard).planType).toBe(hdfcStandard.type);
        expect(buildPlanPayload(icici, iciciLowCost).planType).toBe(iciciLowCost.type);
    });

    test('should echo the funding source of the issuer as the response spells it', () => {
        expect(buildPlanPayload(hdfc, hdfcNoCost).fundingSource).toBe(hdfc.fundingSource);
        expect(buildPlanPayload({ ...hdfc, fundingSource: 'debit' }, hdfcNoCost).fundingSource).toBe('debit');
    });

    test('should send the issuer code, not the name the provider row displays', () => {
        const payload = buildPlanPayload(hdfc, hdfcNoCost);

        expect(payload.issuerCode).toBe(hdfc.issuerCode);
        expect(payload.issuerCode).not.toBe(hdfc.issuerName);
        expect(payload).not.toHaveProperty('issuerName');
    });

    test('should echo the tenure and the rate of the selected plan', () => {
        expect(buildPlanPayload(icici, iciciStandard)).toEqual(
            expect.objectContaining({ tenureMonths: iciciStandard.tenureMonths, interestRateBps: iciciStandard.interestRateBps })
        );
    });

    test('should send the tenure and the rate as JSON numbers', () => {
        const payload = JSON.parse(JSON.stringify(buildPlanPayload(hdfc, hdfcNoCost)));

        expect(typeof payload.tenureMonths).toBe('number');
        expect(typeof payload.interestRateBps).toBe('number');
    });

    test('should apply every offer of a plan carrying several, in the order the response lists them', () => {
        expect(hdfcNoCost.offers).toHaveLength(2);
        expect(buildPlanPayload(hdfc, hdfcNoCost).appliedOfferIds).toEqual(hdfcNoCost.offers?.map(offer => offer.offerId));
    });

    test('should apply the only offer of a plan carrying one', () => {
        expect(buildPlanPayload(icici, iciciLowCost).appliedOfferIds).toEqual(['offer-icici-lowcost']);
    });

    test('should omit the offer ids, rather than send an empty list, for a plan with an empty offers array', () => {
        const payload = buildPlanPayload(hdfc, { ...hdfcStandard, offers: [] });

        expect(payload).not.toHaveProperty('appliedOfferIds');
        expect(JSON.stringify(payload)).not.toContain('appliedOfferIds');
    });

    test('should omit the offer ids for a plan carrying no offers field at all', () => {
        expect(hdfcStandard).not.toHaveProperty('offers');
        expect(buildPlanPayload(hdfc, hdfcStandard)).not.toHaveProperty('appliedOfferIds');
    });

    test('should send only the plans token and the plan id when a token is given', () => {
        expect(buildEmiPlanPayload(hdfc, hdfcNoCost, 'test-emi-token')).toEqual({ token: 'test-emi-token', planId: hdfcNoCost.planId });
    });

    test('should build the full plan payload when the token is empty', () => {
        expect(buildEmiPlanPayload(hdfc, hdfcNoCost, '')).toEqual(buildPlanPayload(hdfc, hdfcNoCost));
    });

    test('should never send a token without a plan id', () => {
        const planWithoutId: EmiPlan = { ...hdfcStandard, planId: undefined };

        expect(buildEmiPlanPayload(hdfc, planWithoutId, 'test-emi-token')).not.toHaveProperty('token');
    });

    test('should carry nothing beyond the fields the payment request defines', () => {
        expect(Object.keys(buildPlanPayload(hdfc, hdfcNoCost)).sort()).toEqual([
            'appliedOfferIds',
            'fundingSource',
            'interestRateBps',
            'issuerCode',
            'planType',
            'tenureMonths'
        ]);
    });

    test('should build a complete payload for every plan of the fixture', () => {
        const payloads = emiPlansResponseMock.issuers.flatMap((issuer: EmiIssuer) =>
            issuer.plans.map((plan: EmiPlan) => buildPlanPayload(issuer, plan))
        );

        payloads.forEach(payload => {
            expect(payload.issuerCode).not.toHaveLength(0);
            expect(payload.tenureMonths).toBeGreaterThan(0);
            expect(payload.interestRateBps).toBeGreaterThan(0);
            expect(payload.fundingSource).toBe('credit');
            expect(['standard', 'lowCost', 'noCost']).toContain(payload.planType);
        });
    });
});

type ApiProblem = {
    type: string;
    title: string;
    status: number;
    errorCode: string;
    detail?: string;
    requestId?: string;
    invalidFields?: { name: string; value: string; message: string }[];
};

const apiError = (body: ApiProblem) => new AdyenCheckoutError(NETWORK_ERROR, 'Service is not available', { cause: body });

describe('getEmiPlansError', () => {
    describe('code', () => {
        test('should report every failure as a failed fetch', () => {
            const errors = [
                apiError({ type: 'https://docs.adyen.com/errors/forbidden', errorCode: '00_403', title: 'Forbidden', status: 403 }),
                new AdyenCheckoutError(NETWORK_ERROR, 'Request timed out'),
                new TypeError('Failed to fetch'),
                undefined
            ];

            errors.forEach(error => expect(getEmiPlansError(error).code).toBe(ErrorEventCode.EMI_PLANS_FETCH_FAILED));
        });
    });

    describe('message', () => {
        test('should not print undefined when the backend answer has a status but no title', () => {
            const error = new AdyenCheckoutError(NETWORK_ERROR, 'Service is not available', { cause: { status: 500 } });

            expect(getEmiPlansError(error).message).toBe(`${EMI_PLANS_ERROR_PREFIX} (500)`);
        });

        test('should name the endpoint and forward the status and title of the backend answer', () => {
            const error = apiError({
                type: 'https://docs.adyen.com/errors/internal',
                errorCode: '00_500',
                title: 'An internal error happened',
                requestId: 'fc7551d2e5e15a8fbb9092a4cd8a7edc',
                status: 500
            });

            expect(getEmiPlansError(error).message).toBe(`${EMI_PLANS_ERROR_PREFIX} (500): An internal error happened`);
        });

        test('should forward the title of the backend answer', () => {
            const error = apiError({
                type: 'https://docs.adyen.com/errors/unprocessable-entity',
                errorCode: '999_422_001',
                title: 'Missing or invalid input fields',
                detail: '',
                requestId: '2918b6b202e24fd91e0689b804e74ee4',
                status: 422,
                invalidFields: [{ name: 'emiToken', value: '***REDACTED***', message: 'EMI token cannot be decoded.' }]
            });

            expect(getEmiPlansError(error).message).toBe(`${EMI_PLANS_ERROR_PREFIX} (422): Missing or invalid input fields`);
        });

        test('should forward neither the request id nor a field value, which can echo the token', () => {
            const error = apiError({
                type: 'https://docs.adyen.com/errors/bad-request',
                errorCode: '00_400',
                title: 'Bad request',
                requestId: '0dc47c14a735c3d66997fbaf0cbe031c',
                status: 400,
                invalidFields: [{ name: 'emiToken', value: 'Ab02b4c0!secret-token', message: 'Input value violates constraint value 1000' }]
            });

            expect(getEmiPlansError(error).message).toBe(`${EMI_PLANS_ERROR_PREFIX} (400): Bad request`);
        });

        test.each<[string, Error | DOMException, string]>([
            ['a timeout', new DOMException('signal timed out', 'TimeoutError'), `${EMI_PLANS_ERROR_PREFIX}: signal timed out`],
            ['a network failure', new TypeError('Failed to fetch'), `${EMI_PLANS_ERROR_PREFIX}: Failed to fetch`]
        ])('should forward the message of the error behind %s', (_case, cause, message) => {
            expect(getEmiPlansError(new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', { cause })).message).toBe(message);
        });

        test('should prefer the formatted backend answer over the message of the cause', () => {
            const cause = Object.assign(new Error('Service is not available'), { status: 503, title: 'Service unavailable' });

            expect(getEmiPlansError(new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', { cause })).message).toBe(
                `${EMI_PLANS_ERROR_PREFIX} (503): Service unavailable`
            );
        });

        test('should name only the endpoint for a network error without a cause, whose message can carry the request URL', () => {
            const error = new AdyenCheckoutError(NETWORK_ERROR, 'Call to https://test/v1/sessions/CS123/emi/plans?clientKey=test_clientkey failed');

            expect(getEmiPlansError(error).message).toBe(EMI_PLANS_ERROR_PREFIX);
        });

        test('should name only the endpoint when there is no error at all', () => {
            expect(getEmiPlansError(undefined).message).toBe(EMI_PLANS_ERROR_PREFIX);
        });
    });
});

describe('isValidIssuer', () => {
    const [issuer] = emiPlansResponseMock.issuers;
    const [plan] = issuer.plans;

    test('should accept an issuer of the /emi/plans response', () => {
        expect(isValidIssuer(issuer)).toBe(true);
    });

    test.each<[string, unknown]>([
        ['null', null],
        ['a string', 'HDFC'],
        ['an empty object', {}],
        ['an issuer without issuerCode', { ...issuer, issuerCode: undefined }],
        ['an issuer without availablePlanTypes', { ...issuer, availablePlanTypes: undefined }],
        ['an issuer without plans', { ...issuer, plans: [] }],
        ['a plan without transactionAmounts', { ...issuer, plans: [{ ...plan, transactionAmounts: undefined }] }],
        ['a plan without processingAmounts', { ...issuer, plans: [{ ...plan, processingAmounts: undefined }] }]
    ])('should reject %s', (_case, candidate) => {
        expect(isValidIssuer(candidate)).toBe(false);
    });
});

describe('areValidIssuers', () => {
    const [hdfc, icici] = emiPlansResponseMock.issuers;

    test('should accept a list of valid issuers', () => {
        expect(areValidIssuers([hdfc, icici])).toBe(true);
    });

    test('should accept an empty list, which is left to the no-plans handling', () => {
        expect(areValidIssuers([])).toBe(true);
    });

    test.each<[string, unknown]>([
        ['a list with one malformed issuer', [hdfc, { ...icici, plans: [] }]],
        ['something that is not a list', { issuers: [hdfc] }]
    ])('should reject %s', (_case, candidate) => {
        expect(areValidIssuers(candidate)).toBe(false);
    });
});

describe('getPlanTags', () => {
    const { i18n } = setupCoreMock().modules;

    test('should return the tags of the given plan types, in the order the SDK defines', () => {
        expect(getPlanTags(['lowCost', 'standard', 'noCost'], i18n)).toEqual([
            { label: 'No cost', variant: TagVariant.SUCCESS },
            { label: 'Low cost', variant: TagVariant.INFO }
        ]);
    });

    test('should return nothing for plan types without a tag', () => {
        expect(getPlanTags(['standard'], i18n)).toBeUndefined();
    });
});

describe('formatInterestRate', () => {
    test('should format basis points as a yearly percentage', () => {
        const { i18n } = setupCoreMock().modules;

        expect(formatInterestRate(1599, i18n)).toBe('15.99% p.a');
    });
});

describe('getPlanLabel', () => {
    const { i18n } = setupCoreMock().modules;
    const [hdfcNoCost, hdfcStandard] = emiPlansResponseMock.issuers[0].plans;

    test('should label a no cost plan by its monthly amount and tenure only', () => {
        expect(getPlanLabel(hdfcNoCost, i18n)).toBe('₹46,499.70 x 3 months');
    });

    test('should add the yearly interest rate to the label of a plan that charges interest', () => {
        expect(getPlanLabel(hdfcStandard, i18n)).toBe('₹28,166.50 x 6 months | @15.5% p.a');
    });
});

describe('getSelectionAnnouncement', () => {
    const { i18n } = setupCoreMock().modules;
    const [hdfcNoCost] = emiPlansResponseMock.issuers[0].plans;

    test('should announce the plan with the amount reserved on the card and the total paid over time', () => {
        expect(getSelectionAnnouncement(hdfcNoCost, i18n)).toBe(
            '₹46,499.70 x 3 months. Amount reserved on card: ₹135,416.45. Total amount to be paid over time: ₹139,499.10'
        );
    });
});

describe('buildEmiIssuerInstallment', () => {
    const [hdfc] = emiPlansResponseMock.issuers;
    const [hdfcNoCost, hdfcStandard] = hdfc.plans;

    test('should build exactly the documented fields, with every offer of the plan', () => {
        const issuerInstallment = buildEmiIssuerInstallment(hdfc, hdfcNoCost);

        expect(issuerInstallment).toEqual({
            issuerCode: 'HDFC',
            tenureMonths: 3,
            planType: 'noCost',
            appliedOfferIds: ['offer-hdfc-cashback', 'offer-hdfc-nocost'],
            fundingSource: 'credit'
        });
        expect(Object.keys(issuerInstallment)).toEqual(['issuerCode', 'tenureMonths', 'planType', 'appliedOfferIds', 'fundingSource']);
    });

    test('should send empty applied offers when the plan has no offers', () => {
        expect(buildEmiIssuerInstallment(hdfc, hdfcStandard).appliedOfferIds).toEqual([]);
    });

    test('should take the plan type from the plan type field', () => {
        expect(buildEmiIssuerInstallment(hdfc, hdfcStandard).planType).toBe(hdfcStandard.type);
    });

    test('should leave out the rate, the plan id and the issuer name', () => {
        const issuerInstallment = buildEmiIssuerInstallment(hdfc, hdfcNoCost);

        expect(issuerInstallment).not.toHaveProperty('interestRateBps');
        expect(issuerInstallment).not.toHaveProperty('planId');
        expect(issuerInstallment).not.toHaveProperty('issuerName');
    });
});

describe('buildEmiValidatePaymentMethod', () => {
    const cardData = {
        encryptedCardNumber: 'test-encrypted-number',
        encryptedExpiryMonth: 'test-encrypted-month',
        encryptedExpiryYear: 'test-encrypted-year'
    };

    test('should build exactly the documented fields from the encrypted card', () => {
        const paymentMethod = buildEmiValidatePaymentMethod({ ...cardData, holderName: 'J. Smith' });

        expect(paymentMethod).toEqual({ type: 'scheme', ...cardData, holderName: 'J. Smith' });
        expect(Object.keys(paymentMethod ?? {})).toEqual([
            'type',
            'encryptedCardNumber',
            'encryptedExpiryMonth',
            'encryptedExpiryYear',
            'holderName'
        ]);
    });

    test('should pick only the documented fields from the card data', () => {
        const paymentMethod = buildEmiValidatePaymentMethod({
            ...cardData,
            encryptedSecurityCode: 'test-encrypted-cvc',
            brand: 'visa'
        } as Parameters<typeof buildEmiValidatePaymentMethod>[0]);

        expect(paymentMethod).toEqual({ type: 'scheme', ...cardData });
    });

    test.each(['', '   ', undefined])('should leave the holder name out when it is %p', holderName => {
        expect(buildEmiValidatePaymentMethod({ ...cardData, holderName })).not.toHaveProperty('holderName');
    });

    test.each(['encryptedCardNumber', 'encryptedExpiryMonth', 'encryptedExpiryYear'])('should build nothing without %s', field => {
        expect(buildEmiValidatePaymentMethod({ ...cardData, [field]: undefined })).toBeNull();
    });

    test('should build nothing without card data', () => {
        expect(buildEmiValidatePaymentMethod(undefined)).toBeNull();
    });
});

describe('isEmiValidationIneligible', () => {
    test('should be false when the card and every offer are eligible', () => {
        expect(
            isEmiValidationIneligible({
                status: EMI_VALIDATION_STATUS.ELIGIBLE,
                offers: [{ offerId: 'offer-1', status: EMI_VALIDATION_STATUS.ELIGIBLE }]
            })
        ).toBe(false);
    });

    test('should be false when the card is eligible and the plan has no offers', () => {
        expect(isEmiValidationIneligible({ status: EMI_VALIDATION_STATUS.ELIGIBLE })).toBe(false);
    });

    test('should be true when the card is ineligible', () => {
        expect(isEmiValidationIneligible({ status: EMI_VALIDATION_STATUS.INELIGIBLE, offers: [] })).toBe(true);
    });

    test('should be true when the card is eligible but an offer is not', () => {
        expect(
            isEmiValidationIneligible({
                status: EMI_VALIDATION_STATUS.ELIGIBLE,
                offers: [
                    { offerId: 'offer-1', status: EMI_VALIDATION_STATUS.ELIGIBLE },
                    { offerId: 'offer-2', status: EMI_VALIDATION_STATUS.INELIGIBLE }
                ]
            })
        ).toBe(true);
    });
});

describe('isEmiValidateResponse', () => {
    test.each([
        { status: EMI_VALIDATION_STATUS.ELIGIBLE },
        { status: EMI_VALIDATION_STATUS.INELIGIBLE, offers: [] },
        {
            status: EMI_VALIDATION_STATUS.ELIGIBLE,
            offers: [{ offerId: 'offer-1', status: EMI_VALIDATION_STATUS.INELIGIBLE }],
            sessionData: 'test-session-data'
        }
    ])('should accept %p', response => {
        expect(isEmiValidateResponse(response)).toBe(true);
    });

    test.each([
        undefined,
        null,
        EMI_VALIDATION_STATUS.ELIGIBLE,
        {},
        { status: 'ERROR' },
        { status: 'eligible' },
        { status: EMI_VALIDATION_STATUS.ELIGIBLE, offers: {} }
    ])('should reject %p', response => {
        expect(isEmiValidateResponse(response)).toBe(false);
    });
});
