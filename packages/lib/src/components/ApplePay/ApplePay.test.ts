/**
 * @jest-environment-options {"url": "https://adyen.dev/"}
 *
 * jsdom v26 makes window.location unforgeable, so location.protocol/hostname can no longer be
 * mocked at runtime. The secure (https) origin is set here via the jsdom `url` environment option.
 * The insecure-context scenario lives in ApplePay.insecureContext.test.ts.
 */
import { httpPost } from '../../core/Services/http';
import ApplePay from './ApplePay';
import ApplePayService from './services/ApplePayService';
import ApplePaySdkLoader from './services/ApplePaySdkLoader';
import { mock } from 'jest-mock-extended';
import { render, screen } from '@testing-library/preact';
import { setupCoreMock, TEST_CHECKOUT_ATTEMPT_ID, TEST_RISK_DATA } from '../../../config/testMocks/setup-core-mock';
import Language from '../../language/Language';
import PaymentMethods from '../../core/ProcessResponse/PaymentMethods';
import { ICore } from '../../types';
import type { ILanguageService } from '../../language/LanguageService';
import type { ApplePayConfiguration } from './types';

jest.mock('../../core/Services/http');
jest.mock('./services/ApplePayService');
jest.mock('./services/ApplePaySdkLoader');

const mockedHttpPost = httpPost as jest.Mock;

let mockApplePaySession;
let core: ICore;

beforeEach(() => {
    core = setupCoreMock();
    core.options.countryCode = 'NL';
    const mockApplePaySdkLoaderLoadFunction = jest.fn().mockImplementation(() => {
        mockApplePaySession = mock<ApplePaySession>({
            // @ts-ignore The following methods are not recognized as static members
            canMakePayments: jest.fn().mockReturnValue(true),
            applePayCapabilities: jest.fn().mockResolvedValue({}),
            supportsVersion: jest.fn().mockImplementation(() => true),
            STATUS_SUCCESS: 1,
            STATUS_FAILURE: 0
        });

        // @ts-ignore ApplePaySession does exist
        global.ApplePaySession = mockApplePaySession;

        Object.defineProperty(window, 'ApplePayWebOptions', {
            writable: true,
            value: {
                set: jest.fn()
            }
        });

        return Promise.resolve(mockApplePaySession);
    });

    // @ts-ignore 'ApplePaySdkLoader' is mocked
    ApplePaySdkLoader.mockImplementation(() => ({
        load: mockApplePaySdkLoaderLoadFunction,
        isSdkLoaded: jest.fn().mockResolvedValue(undefined)
    }));
});

afterEach(() => {
    // @ts-ignore 'mockClear' is provided by jest.mock
    ApplePayService.mockClear();
    // @ts-ignore 'mockClear' is provided by jest.mock
    ApplePaySdkLoader.mockClear();
    mockedHttpPost.mockClear();

    jest.resetModules();
    jest.resetAllMocks();
});

const configurationMock = {
    merchantName: 'TestMerchant',
    merchantId: 'test-merchant'
};

// The constructor loads the SDK asynchronously, and the Apple Pay version a session needs is only set once it resolves
const waitForSdkLoad = () => new Promise(process.nextTick);

