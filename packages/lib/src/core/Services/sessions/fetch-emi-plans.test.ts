import fetchEmiPlans from './fetch-emi-plans';
import Session from '../../CheckoutSession';
import { httpPost } from '../http';
import AdyenCheckoutError, { NETWORK_ERROR } from '../../Errors/AdyenCheckoutError';
import type { CheckoutSessionEmiPlansResponse } from '../../CheckoutSession/types';

jest.mock('../http');

const httpPostMock = httpPost as jest.Mock;

const CLIENT_KEY = 'test_clientkey';
const LOADING_CONTEXT = 'https://test/';
const SESSION_ID = 'test-session-id';
const SESSION_DATA = 'test-session-data';

const plansResponse: CheckoutSessionEmiPlansResponse = { emiToken: 'test-emi-token', issuers: [] };

const createSession = (sessionData?: string) => new Session({ id: SESSION_ID, ...(sessionData && { sessionData }) }, CLIENT_KEY, LOADING_CONTEXT);

describe('fetchEmiPlans', () => {
    beforeEach(() => {
        window.localStorage.clear();
        httpPostMock.mockReset();
        httpPostMock.mockResolvedValue(plansResponse);
    });

    test('should post the session data to the session plans endpoint', async () => {
        await fetchEmiPlans(createSession(SESSION_DATA), 10000);

        expect(httpPostMock).toHaveBeenCalledWith(
            {
                loadingContext: LOADING_CONTEXT,
                path: `v1/sessions/${SESSION_ID}/emi/plans?clientKey=${CLIENT_KEY}`,
                timeout: 10000,
                errorLevel: 'fatal'
            },
            { sessionData: SESSION_DATA }
        );
    });

    test('should still send the request without session data, so its absence reaches the backend', async () => {
        await fetchEmiPlans(createSession(), 10000);

        const [, body] = httpPostMock.mock.calls[0];
        expect(JSON.stringify(body)).toBe('{}');
    });

    test('should resolve the response as it arrives', async () => {
        await expect(fetchEmiPlans(createSession(SESSION_DATA), 10000)).resolves.toEqual(plansResponse);
    });

    test('should reject with the error of the request, so the caller can map it', async () => {
        const error = new AdyenCheckoutError(NETWORK_ERROR, 'Service is not available');
        httpPostMock.mockRejectedValue(error);

        await expect(fetchEmiPlans(createSession(SESSION_DATA), 10000)).rejects.toBe(error);
    });
});
