/**
 * Copied from packages/lib/src/components/EMI/stories/mocks.ts. The e2e package must not import library
 * source, so keep this copy in sync by hand when the plans contract changes.
 */

type Amount = { value: number; currency: string };

type EmiPlanMock = {
    type: string;
    tenureMonths: number;
    interestRateBps: number;
    transactionAmounts: {
        authorizationAmount: Amount;
        monthlyPayableAmount: Amount;
        totalPayableAmount: Amount;
        totalInterestAmount: Amount;
        totalInstantDiscountAmount?: Amount;
        interestDiscountAmount?: Amount;
        additionalDiscountAmount?: Amount;
    };
    processingAmounts?: {
        totalAmount: Amount;
        feeAmount: Amount;
        taxAmount: Amount;
        maxAmount?: Amount;
        type: string;
        message: string;
    };
    offers?: { offerId: string }[];
    planId: string;
};

type EmiIssuerMock = {
    issuerName: string;
    issuerCode: string;
    fundingSource: string;
    availablePlanTypes: string[];
    bestOffer?: Amount;
    termsAndConditionsUrl?: string;
    plans: EmiPlanMock[];
};

type EmiPlansResponseMock = { emiToken: string; issuers: EmiIssuerMock[] };

type EmiPlansErrorResponseMock = {
    type: string;
    errorCode: string;
    title: string;
    requestId: string;
    status: number;
};

const processingAmounts: EmiPlanMock['processingAmounts'] = {
    totalAmount: { value: 35282, currency: 'INR' },
    feeAmount: { value: 29900, currency: 'INR' },
    taxAmount: { value: 5382, currency: 'INR' },
    type: 'absolute',
    message: '299 + GST is Applicable'
};

const percentageProcessingAmounts: EmiPlanMock['processingAmounts'] = {
    totalAmount: { value: 35282, currency: 'INR' },
    feeAmount: { value: 29900, currency: 'INR' },
    taxAmount: { value: 5382, currency: 'INR' },
    maxAmount: { value: 29900, currency: 'INR' },
    type: 'percentage',
    message: '2.99% or 299 (whichever is lower) +GST'
};

// No sessionData: the SDK would store it, and the following /payments call would send it
const emiPlansResponseMock: EmiPlansResponseMock = {
    emiToken: 'e2e-emi-plans-token',
    issuers: [
        {
            issuerName: 'HDFC Bank',
            issuerCode: 'HDFC',
            fundingSource: 'credit',
            availablePlanTypes: ['noCost', 'standard'],
            bestOffer: { value: 1958255, currency: 'INR' },
            termsAndConditionsUrl: 'https://www.hdfc.bank.in/easyemi/credit-card',
            plans: [
                {
                    type: 'noCost',
                    tenureMonths: 3,
                    interestRateBps: 1800,
                    planId: '0-0',
                    transactionAmounts: {
                        authorizationAmount: { value: 13541645, currency: 'INR' },
                        totalPayableAmount: { value: 13949910, currency: 'INR' },
                        monthlyPayableAmount: { value: 4649970, currency: 'INR' },
                        totalInterestAmount: { value: 408265, currency: 'INR' },
                        totalInstantDiscountAmount: { value: 1958255, currency: 'INR' },
                        interestDiscountAmount: { value: 408265, currency: 'INR' },
                        additionalDiscountAmount: { value: 1549990, currency: 'INR' }
                    },
                    processingAmounts,
                    offers: [{ offerId: 'offer-hdfc-cashback' }, { offerId: 'offer-hdfc-nocost' }]
                },
                {
                    type: 'standard',
                    tenureMonths: 6,
                    interestRateBps: 1550,
                    planId: '0-1',
                    transactionAmounts: {
                        authorizationAmount: { value: 15499900, currency: 'INR' },
                        monthlyPayableAmount: { value: 2816650, currency: 'INR' },
                        totalPayableAmount: { value: 16899900, currency: 'INR' },
                        totalInterestAmount: { value: 1400000, currency: 'INR' }
                    },
                    processingAmounts
                }
            ]
        },
        {
            issuerName: 'ICICI Bank',
            issuerCode: 'ICICI',
            fundingSource: 'credit',
            availablePlanTypes: ['lowCost', 'standard'],
            bestOffer: { value: 210050, currency: 'INR' },
            termsAndConditionsUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/emi-products/instant-emi/terms-and-condition',
            plans: [
                {
                    type: 'lowCost',
                    tenureMonths: 3,
                    interestRateBps: 750,
                    planId: '1-0',
                    transactionAmounts: {
                        authorizationAmount: { value: 15079800, currency: 'INR' },
                        monthlyPayableAmount: { value: 5236650, currency: 'INR' },
                        totalPayableAmount: { value: 15709950, currency: 'INR' },
                        totalInterestAmount: { value: 420100, currency: 'INR' },
                        totalInstantDiscountAmount: { value: 210050, currency: 'INR' },
                        interestDiscountAmount: { value: 150000, currency: 'INR' }
                    },
                    processingAmounts: percentageProcessingAmounts,
                    offers: [{ offerId: 'offer-icici-lowcost' }]
                },
                {
                    type: 'standard',
                    tenureMonths: 9,
                    interestRateBps: 1599,
                    planId: '1-1',
                    transactionAmounts: {
                        authorizationAmount: { value: 15499900, currency: 'INR' },
                        monthlyPayableAmount: { value: 1933322, currency: 'INR' },
                        totalPayableAmount: { value: 17399900, currency: 'INR' },
                        totalInterestAmount: { value: 1900000, currency: 'INR' }
                    },
                    processingAmounts: percentageProcessingAmounts
                }
            ]
        },
        {
            issuerName: 'Axis Bank',
            issuerCode: 'AXIS',
            fundingSource: 'credit',
            availablePlanTypes: ['standard'],
            plans: [
                {
                    type: 'standard',
                    tenureMonths: 3,
                    interestRateBps: 1550,
                    planId: '2-0',
                    transactionAmounts: {
                        authorizationAmount: { value: 15499900, currency: 'INR' },
                        monthlyPayableAmount: { value: 5410233, currency: 'INR' },
                        totalPayableAmount: { value: 16230700, currency: 'INR' },
                        totalInterestAmount: { value: 730800, currency: 'INR' }
                    },
                    processingAmounts,
                    offers: []
                }
            ]
        },
        {
            issuerName: 'Kotak Mahindra Bank',
            issuerCode: 'KOTAK',
            fundingSource: 'credit',
            availablePlanTypes: ['standard'],
            plans: [
                {
                    type: 'standard',
                    tenureMonths: 12,
                    interestRateBps: 1200,
                    planId: '3-0',
                    transactionAmounts: {
                        authorizationAmount: { value: 15499900, currency: 'INR' },
                        monthlyPayableAmount: { value: 1450000, currency: 'INR' },
                        totalPayableAmount: { value: 17400000, currency: 'INR' },
                        totalInterestAmount: { value: 1900100, currency: 'INR' }
                    },
                    processingAmounts
                }
            ]
        }
    ]
};

// Problem-details shape, which is what sessions/{id}/emi/plans answers on failure
const emiPlansErrorResponseMock: EmiPlansErrorResponseMock = {
    type: 'https://docs.adyen.com/errors/internal',
    errorCode: '00_500',
    title: 'An internal error happened',
    requestId: 'e2e-emi-plans-error',
    status: 500
};

export { emiPlansResponseMock, emiPlansErrorResponseMock };
