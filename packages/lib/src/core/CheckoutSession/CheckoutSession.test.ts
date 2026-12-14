import CheckoutSession from './CheckoutSession';
import { httpPost } from '../Services/http';

jest.mock('../Services/http');
const clientKeyMock = 'test_123';
const rawSessionMock = { id: '123', sessionData: 'dummy' };

const successResponseMock = {
    configuration: {},
    sessionData: 'newSessionData'
};

const httpPostMock = (httpPost as jest.Mock).mockImplementation(jest.fn(() => Promise.resolve(successResponseMock)));

describe('CheckoutSession', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('constructor', () => {
        test('should throw an error if there is no client key', () => {
            try {
                new CheckoutSession(rawSessionMock, undefined, 'test');
            } catch (e) {
                expect(e).toHaveProperty('message', 'No clientKey available');
            }
        });
        test('should throw an error if there is no loadingContext', () => {
            try {
                new CheckoutSession(rawSessionMock, clientKeyMock, undefined);
            } catch (e) {
                expect(e).toHaveProperty('message', 'No loadingContext available');
            }
        });
        test('should restore the session data from the localStorage if there is no session data when initiating', () => {
            const storedSession = { id: '123', sessionData: 'stored' };
            window.localStorage.setItem('adyen-checkout__session', JSON.stringify(storedSession));

            const session = new CheckoutSession({ id: '123' }, clientKeyMock, 'test');
            expect(session.data).toEqual(storedSession.sessionData);
            window.localStorage.removeItem('adyen-checkout__session');
        });
    });

    describe('setupSession', () => {
        test('should call the http post with the correct parameters', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.setupSession({});
            expect(httpPostMock).toHaveBeenCalledWith(
                { loadingContext: 'test', path: `v1/sessions/${rawSessionMock.id}/setup?clientKey=${clientKeyMock}`, errorLevel: 'fatal' },
                { sessionData: rawSessionMock.sessionData, browserInfo: expect.anything() }
            );
        });

        test('should update the session data if response contains new session data', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            expect(session.data).toBe(rawSessionMock.sessionData);

            await session.setupSession({});
            expect(session.data).toBe(successResponseMock.sessionData);
        });
    });

    describe('donationCampaigns', () => {
        test('should create and set up a session and then call donationCampaigns endpoint', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');

            // First call setupSession
            await session.setupSession({});
            expect(httpPostMock).toHaveBeenNthCalledWith(
                1,
                { loadingContext: 'test', path: `v1/sessions/${rawSessionMock.id}/setup?clientKey=${clientKeyMock}`, errorLevel: 'fatal' },
                { sessionData: rawSessionMock.sessionData, browserInfo: expect.anything() }
            );
            expect(session.data).toBe(successResponseMock.sessionData);

            // Then call donationCampaigns with the updated sessionData
            await session.fetchDonationCampaigns();
            expect(httpPostMock).toHaveBeenNthCalledWith(
                2,
                {
                    loadingContext: 'test',
                    path: `v1/sessions/${rawSessionMock.id}/donationCampaigns?clientKey=${clientKeyMock}`,
                    errorLevel: 'fatal',
                    errorCode: '627'
                },
                { sessionData: successResponseMock.sessionData }
            );

            expect(session.data).toBe(successResponseMock.sessionData);
        });
    });

    describe('emiPlans', () => {
        test('should call the emi plans endpoint with the session data and the timeout', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.fetchEmiPlans(10000);
            expect(httpPostMock).toHaveBeenCalledWith(
                {
                    loadingContext: 'test',
                    path: `v1/sessions/${rawSessionMock.id}/emi/plans?clientKey=${clientKeyMock}`,
                    timeout: 10000,
                    errorLevel: 'fatal'
                },
                { sessionData: rawSessionMock.sessionData }
            );
        });

        test('should update the session data if the response contains new session data', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.fetchEmiPlans();
            expect(session.data).toBe(successResponseMock.sessionData);
        });
    });

    describe('validateEmi', () => {
        const validateRequestData = {
            paymentMethod: {
                type: 'scheme' as const,
                encryptedCardNumber: 'test-encrypted-number',
                encryptedExpiryMonth: 'test-encrypted-month',
                encryptedExpiryYear: 'test-encrypted-year'
            },
            issuerInstallment: {
                issuerCode: 'HDFC',
                tenureMonths: 6,
                planType: 'standard' as const,
                appliedOfferIds: [],
                fundingSource: 'credit' as const
            }
        };

        test('should call the emi validate endpoint with the session data, the request data and the timeout', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.validateEmi(validateRequestData, 10000);
            expect(httpPostMock).toHaveBeenCalledWith(
                {
                    loadingContext: 'test',
                    path: `v1/sessions/${rawSessionMock.id}/emi/validate?clientKey=${clientKeyMock}`,
                    timeout: 10000,
                    errorLevel: 'fatal'
                },
                { sessionData: rawSessionMock.sessionData, ...validateRequestData }
            );
        });

        test('should update the session data if the response contains new session data', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.validateEmi(validateRequestData);
            expect(session.data).toBe(successResponseMock.sessionData);
        });

        test('should keep the session data if the response has none', async () => {
            httpPostMock.mockImplementationOnce(() => Promise.resolve({ status: 'ELIGIBLE' }));
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.validateEmi(validateRequestData);
            expect(session.data).toBe(rawSessionMock.sessionData);
        });

        test('should resolve an empty response without touching the session data', async () => {
            httpPostMock.mockImplementationOnce(() => Promise.resolve(undefined));
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await expect(session.validateEmi(validateRequestData)).resolves.toBeUndefined();
            expect(session.data).toBe(rawSessionMock.sessionData);
        });

        test('should not roll back session data that a payment replaced while the validation was in flight', async () => {
            let resolveValidate: (response: { status: string; sessionData: string }) => void = () => {};
            httpPostMock.mockImplementationOnce(() => new Promise(resolve => (resolveValidate = resolve)));
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');

            const validation = session.validateEmi(validateRequestData);
            httpPostMock.mockImplementationOnce(() => Promise.resolve({ sessionData: 'sessionDataAfterPayment', resultCode: 'Authorised' }));
            await session.submitPayment({});
            resolveValidate({ status: 'ELIGIBLE', sessionData: 'sessionDataBeforePayment' });
            await validation;

            expect(session.data).toBe('sessionDataAfterPayment');
        });
    });

    describe('donations', () => {
        const donationsRequestData = {
            donationCampaignId: 'campaign123',
            donationType: 'roundup' as const,
            amount: { value: 100, currency: 'EUR' }
        };

        test('should create and set up a session and then call donations endpoint', async () => {
            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');

            // First call setupSession
            await session.setupSession({});
            expect(httpPostMock).toHaveBeenNthCalledWith(
                1,
                { loadingContext: 'test', path: `v1/sessions/${rawSessionMock.id}/setup?clientKey=${clientKeyMock}`, errorLevel: 'fatal' },
                { sessionData: rawSessionMock.sessionData, browserInfo: expect.anything() }
            );
            expect(session.data).toBe(successResponseMock.sessionData);

            // Then call donations with the updated sessionData
            await session.makeDonation(donationsRequestData);
            expect(httpPostMock).toHaveBeenNthCalledWith(
                2,
                {
                    loadingContext: 'test',
                    path: `v1/sessions/${rawSessionMock.id}/donations?clientKey=${clientKeyMock}`,
                    errorLevel: 'fatal',
                    errorCode: '628'
                },
                { sessionData: successResponseMock.sessionData, ...donationsRequestData }
            );

            expect(session.data).toBe(successResponseMock.sessionData);
        });
    });

    describe('cancelDonation', () => {
        test('should call the donations cancel endpoint with the current sessionData and store the returned sessionData', async () => {
            const cancelResponseMock = { sessionData: 'cancelledSessionData' };
            httpPostMock.mockImplementationOnce(() => Promise.resolve(cancelResponseMock));

            const session = new CheckoutSession(rawSessionMock, clientKeyMock, 'test');
            await session.cancelDonation();

            expect(httpPostMock).toHaveBeenCalledWith(
                {
                    loadingContext: 'test',
                    path: `v1/sessions/${rawSessionMock.id}/donations/cancel?clientKey=${clientKeyMock}`,
                    errorLevel: 'fatal',
                    errorCode: '632'
                },
                { sessionData: rawSessionMock.sessionData }
            );
            expect(session.data).toBe(cancelResponseMock.sessionData);
        });
    });
});
