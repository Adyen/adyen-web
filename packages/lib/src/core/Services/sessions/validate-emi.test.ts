import validateEmi from './validate-emi';
import Session from '../../CheckoutSession';
import { httpPost } from '../http';
import AdyenCheckoutError, { NETWORK_ERROR } from '../../Errors/AdyenCheckoutError';
import type { CheckoutSessionEmiValidateRequestData, CheckoutSessionEmiValidateResponse } from '../../CheckoutSession/types';

jest.mock('../http');

const httpPostMock = httpPost as jest.Mock;

const CLIENT_KEY = 'test_clientkey';
const LOADING_CONTEXT = 'https://test/';
const SESSION_ID = 'test-session-id';
const SESSION_DATA = 'test-session-data';

const requestData: CheckoutSessionEmiValidateRequestData = {
    paymentMethod: {
        type: 'scheme',
        encryptedCardNumber: 'test-encrypted-number',
        encryptedExpiryMonth: 'test-encrypted-month',
        encryptedExpiryYear: 'test-encrypted-year'
    },
    issuerInstallment: {
        issuerCode: 'HDFC',
        tenureMonths: 6,
        planType: 'standard',
        appliedOfferIds: [],
        fundingSource: 'credit'
    }
};

const validateResponse: CheckoutSessionEmiValidateResponse = { status: 'ELIGIBLE', offers: [], sessionData: 'test-updated-session-data' };

const createSession = (sessionData?: string) => new Session({ id: SESSION_ID, ...(sessionData && { sessionData }) }, CLIENT_KEY, LOADING_CONTEXT);

describe('validateEmi', () => {
    beforeEach(() => {
        window.localStorage.clear();
        httpPostMock.mockReset();
        httpPostMock.mockResolvedValue(validateResponse);
    });

    test('should post the session data, the card and the plan to the session validate endpoint', async () => {
        await validateEmi(requestData, createSession(SESSION_DATA), 10000);

        expect(httpPostMock).toHaveBeenCalledWith(
            {
                loadingContext: LOADING_CONTEXT,
                path: `v1/sessions/${SESSION_ID}/emi/validate?clientKey=${CLIENT_KEY}`,
                timeout: 10000,
                errorLevel: 'fatal'
            },
            { sessionData: SESSION_DATA, ...requestData }
        );
    });

    test('should send only the documented fields, since the backend rejects unknown ones', async () => {
        const dataWithExtraField = { ...requestData, amount: { value: 1000, currency: 'INR' } } as CheckoutSessionEmiValidateRequestData;

        await validateEmi(dataWithExtraField, createSession(SESSION_DATA), 10000);

        const [, body] = httpPostMock.mock.calls[0];
        expect(Object.keys(body)).toEqual(['sessionData', 'paymentMethod', 'issuerInstallment']);
    });

    test('should leave sessionData out when the session has none', async () => {
        await validateEmi(requestData, createSession(), 10000);

        const [, body] = httpPostMock.mock.calls[0];
        expect(body).not.toHaveProperty('sessionData');
    });

    test('should resolve the response as it arrives', async () => {
        await expect(validateEmi(requestData, createSession(SESSION_DATA), 10000)).resolves.toEqual(validateResponse);
    });

    test('should reject with the error of the request, so the caller can ignore it', async () => {
        const error = new AdyenCheckoutError(NETWORK_ERROR, 'Service is not available');
        httpPostMock.mockRejectedValue(error);

        await expect(validateEmi(requestData, createSession(SESSION_DATA), 10000)).rejects.toBe(error);
    });
});