describe('ApplePay', () => {
    describe('constructor()', () => {
        test('should load the SDK and define the apple pay version/applepay web options', async () => {
            const onApplePayCodeCloseMock = jest.fn();
            new ApplePay(core, {
                onApplePayCodeClose: onApplePayCodeCloseMock
            });

            await new Promise(process.nextTick);

            // @ts-ignore 'supportsVersion' is not recognized as static member
            expect(window.ApplePaySession.supportsVersion).toHaveBeenCalledTimes(1);
            // @ts-ignore 'supportsVersion' is not recognized as static member
            expect(window.ApplePaySession.supportsVersion).toHaveBeenCalledWith(14);
            expect(window.ApplePayWebOptions.set).toHaveBeenCalledTimes(1);
            expect(window.ApplePayWebOptions.set).toHaveBeenCalledWith({
                renderApplePayCodeAs: 'modal',
                onApplePayCodeClose: onApplePayCodeCloseMock
            });
        });
    });

    describe('showPayButton', () => {
        test('should not render anything if showPayButton is false', () => {
            const applepay = new ApplePay(core, {
                showPayButton: false
            });
            render(applepay.render());
            expect(screen.queryByTestId('apple-pay-button')).not.toBeInTheDocument();
        });

        test('should render apple-pay-button by default', () => {
            const applepay = new ApplePay(core);
            render(applepay.render());
            expect(screen.getByTestId('apple-pay-button')).toBeInTheDocument();
        });
    });

    describe('buttonLocale', () => {
        test('should use the locale of the checkout when buttonLocale is not set', () => {
            const i18n = new Language({ locale: 'en-GB', service: mock<ILanguageService>({}) });
            const applepay = new ApplePay(core, { i18n });
            expect(applepay.props.buttonLocale).toBe('en-GB');
        });

        test('should use buttonLocale when it is set', () => {
            const i18n = new Language({ locale: 'en-GB', service: mock<ILanguageService>({}) });
            const applepay = new ApplePay(core, { i18n, buttonLocale: 'fr-CA' });
            expect(applepay.props.buttonLocale).toBe('fr-CA');
        });
    });

    describe('isAvailable()', () => {
        test('should use canMakePayments() API', async () => {
            const applepay = new ApplePay(core);
            await expect(applepay.isAvailable()).resolves.toBeUndefined();
            expect(ApplePaySession.canMakePayments).toHaveBeenCalledTimes(1);
        });

        test('should reject if canMakePayments() returns false', async () => {
            const applepay = new ApplePay(core);
            await new Promise(process.nextTick);

            mockApplePaySession.canMakePayments = jest.fn().mockReturnValue(false);

            await expect(applepay.isAvailable()).rejects.toThrow('Apple Pay is not available on this device');
        });

        test('should reject if something fails when loading the SDK', async () => {
            const applepay = new ApplePay(core);
            await new Promise(process.nextTick);

            applepay['sdkLoader'].isSdkLoaded = jest.fn().mockRejectedValue(undefined);

            await expect(applepay.isAvailable()).rejects.toThrow('Apple Pay SDK failed to load');
        });
    });

    describe('applePayCapabilities()', () => {
        test('should call the applePayCapabilities() API with the merchant config', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock
            });

            await expect(applepay.applePayCapabilities()).resolves.toEqual({});
            expect(mockApplePaySession.applePayCapabilities).toHaveBeenCalledTimes(1);
            expect(mockApplePaySession.applePayCapabilities).toHaveBeenCalledWith(configurationMock.merchantId);
        });

        test('should throw error if applePayCapabilities() fails', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock
            });
            mockApplePaySession.applePayCapabilities = jest.fn().mockRejectedValue({});

            await expect(applepay.applePayCapabilities()).rejects.toThrow('Apple Pay: Error when requesting applePayCapabilities()');
        });
    });

    describe('validateMerchant()', () => {
        test.each(['merchantName', 'merchantId'] as const)(
            'should reject merchant validation without calling the API when %s is missing',
            async missingProperty => {
                const applepay = new ApplePay(core, {
                    configuration: { ...configurationMock, [missingProperty]: undefined },
                    totalPriceLabel: 'Total'
                });
                const resolve = jest.fn();
                const reject = jest.fn();

                await applepay['validateMerchant'](resolve, reject);

                expect(reject).toHaveBeenCalledWith(
                    'Could not get Apple Pay session: missing configuration.merchantName or configuration.merchantId'
                );
                expect(resolve).not.toHaveBeenCalled();
                expect(mockedHttpPost).not.toHaveBeenCalled();
            }
        );

        test('should pass decoded token back to Apple Pay', async () => {
            mockedHttpPost.mockResolvedValue({
                data: 'eyJ0b2tlbiI6ImFwcGxlLXBheS1zZXNzaW9uIn0=' // translates to: {"token":"apple-pay-session"}
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // @ts-ignore  ApplePayService is mocked. Trigger ApplePayService onValidateMerchant property
            const onValidateMerchant = ApplePayService.mock.calls[0][1].onValidateMerchant;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onValidateMerchant(resolveMock, rejectMock);

            await new Promise(process.nextTick);

            expect(resolveMock).toHaveBeenCalledWith({ token: 'apple-pay-session' });
        });

        test('should use the current URL as default', async () => {
            // Hostname is provided by the jsdom `url` environment option (https://adyen.dev/).
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            // @ts-ignore ApplePayService is mocked. Trigger ApplePayService onValidateMerchant property
            const onValidateMerchant = ApplePayService.mock.calls[0][1].onValidateMerchant;
            onValidateMerchant(jest.fn(), jest.fn());

            expect(mockedHttpPost).toHaveBeenCalledWith(expect.anything(), {
                displayName: 'TestMerchant',
                domainName: 'adyen.dev',
                initiative: 'web',
                merchantIdentifier: 'test-merchant'
            });
        });

        test('should use custom domainName if set in the component configuration', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                domainName: 'https://pay.example.com',
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            // @ts-ignore ApplePayService is mocked. Trigger ApplePayService onValidateMerchant property
            const onValidateMerchant = ApplePayService.mock.calls[0][1].onValidateMerchant;
            onValidateMerchant(jest.fn(), jest.fn());

            expect(mockedHttpPost).toHaveBeenCalledWith(expect.anything(), {
                displayName: 'TestMerchant',
                domainName: 'https://pay.example.com',
                initiative: 'web',
                merchantIdentifier: 'test-merchant'
            });
        });

        test('should reject if the session request fails', async () => {
            mockedHttpPost.mockRejectedValue({});

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // Trigger ApplePayService onValidateMerchant property
            // @ts-ignore ApplePayService is mocked
            const onValidateMerchant = ApplePayService.mock.calls[0][1].onValidateMerchant;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onValidateMerchant(resolveMock, rejectMock);

            await new Promise(process.nextTick);

            expect(rejectMock).toHaveBeenCalledWith('Could not get Apple Pay session');
        });

        test('should forward the Apple Pay validationURL in the session request', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            const onValidateMerchant = jest.mocked(ApplePayService).mock.calls[0][1].onValidateMerchant;
            void onValidateMerchant?.(jest.fn(), jest.fn(), 'https://cn-apple-pay-gateway.apple.com/paymentservices/startSession');

            expect(mockedHttpPost).toHaveBeenCalledWith(expect.anything(), {
                displayName: 'TestMerchant',
                domainName: 'adyen.dev',
                initiative: 'web',
                merchantIdentifier: 'test-merchant',
                validationURL: 'https://cn-apple-pay-gateway.apple.com/paymentservices/startSession'
            });
        });
    });

    describe('isExpress flag', () => {
        test('should add subtype: express when isExpress is configured', () => {
            const applepay = new ApplePay(core, { isExpress: true });
            expect(applepay.data.paymentMethod).toHaveProperty('subtype', 'express');
        });
        test('should not add subtype: express when isExpress is omitted', () => {
            const applepay = new ApplePay(core);
            expect(applepay.data.paymentMethod).not.toHaveProperty('subtype', 'express');
        });

        test('should throw error when express callbacks are passed but isExpress flag is not set', () => {
            expect(() => new ApplePay(core, { onShippingContactSelected: jest.fn() })).toThrow();
        });
    });

    describe('submit()', () => {
        test.each<{ missingProperty: string; props: ApplePayConfiguration }>([
            { missingProperty: 'countryCode', props: {} },
            { missingProperty: 'amount', props: { amount: undefined } },
            { missingProperty: 'totalPriceLabel', props: { configuration: { merchantId: 'test-merchant' } } },
            { missingProperty: 'merchantName', props: { configuration: { merchantId: 'test-merchant' }, totalPriceLabel: 'Total' } },
            { missingProperty: 'merchantId', props: { configuration: { merchantName: 'TestMerchant' } } }
        ])('should call onError with an implementation error when $missingProperty is missing', async ({ missingProperty, props }) => {
            if (missingProperty === 'countryCode') {
                core.options.countryCode = undefined;
            }
            const onError = jest.fn();
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                ...props,
                onError
            });
            await waitForSdkLoad();

            expect(() => applepay.submit()).not.toThrow();
            await waitForSdkLoad();

            expect(onError).toHaveBeenCalledTimes(1);
            expect(onError).toHaveBeenCalledWith(
                expect.objectContaining({ name: 'IMPLEMENTATION_ERROR', message: expect.stringContaining(missingProperty) }),
                applepay
            );
            expect(ApplePayService).not.toHaveBeenCalled();
            expect(ApplePayService.prototype.begin).not.toHaveBeenCalled();
            expect(mockedHttpPost).not.toHaveBeenCalled();
        });

        test('should start a session with custom merchant validation without merchant configuration', async () => {
            const onValidateMerchant = jest.fn().mockResolvedValue(undefined);
            const onError = jest.fn();
            const applepay = new ApplePay(core, {
                totalPriceLabel: 'Total',
                onValidateMerchant,
                onError
            });
            await waitForSdkLoad();

            applepay.submit();
            await waitForSdkLoad();

            expect(ApplePayService).toHaveBeenCalledWith(
                expect.objectContaining({ currencyCode: 'USD', total: expect.objectContaining({ amount: '0' }) }),
                expect.objectContaining({ onValidateMerchant })
            );
            expect(ApplePayService.prototype.begin).toHaveBeenCalledTimes(1);
            expect(onError).not.toHaveBeenCalled();
            expect(mockedHttpPost).not.toHaveBeenCalled();
        });

        test('should report an error and not start a session when no Apple Pay version is available', async () => {
            const onErrorMock = jest.fn();
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onError: onErrorMock
            });
            await waitForSdkLoad();
            applepay['applePayVersionNumber'] = undefined;

            applepay.submit();
            await new Promise(process.nextTick);

            expect(ApplePayService).not.toHaveBeenCalled();
            expect(onErrorMock).toHaveBeenCalledWith(
                expect.objectContaining({ name: 'ERROR', message: 'Apple Pay is not available on this device' }),
                applepay
            );
        });

        test('should forward apple pay error (if available) to ApplePay if payment fails', async () => {
            const onPaymentFailedMock = jest.fn();
            const error = mock<ApplePayJS.ApplePayError>();
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onPaymentFailed: onPaymentFailedMock,
                onSubmit(state, component, actions) {
                    actions.resolve({
                        resultCode: 'Refused',
                        error: {
                            applePayError: error
                        }
                    });
                }
            });

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // Trigger ApplePayService onPaymentAuthorized property
            // @ts-ignore ApplePayService is mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);
            expect(rejectMock).toHaveBeenCalledWith({
                errors: [error],
                status: 0
            });

            expect(onPaymentFailedMock).toHaveBeenCalledTimes(1);
        });

        test('should pass an empty error to ApplePay if action.reject is used without errors being passed to it', async () => {
            const onPaymentFailedMock = jest.fn();
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });

            const applepay = new ApplePay(core, {
                modules: { analytics: global.analytics },
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onPaymentFailed: onPaymentFailedMock,
                onSubmit(state, component, actions) {
                    actions.reject();
                }
            });

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // Trigger ApplePayService onPaymentAuthorized property
            // @ts-ignore ApplePayService is mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);
            expect(rejectMock).toHaveBeenCalledWith({
                errors: undefined,
                status: 0
            });

            expect(onPaymentFailedMock).toHaveBeenCalledTimes(1);
            expect(onPaymentFailedMock).toHaveBeenCalledWith({ error: { applePayError: undefined } }, applepay);
        });

        test('should close the Apple Pay sheet without calling onPaymentFailed if beforeSubmit is rejected', async () => {
            const onPaymentFailedMock = jest.fn();
            const beforeSubmitMock = jest.fn().mockImplementation((_data, _component, actions) => {
                actions.reject();
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                beforeSubmit: beforeSubmitMock,
                onPaymentFailed: onPaymentFailedMock
            });
            const setElementStatusSpy = jest.spyOn(applepay, 'setElementStatus');

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // Trigger ApplePayService onPaymentAuthorized property
            // @ts-ignore ApplePayService is mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);

            expect(beforeSubmitMock).toHaveBeenCalledTimes(1);
            expect(core.session?.submitPayment).not.toHaveBeenCalled();
            expect(resolveMock).not.toHaveBeenCalled();
            expect(rejectMock).toHaveBeenCalledWith({ status: 0 });
            expect(setElementStatusSpy).toHaveBeenLastCalledWith('ready');
            expect(onPaymentFailedMock).not.toHaveBeenCalled();
        });
    });
    describe('onOrderTrackingRequest()', () => {
        test('should collect order details and pass it to Apple', async () => {
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });
            const onPaymentCompletedMock = jest.fn();
            const onOrderTrackingRequestMock = jest.fn().mockImplementation(resolve => {
                const orderDetails = {
                    orderTypeIdentifier: 'orderTypeIdentifier',
                    orderIdentifier: 'orderIdentifier',
                    webServiceURL: 'webServiceURL',
                    authenticationToken: 'authenticationToken'
                };
                resolve(orderDetails);
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onOrderTrackingRequest: onOrderTrackingRequestMock,
                onPaymentCompleted: onPaymentCompletedMock
            });

            jest.spyOn(applepay as any, 'makePaymentsCall').mockResolvedValue({
                resultCode: 'Authorized'
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // Trigger onPaymentAuthorized callback
            // @ts-ignore ApplePayService IS mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);
            expect(onOrderTrackingRequestMock).toHaveBeenCalledTimes(1);

            expect(resolveMock).toHaveBeenCalledWith({
                status: 1,
                orderDetails: {
                    orderTypeIdentifier: 'orderTypeIdentifier',
                    orderIdentifier: 'orderIdentifier',
                    webServiceURL: 'webServiceURL',
                    authenticationToken: 'authenticationToken'
                }
            });

            expect(onPaymentCompletedMock).toHaveBeenCalledTimes(1);
        });

        test('should continue the payment if order details is omitted when resolving', async () => {
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });
            const onPaymentCompletedMock = jest.fn();
            const onOrderTrackingRequestMock = jest.fn().mockImplementation(resolve => {
                resolve();
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onOrderTrackingRequest: onOrderTrackingRequestMock,
                onPaymentCompleted: onPaymentCompletedMock
            });

            jest.spyOn(applepay as any, 'makePaymentsCall').mockResolvedValue({
                resultCode: 'Authorized'
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // Trigger onPaymentAuthorized callback
            // @ts-ignore ApplePayService IS mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);
            expect(onOrderTrackingRequestMock).toHaveBeenCalledTimes(1);

            expect(resolveMock).toHaveBeenCalledWith({
                status: 1
            });

            expect(onPaymentCompletedMock).toHaveBeenCalledTimes(1);
        });

        test('should continue the payment if something goes wrong and order details callback is rejected', async () => {
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    token: {
                        paymentData: 'test'
                    }
                }
            });
            const onPaymentCompletedMock = jest.fn();
            const onOrderTrackingRequestMock = jest.fn().mockImplementation((resolve, reject) => {
                reject();
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onOrderTrackingRequest: onOrderTrackingRequestMock,
                onPaymentCompleted: onPaymentCompletedMock
            });

            jest.spyOn(applepay as any, 'makePaymentsCall').mockResolvedValue({
                resultCode: 'Authorized'
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // Trigger onPaymentAuthorized callback
            // @ts-ignore ApplePayService IS mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);
            expect(onOrderTrackingRequestMock).toHaveBeenCalledTimes(1);

            expect(resolveMock).toHaveBeenCalledWith({
                status: 1
            });

            expect(onPaymentCompletedMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('onAuthorized()', () => {
        test('should provide event and formatted data, then reject payment', async () => {
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>({
                payment: {
                    billingContact: {
                        addressLines: ['802 Richardon Drive', 'Brooklyn'],
                        locality: 'New York',
                        administrativeArea: 'NY',
                        postalCode: '11213',
                        countryCode: 'US',
                        country: 'United States',
                        givenName: 'Jonny',
                        familyName: 'Smithson',
                        phoneticFamilyName: '',
                        phoneticGivenName: '',
                        subAdministrativeArea: '',
                        subLocality: ''
                    },
                    shippingContact: {
                        addressLines: ['1 Infinite Loop', 'Unit 100'],
                        locality: 'Cupertino',
                        administrativeArea: 'CA',
                        postalCode: '95014',
                        countryCode: 'US',
                        country: 'United States',
                        givenName: 'John',
                        familyName: 'Appleseed',
                        phoneticFamilyName: '',
                        phoneticGivenName: '',
                        subAdministrativeArea: '',
                        subLocality: ''
                    },
                    token: {
                        paymentData: 'test'
                    }
                }
            });

            const onPaymentFailedMock = jest.fn();
            const onChangeMock = jest.fn();
            const onAuthorizedMock = jest.fn().mockImplementation((_data, actions) => {
                actions.reject();
            });

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                onAuthorized: onAuthorizedMock,
                onChange: onChangeMock,
                onPaymentFailed: onPaymentFailedMock
            });

            await waitForSdkLoad();
            applepay.submit();

            // Session initialized
            await new Promise(process.nextTick);
            expect(jest.spyOn(ApplePayService.prototype, 'begin')).toHaveBeenCalledTimes(1);

            // Trigger onPaymentAuthorized callback
            // @ts-ignore ApplePayService IS mocked
            const onPaymentAuthorized = ApplePayService.mock.calls[0][1].onPaymentAuthorized;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            onPaymentAuthorized(resolveMock, rejectMock, event);

            expect(onChangeMock).toHaveBeenCalledTimes(1);
            expect(onChangeMock.mock.calls[0][0].data).toStrictEqual({
                billingAddress: {
                    city: 'New York',
                    country: 'US',
                    houseNumberOrName: 'ZZ',
                    postalCode: '11213',
                    stateOrProvince: 'NY',
                    street: '802 Richardon Drive Brooklyn'
                },
                clientStateDataIndicator: true,
                deliveryAddress: {
                    city: 'Cupertino',
                    country: 'US',
                    firstName: 'John',
                    houseNumberOrName: 'ZZ',
                    lastName: 'Appleseed',
                    postalCode: '95014',
                    stateOrProvince: 'CA',
                    street: '1 Infinite Loop Unit 100'
                },
                paymentMethod: {
                    applePayToken: expect.any(String),
                    checkoutAttemptId: TEST_CHECKOUT_ATTEMPT_ID,
                    sdkData: expect.any(String),
                    type: 'applepay'
                },
                riskData: {
                    clientData: TEST_RISK_DATA
                }
            });

            // applePayToken is the base64 of the Apple Pay paymentData, so assert the round-trip
            expect(JSON.parse(atob(onChangeMock.mock.calls[0][0].data.paymentMethod.applePayToken))).toBe('test');

            const data = onAuthorizedMock.mock.calls[0][0];
            expect(data.authorizedEvent).toBe(event);
            expect(data.billingAddress).toStrictEqual({
                city: 'New York',
                country: 'US',
                houseNumberOrName: 'ZZ',
                postalCode: '11213',
                stateOrProvince: 'NY',
                street: '802 Richardon Drive Brooklyn'
            });
            expect(data.deliveryAddress).toStrictEqual({
                city: 'Cupertino',
                country: 'US',
                firstName: 'John',
                houseNumberOrName: 'ZZ',
                lastName: 'Appleseed',
                postalCode: '95014',
                stateOrProvince: 'CA',
                street: '1 Infinite Loop Unit 100'
            });

            await new Promise(process.nextTick);
            expect(rejectMock).toHaveBeenCalledWith({
                errors: undefined,
                status: 0
            });

            expect(onPaymentFailedMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('formatProps', () => {
        test('accepts an amount in a regular format', () => {
            const applepay = new ApplePay(core, {
                amount: { currency: 'EUR', value: 2000 }
            });
            expect(applepay.props.amount.value).toEqual(2000);
            expect(applepay.props.amount.currency).toEqual('EUR');
        });

        test('accepts an amount with default values', () => {
            const applepay = new ApplePay(core);
            expect(applepay.props.amount.value).toEqual(0);
            expect(applepay.props.amount.currency).toEqual('USD');
        });

        test('uses merchantName if no totalPriceLabel was defined', () => {
            const applepay = new ApplePay(core, { configuration: { merchantName: 'Test' } });
            expect(applepay.props.totalPriceLabel).toEqual('Test');
        });

        test('can set totalPriceLabel', () => {
            const applepay = new ApplePay(core, {
                configuration: { merchantName: 'Test' },
                totalPriceLabel: 'Total'
            });
            expect(applepay.props.totalPriceLabel).toEqual('Total');
        });

        describe('China UnionPay', () => {
            const createCore = (brands: string[]) => {
                const coreWithBrands = setupCoreMock({
                    paymentMethods: new PaymentMethods({
                        paymentMethods: [{ type: 'applepay', name: 'Apple Pay', brands, configuration: configurationMock }]
                    })
                });
                coreWithBrands.options.countryCode = 'CN';
                return coreWithBrands;
            };

            test('should add chinaUnionPay network and supportsEMV capability when cup is in the brands', () => {
                const applepay = new ApplePay(createCore(['visa', 'cup']));

                expect(applepay.props.supportedNetworks).toStrictEqual(['visa', 'chinaUnionPay']);
                expect(applepay.props.merchantCapabilities).toStrictEqual(['supports3DS', 'supportsEMV']);
            });

            test('should not add chinaUnionPay network nor supportsEMV capability when cup is not in the brands', () => {
                const applepay = new ApplePay(createCore(['visa', 'mc']));

                expect(applepay.props.supportedNetworks).toStrictEqual(['visa', 'masterCard']);
                expect(applepay.props.merchantCapabilities).toStrictEqual(['supports3DS']);
            });

            test('should keep merchant capabilities when adding supportsEMV', () => {
                const applepay = new ApplePay(createCore(['cup']), { merchantCapabilities: ['supports3DS', 'supportsDebit'] });

                expect(applepay.props.merchantCapabilities).toStrictEqual(['supports3DS', 'supportsDebit', 'supportsEMV']);
            });

            test('should always include supports3DS even if the merchant capabilities omit it', () => {
                const applepay = new ApplePay(createCore(['cup']), { merchantCapabilities: ['supportsDebit'] });

                expect(applepay.props.merchantCapabilities).toStrictEqual(['supports3DS', 'supportsDebit', 'supportsEMV']);
            });

            test('should pass supportsEMV and chinaUnionPay to the Apple Pay payment request', async () => {
                const applepay = new ApplePay(createCore(['visa', 'cup']), { amount: { currency: 'CNY', value: 2000 } });

                await waitForSdkLoad();
                applepay.submit();
                await new Promise(process.nextTick);

                const paymentRequest = jest.mocked(ApplePayService).mock.calls[0][0];
                expect(paymentRequest.supportedNetworks).toStrictEqual(['visa', 'chinaUnionPay']);
                expect(paymentRequest.merchantCapabilities).toStrictEqual(['supports3DS', 'supportsEMV']);
            });
        });
    });

    describe('get data', () => {
        test('always returns a type', () => {
            const applepay = new ApplePay(core);
            expect(applepay.data).toMatchObject({ paymentMethod: { type: 'applepay' } });
        });
    });

    describe('coupon code support', () => {
        test('should pass couponCode and supportsCouponCode to the Apple Pay payment request', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                couponCode: 'DISCOUNT10',
                supportsCouponCode: true
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const paymentRequest = ApplePayService.mock.calls[0][0];
            expect(paymentRequest.couponCode).toBe('DISCOUNT10');
            expect(paymentRequest.supportsCouponCode).toBe(true);
        });

        test('should not include couponCode and supportsCouponCode in the payment request when not provided', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const paymentRequest = ApplePayService.mock.calls[0][0];
            expect(paymentRequest.couponCode).toBeUndefined();
            expect(paymentRequest.supportsCouponCode).toBeUndefined();
        });

        test('should pass onCouponCodeChanged callback to ApplePayService', async () => {
            const onCouponCodeChangeMock = jest.fn();

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                supportsCouponCode: true,
                onCouponCodeChanged: onCouponCodeChangeMock
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const serviceOptions = ApplePayService.mock.calls[0][1];
            expect(serviceOptions.onCouponCodeChanged).toBe(onCouponCodeChangeMock);
        });

        test('should not pass onCouponCodeChanged to ApplePayService when not provided', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 }
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const serviceOptions = ApplePayService.mock.calls[0][1];
            expect(serviceOptions.onCouponCodeChanged).toBeUndefined();
        });

        test('should call resolve with the coupon code update when the merchant resolves', async () => {
            const couponCodeUpdate = {
                newTotal: { label: 'Total', amount: '15.00' }
            };

            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                supportsCouponCode: true,
                onCouponCodeChanged: (resolve, _reject, _event) => {
                    resolve(couponCodeUpdate);
                }
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const onCouponCodeChanged = ApplePayService.mock.calls[0][1].onCouponCodeChanged;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            const event = { couponCode: 'DISCOUNT10' } as ApplePayJS.ApplePayCouponCodeChangedEvent;
            onCouponCodeChanged(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);

            expect(resolveMock).toHaveBeenCalledWith(couponCodeUpdate);
            expect(rejectMock).not.toHaveBeenCalled();
        });

        test('should call reject when the merchant rejects the coupon code change', async () => {
            const applepay = new ApplePay(core, {
                configuration: configurationMock,
                amount: { currency: 'EUR', value: 2000 },
                supportsCouponCode: true,
                onCouponCodeChanged: (_resolve, reject, _event) => {
                    reject({ newTotal: { label: 'Total', amount: '20.00' } });
                }
            });

            await waitForSdkLoad();
            applepay.submit();

            await new Promise(process.nextTick);

            // @ts-ignore ApplePayService is mocked
            const onCouponCodeChanged = ApplePayService.mock.calls[0][1].onCouponCodeChanged;
            const resolveMock = jest.fn();
            const rejectMock = jest.fn();
            const event = { couponCode: 'INVALID' } as ApplePayJS.ApplePayCouponCodeChangedEvent;
            onCouponCodeChanged(resolveMock, rejectMock, event);

            await new Promise(process.nextTick);

            expect(resolveMock).not.toHaveBeenCalled();
            expect(rejectMock).toHaveBeenCalled();
        });
    });
});
