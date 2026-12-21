import { render, screen } from '@testing-library/preact';
import AdyenCheckout from './core';
import BCMCMobileElement from '../components/BcmcMobile';
import Session from './CheckoutSession';
import { Dropin, Ach } from '../components';
import { CheckoutSessionSetupResponse } from './CheckoutSession/types';
import ThreeDS2DeviceFingerprint from '../components/ThreeDS2/ThreeDS2DeviceFingerprint';
import ThreeDS2Challenge from '../components/ThreeDS2/ThreeDS2Challenge';
import Redirect from '../components/Redirect';
import { PaymentActionsType } from '../types/global-types';
import Analytics from './Analytics';
import { setupCoreMock } from '../../config/testMocks/setup-core-mock';
import type { CoreConfiguration } from './types';
import type { PaymentAction } from '../types/global-types';

jest.mock('./CheckoutSession');

const sessionSetupResponseMock: CheckoutSessionSetupResponse = {
    id: 'session-id',
    sessionData: 'session-data',
    amount: {
        value: 1000,
        currency: 'USD'
    },
    expiresAt: '',
    paymentMethods: {
        paymentMethods: [],
        storedPaymentMethods: []
    },
    returnUrl: '',
    configuration: {},
    shopperLocale: 'en-US',
    countryCode: 'US'
};

const setupSessionSpy = jest.spyOn(Session.prototype, 'setupSession').mockImplementation(() => {
    return Promise.resolve(sessionSetupResponseMock);
});

let analyticsSetupSpy: jest.SpyInstance;

let multipleInstanceWarnMsg = '';
jest.spyOn(console, 'warn').mockImplementation(message => {
    multipleInstanceWarnMsg = message;
});

describe('Core', () => {
    beforeEach(() => {
        analyticsSetupSpy = jest.spyOn(Analytics.prototype, 'setUp').mockResolvedValue();
        AdyenCheckout.metadata.numberOfInitialisedCheckouts = 0;
        multipleInstanceWarnMsg = '';
    });

    afterEach(() => {
        analyticsSetupSpy.mockRestore();
    });

    describe('Setting locale', () => {
        test('should default locale to en-US', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'US', environment: 'test', clientKey: 'test_123456' });
            await checkout.initialize();

            expect(checkout.options.locale).toBe('en-US');
            expect(checkout.modules.i18n.locale).toBe('en-US');
        });

        test('should set a custom locale', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                locale: 'es-ES'
            });
            await checkout.initialize();

            expect(checkout.options.locale).toBe('es-ES');
            expect(checkout.modules.i18n.locale).toBe('es-ES');
        });

        test('should keep a locale that has no translations available', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'GB',
                environment: 'test',
                clientKey: 'test_123456',
                locale: 'en-GB'
            });
            await checkout.initialize();

            expect(checkout.options.locale).toBe('en-GB');
            expect(checkout.modules.i18n.locale).toBe('en-GB');
            expect(checkout.modules.i18n.translationsLocale).toBe('en-US');
        });

        test('should fall back to en-US when the locale is not supported by Intl', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                locale: 'xx-YY'
            });
            await checkout.initialize();

            expect(checkout.options.locale).toBe('en-US');
            expect(checkout.modules.i18n.locale).toBe('en-US');
        });
    });

    describe('Requesting translations', () => {
        const session = { id: 'session-id', sessionData: 'session-data' };
        let fetchSpy: jest.SpyInstance;

        beforeEach(() => {
            fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(new Response('{"payButton":"Zapłać"}')));
        });

        afterEach(() => {
            fetchSpy.mockRestore();
        });

        test('should request the translations in parallel with the session setup when the locale is set', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'PL', environment: 'test', clientKey: 'test_123456', locale: 'pl-PL', session });
            const initialization = checkout.initialize();

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            expect(fetchSpy.mock.calls[0][0]).toBe('https://checkoutshopper-test.cdn.adyen.com/checkoutshopper/sdk/X.Y.Z/translations/pl-PL.json');

            await initialization;

            expect(fetchSpy).toHaveBeenCalledTimes(1);
            expect(checkout.modules.i18n.get('payButton')).toBe('Zapłać');
        });

        test('should use the locale of the session when the locale is not set', async () => {
            setupSessionSpy.mockResolvedValueOnce({ ...sessionSetupResponseMock, shopperLocale: 'pl-PL' });
            const checkout = new AdyenCheckout({ countryCode: 'PL', environment: 'test', clientKey: 'test_123456', session });
            await checkout.initialize();

            expect(checkout.modules.i18n.get('payButton')).toBe('Zapłać');
        });

        test('should request the translations again on update when the first request failed', async () => {
            fetchSpy.mockRejectedValueOnce(new Error('Network error'));
            const checkout = new AdyenCheckout({ countryCode: 'PL', environment: 'test', clientKey: 'test_123456', locale: 'pl-PL', session });
            await checkout.initialize();
            await checkout.update();

            expect(checkout.modules.i18n.get('payButton')).toBe('Zapłać');
        });
    });

    describe('Setting environment', () => {
        test('should lowercase the environment value', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'TEST' as CoreConfiguration['environment'],
                clientKey: 'test_123456'
            });
            await checkout.initialize();
            expect(checkout.options.environment).toBe('test');
        });

        test('should lowercase mixed-case environment values', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'Live-AU' as CoreConfiguration['environment'],
                clientKey: 'live_123456'
            });
            await checkout.initialize();
            expect(checkout.options.environment).toBe('live-au');
        });

        test('should keep already lowercase environment values unchanged', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'US', environment: 'test', clientKey: 'test_123456' });
            await checkout.initialize();
            expect(checkout.options.environment).toBe('test');
        });
    });

    describe('initialize', () => {
        test('should count the number of checkout instances', () => {
            new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });

            expect(AdyenCheckout.metadata.numberOfInitialisedCheckouts).toBe(1);
        });

        test('Creating a second instance of Checkout should warn that too many checkout instances exist', () => {
            new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });

            new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });

            expect(AdyenCheckout.metadata.numberOfInitialisedCheckouts).toBe(2);

            expect(multipleInstanceWarnMsg).toBe(
                '\nMultiple instances of AdyenCheckout detected on the same page. This is not recommended and may lead to unexpected behaviour.\nIf this is intentional you can suppress this warning by setting "suppressConfigWarnings: true" in your Checkout config.\n'
            );
        });

        test('Creating a second instance of Checkout should not warn that too many checkout instances exist if we deliberately suppress the warning', () => {
            new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });

            new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                suppressConfigWarnings: true
            });

            expect(AdyenCheckout.metadata.numberOfInitialisedCheckouts).toBe(2);

            expect(multipleInstanceWarnMsg).toBe('');
        });

        test('should do the setup call with the correct session data for the session flow', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                session: { id: 'session-id', sessionData: 'session-data' }
            });

            await checkout.initialize();
            expect(setupSessionSpy).toHaveBeenCalledWith(expect.objectContaining({ session: { id: 'session-id', sessionData: 'session-data' } }));
        });

        test('should not block the rendering while analytics is setting up', async () => {
            let resolveSetUp: () => void = () => {};
            // Delay setUp call to simulate slow analytics setup
            analyticsSetupSpy.mockImplementation(
                () =>
                    new Promise<void>(resolve => {
                        resolveSetUp = resolve;
                    })
            );

            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                paymentMethodsResponse: {
                    paymentMethods: [
                        {
                            name: 'iDeal',
                            type: 'ideal'
                        }
                    ]
                }
            });

            await checkout.initialize();
            expect(analyticsSetupSpy).toHaveBeenCalled();

            const ideal = new Redirect(checkout, {
                type: 'ideal'
            });

            render(ideal.render());

            expect(screen.getByRole('button', { name: 'Continue to iDeal' })).toBeInTheDocument();
            // Resolve the pending promise so we don't leak it
            resolveSetUp();
        });

        test('should call analytics setUp when initialized', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });

            await checkout.initialize();

            expect(analyticsSetupSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    locale: 'en-US'
                })
            );
        });

        test('should call analytics setUp with sessionId when using sessions flow', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                session: { id: 'session-id', sessionData: 'session-data' }
            });

            // Mock the id getter on the session instance
            Object.defineProperty(checkout.session, 'id', {
                get: () => 'session-id',
                configurable: true
            });

            await checkout.initialize();

            expect(analyticsSetupSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    locale: 'en-US',
                    sessionId: 'session-id'
                })
            );
        });
    });

    describe('Creating modules', () => {
        test('should create the modules when initializing on Advanced Flow', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'US', environment: 'test', clientKey: 'test_123456' });
            await checkout.initialize();
            expect(Object.keys(checkout.modules).length).toBe(5);
        });

        test('should create the modules when initializing on Sessions flow', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                session: { id: 'session-id', sessionData: 'session-data' }
            });

            await checkout.initialize();

            expect(Object.keys(checkout.modules).length).toBeGreaterThan(1);
        });
    });

    describe('createFromAction', () => {
        test('should create a component from an action object', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });
            await checkout.initialize();

            const paymentAction = checkout.createFromAction({
                method: 'GET',
                paymentMethodType: 'alipay',
                type: 'redirect',
                url: 'https://example.com'
            }) as Redirect;

            expect((paymentAction.constructor as typeof Redirect).type).toBe('redirect');
            expect(paymentAction.props.url).toBe('https://example.com');
        });

        test('should throw when the action has no type', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'US', environment: 'test', clientKey: 'test_123456' });
            await checkout.initialize();

            const actionWithoutType = { paymentMethodType: 'alipay' } as PaymentAction;

            expect(() => checkout.createFromAction(actionWithoutType)).toThrow(
                'createFromAction::Invalid Action - the passed action object does not have a "type" property'
            );
        });

        test('should throw a helpful error when the whole payment response is passed instead of the action', async () => {
            const checkout = new AdyenCheckout({ countryCode: 'US', environment: 'test', clientKey: 'test_123456' });
            await checkout.initialize();

            const paymentResponse = { resultCode: 'RedirectShopper', action: { type: 'redirect' } } as unknown as PaymentAction;

            expect(() => checkout.createFromAction(paymentResponse)).toThrow('have you passed in the whole response object by mistake?');
        });

        test('should handle threeDS2 subtype "fingerprint" action', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });
            await checkout.initialize();

            const fingerprintAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                paymentMethodType: 'scheme',
                subtype: 'fingerprint',
                token: 'xxx',
                type: 'threeDS2' as PaymentActionsType
            };

            const actionComponent = checkout.createFromAction(fingerprintAction, { challengeWindowSize: '04' }) as ThreeDS2DeviceFingerprint;

            expect((actionComponent.constructor as typeof ThreeDS2DeviceFingerprint).type).toBe('threeDS2Fingerprint');

            expect(actionComponent.props.elementRef).not.toBeDefined();
            expect(actionComponent.props.showSpinner).toEqual(true);
            expect(actionComponent.props.statusType).toEqual('loading');
            expect(actionComponent.props.challengeWindowSize).toEqual('04');
        });

        test('should handle threeDS2 subtype "challenge" action', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456'
            });
            await checkout.initialize();

            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                subtype: 'challenge',
                token: 'xxx',
                type: 'threeDS2' as PaymentActionsType,
                paymentMethodType: 'scheme'
            };

            const actionComponent = checkout.createFromAction(challengeAction, { challengeWindowSize: '03' }) as ThreeDS2Challenge;

            expect((actionComponent.constructor as typeof ThreeDS2Challenge).type).toBe('threeDS2Challenge');
            expect(actionComponent.props.elementRef).not.toBeDefined();
            expect(actionComponent.props.statusType).toEqual('custom');
            expect(actionComponent.props.challengeWindowSize).toEqual('03');
            // @ts-ignore showSpinner should be undefined for threeDS2Challenge
            expect(actionComponent.props.showSpinner).not.toBeDefined();
        });

        test('should call (global) onAdditionalDetails with correct params when the action object (= a UIElement) calls onComplete', async () => {
            const onAdditionalDetails = jest.fn().mockName('onAdditionalDetailsGlobal');
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                onAdditionalDetails
            });
            await checkout.initialize();

            AdyenCheckout.register(BCMCMobileElement);
            const paymentAction = checkout.createFromAction({
                paymentMethodType: 'bcmc_mobile_QR',
                qrCodeData: 'BEP://1bcmc-test.adyen.com/pal/bep$ZTHYT3DHKVXYJ3GHBQNNCX4M',
                type: 'qrCode',
                paymentData: 'test'
            });

            // @ts-ignore onActionComplete is not public method, although we call it here to test the callback (equates to UIElement.onActionComplete)
            paymentAction.onActionComplete({});

            expect(onAdditionalDetails).toHaveBeenCalledWith(
                {},
                expect.any(BCMCMobileElement),
                expect.objectContaining({
                    resolve: expect.any(Function),
                    reject: expect.any(Function)
                })
            );
        });
    });

    describe('Props order', () => {
        const onAdditionalDetailsGlobal = jest.fn().mockName('onAdditionalDetailsGlobal');
        const onAdditionalDetailsComponent = jest.fn().mockName('onAdditionalDetailsComponent');
        const onAdditionalDetailsPaymentMethodConfig = jest.fn().mockName('onAdditionalDetailsPaymentMethodConfig');
        const onAdditionalDetailsCreateFromAction = jest.fn().mockName('onSubmitMockComponent');

        test('should use Component property instead of the global one', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                onAdditionalDetails: onAdditionalDetailsGlobal
            });
            await checkout.initialize();

            // @ts-ignore it's just a test
            const comp = new Ach(checkout, {
                onAdditionalDetails: onAdditionalDetailsComponent
            });

            expect(comp.props.onAdditionalDetails).toBe(onAdditionalDetailsComponent);
        });

        test('should use global property as the Component property is omitted', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                onAdditionalDetails: onAdditionalDetailsGlobal
            });
            await checkout.initialize();

            const comp = new Ach(checkout);

            expect(comp.props.onAdditionalDetails).toBe(onAdditionalDetailsGlobal);
        });

        test('should use prop from "paymentMethodsConfiguration" instead of global and local Component properties', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                analytics: { enabled: false },
                clientKey: 'test_123456',
                paymentMethodsResponse: {
                    paymentMethods: [
                        {
                            name: 'ACH Direct Debit',
                            type: 'ach'
                        }
                    ]
                },
                onAdditionalDetails: onAdditionalDetailsGlobal
            });

            await checkout.initialize();

            const dropin = new Dropin(checkout, {
                onAdditionalDetails: onAdditionalDetailsComponent,
                paymentMethodComponents: [Ach],
                paymentMethodsConfiguration: {
                    ach: {
                        onAdditionalDetails: onAdditionalDetailsPaymentMethodConfig
                    }
                }
            });

            render(dropin.render());
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            const ach = dropin.dropinRef?.state.elements[0];

            expect(ach?.props.onAdditionalDetails).toBe(onAdditionalDetailsPaymentMethodConfig);
        });

        test('createFromAction - should use local onAdditionalDetails property instead of global configuration property', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                onAdditionalDetails: onAdditionalDetailsGlobal
            });
            await checkout.initialize();

            AdyenCheckout.register(BCMCMobileElement);
            const paymentAction = checkout.createFromAction(
                {
                    paymentMethodType: 'bcmc_mobile_QR',
                    qrCodeData: 'BEP://1bcmc-test.adyen.com/pal/bep$ZTHYT3DHKVXYJ3GHBQNNCX4M',
                    type: 'qrCode',
                    paymentData: 'test'
                },
                { onAdditionalDetails: onAdditionalDetailsCreateFromAction }
            );

            expect(paymentAction.props.onAdditionalDetails).toBe(onAdditionalDetailsCreateFromAction);

            // @ts-ignore onActionComplete is not public method, although we call it here to test the callback
            paymentAction.onActionComplete({});

            expect(onAdditionalDetailsCreateFromAction).toHaveBeenCalledWith(
                {},
                expect.any(BCMCMobileElement),
                expect.objectContaining({
                    resolve: expect.any(Function),
                    reject: expect.any(Function)
                })
            );

            expect(onAdditionalDetailsGlobal).not.toHaveBeenCalled();
        });
    });

    describe('update()', () => {
        describe('Amount update', () => {
            test('should update the amount for multiple components', async () => {
                const initialAmount = { currency: 'USD', value: 5000 };

                const checkout = new AdyenCheckout({
                    amount: initialAmount,
                    countryCode: 'US',
                    environment: 'test',
                    clientKey: 'test_123456',
                    analytics: { enabled: false }
                });
                await checkout.initialize();

                const component1 = new Redirect(checkout);
                const component2 = new Redirect(checkout);

                expect(checkout.options.amount).toEqual(initialAmount);
                expect(component1.props.amount).toEqual(initialAmount);
                expect(component2.props.amount).toEqual(initialAmount);

                const spy1 = jest.spyOn(component1, 'updateAmount');
                const spy2 = jest.spyOn(component2, 'updateAmount');

                const newAmount = { currency: 'EUR', value: 1000 };

                await checkout.update({ amount: newAmount }, { shouldReinitializeCheckout: false });

                expect(spy1).toHaveBeenCalledWith(newAmount, undefined);
                expect(spy2).toHaveBeenCalledWith(newAmount, undefined);

                expect(checkout.options.amount).toEqual(newAmount);
                expect(component1.props.amount).toEqual(newAmount);
                expect(component2.props.amount).toEqual(newAmount);
            });

            test('should not update the amount if it is invalid', async () => {
                console.warn = jest.fn();

                const initialAmount = { currency: 'USD', value: 5000 };
                const checkout = new AdyenCheckout({
                    amount: initialAmount,
                    countryCode: 'US',
                    environment: 'test',
                    clientKey: 'test_123456',
                    analytics: { enabled: false }
                });
                await checkout.initialize();

                const component = new Redirect(checkout);
                const spy = jest.spyOn(component, 'updateAmount');

                const newAmount = { currency: '', value: 100 };

                await checkout.update({ amount: newAmount }, { shouldReinitializeCheckout: false });

                expect(spy).not.toHaveBeenCalled();

                expect(checkout.options.amount).toEqual(initialAmount);
                expect(component.props.amount).toEqual(initialAmount);

                expect(console.warn).toHaveBeenCalledWith('Core update(): Update canceled. Invalid amount object');
            });

            test('should not update the secondary amount if it is invalid', async () => {
                console.warn = jest.fn();

                const initialAmount = { currency: 'USD', value: 5000 };
                const checkout = new AdyenCheckout({
                    amount: initialAmount,
                    countryCode: 'US',
                    environment: 'test',
                    clientKey: 'test_123456',
                    analytics: { enabled: false }
                });
                await checkout.initialize();

                const component = new Redirect(checkout);
                const spy = jest.spyOn(component, 'updateAmount');

                const newAmount = { currency: 'USD', value: 100 };
                const secondaryAmount = { currency: '', value: 100 };

                await checkout.update({ amount: newAmount, secondaryAmount }, { shouldReinitializeCheckout: false });

                expect(spy).not.toHaveBeenCalled();

                expect(checkout.options.secondaryAmount).toBeUndefined();
                expect(component.props.secondaryAmount).toBeUndefined();

                expect(console.warn).toHaveBeenCalledWith('Core update(): Update canceled. Invalid secondary amount object');
            });

            test('should keep the current amount when only the secondary amount is updated', async () => {
                const initialAmount = { currency: 'USD', value: 5000 };
                const checkout = new AdyenCheckout({
                    amount: initialAmount,
                    countryCode: 'US',
                    environment: 'test',
                    clientKey: 'test_123456',
                    analytics: { enabled: false }
                });
                await checkout.initialize();

                const component = new Redirect(checkout);
                const spy = jest.spyOn(component, 'updateAmount');

                const secondaryAmount = { currency: 'EUR', value: 4500 };

                await checkout.update({ secondaryAmount }, { shouldReinitializeCheckout: false });

                expect(spy).toHaveBeenCalledWith(initialAmount, secondaryAmount);
                expect(checkout.options.amount).toEqual(initialAmount);
                expect(checkout.options.secondaryAmount).toEqual(secondaryAmount);
                expect(component.props.secondaryAmount).toEqual(secondaryAmount);
            });

            test('should not update the secondary amount if there is no amount to pair it with', async () => {
                const checkout = new AdyenCheckout({
                    countryCode: 'US',
                    environment: 'test',
                    clientKey: 'test_123456',
                    analytics: { enabled: false }
                });
                await checkout.initialize();

                const component = new Redirect(checkout);
                const spy = jest.spyOn(component, 'updateAmount');

                await checkout.update({ secondaryAmount: { currency: 'EUR', value: 4500 } }, { shouldReinitializeCheckout: false });

                expect(spy).not.toHaveBeenCalled();
                expect(checkout.options.secondaryAmount).toBeUndefined();
                expect(component.props.secondaryAmount).toBeUndefined();
            });
        });

        test('should update all components under main instance', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                analytics: { enabled: false }
            });
            await checkout.initialize();

            const component = new Dropin(checkout).mount('body');
            const spy = jest.spyOn(component, 'update');

            await checkout.update();

            expect(spy).toHaveBeenCalled();
        });

        test('should update the payment method list for the advanced flow', async () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'xxxx'
            });
            await checkout.initialize();

            expect(checkout.paymentMethodsResponse).toHaveProperty('paymentMethods', []);

            const paymentMethodsResponse = { paymentMethods: [{ name: 'Credit Card', type: 'scheme', brands: ['visa'] }] };

            await checkout.update({ paymentMethodsResponse });

            expect(checkout.paymentMethodsResponse.paymentMethods).toMatchObject([
                { name: 'Credit Card', type: 'scheme', brands: ['visa'], _id: expect.any(String) }
            ]);
        });
    });

    describe('Customizing URLs (PBL use-case)', () => {
        test('should use custom checkoutshopper URL url if available', () => {
            const checkout = new AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                _environmentUrls: {
                    api: 'https://localhost:8080/checkoutshopper/'
                },
                // Core rejects a 'test'/'live' prefixed key when the api URL does not contain that prefix
                clientKey: 'xxxx'
            });

            expect(checkout.loadingContext).toBe('https://localhost:8080/checkoutshopper/');
        });
    });

    describe('Initialising without a countryCode', () => {
        test('[advanced flow] should throw an error if core is initialized without countryCode', () => {
            const core = new AdyenCheckout({
                environment: 'test',
                _environmentUrls: {
                    api: 'https://localhost:8080/checkoutshopper/'
                },
                // Core rejects a 'test'/'live' prefixed key when the api URL does not contain that prefix
                clientKey: 'xxxx'
            });

            void expect(async () => await core.initialize()).rejects.toThrow('You must specify a countryCode');
        });

        test('[sessions flow] should throw an error if Session setup does not return a countryCode', () => {
            const { countryCode, ...responseWithoutCountryCode } = sessionSetupResponseMock;
            setupSessionSpy.mockResolvedValueOnce({ ...responseWithoutCountryCode });

            const checkout = new AdyenCheckout({
                environment: 'test',
                clientKey: 'test_123456',
                session: { id: 'session-id', sessionData: 'session-data' }
            });

            void expect(async () => await checkout.initialize()).rejects.toThrow('You must specify a countryCode');
        });

        test('[sessions flow] should not throw an error if core is initialized without countryCode but Session setup returns it', async () => {
            const checkout = new AdyenCheckout({
                environment: 'test',
                clientKey: 'test_123456',
                session: { id: 'session-id', sessionData: 'session-data' }
            });

            await expect(checkout.initialize()).resolves.toBe(checkout);
            expect(checkout.options.countryCode).toBe('US');
        });
    });

    describe('processPayment', () => {
        const paymentData = { paymentMethod: { type: 'scheme' }, clientStateDataIndicator: true as const };
        const mockOnPaymentCompleted = jest.fn();
        const mockOnPaymentFailed = jest.fn();
        const mockOnOrderUpdated = jest.fn();
        const mockOnAction = jest.fn();
        const mockOnError = jest.fn();

        beforeEach(() => {
            jest.clearAllMocks();
        });

        test('calls onError with IMPLEMENTATION_ERROR when no session is configured', async () => {
            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                environment: 'test',
                exposeLibraryMetadata: false,
                onError: mockOnError
            });
            await core.initialize();
            core.processPayment(paymentData);
            expect(mockOnError).toHaveBeenCalledWith(expect.objectContaining({ name: 'IMPLEMENTATION_ERROR' }));
        });

        test('calls onPaymentCompleted for a successful payment', async () => {
            const submitPaymentRes = { resultCode: 'Authorised' as const, sessionData: 'dummySessionData', sessionResult: 'dummySessionResult' };
            jest.spyOn(Session.prototype, 'submitPayment').mockResolvedValueOnce(submitPaymentRes);

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onError: mockOnError
            });
            await core.initialize();
            core.processPayment(paymentData);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnPaymentCompleted).toHaveBeenCalledWith(submitPaymentRes);
        });

        test('calls onAction when response contains an action', async () => {
            const submitPaymentRes = {
                resultCode: 'RedirectShopper' as const,
                sessionData: 'dummySessionData',
                action: { type: 'redirect', paymentMethodType: 'ideal', paymentData: 'mock' },
                sessionResult: 'dummySessionResult'
            };
            // @ts-ignore: testing
            jest.spyOn(Session.prototype, 'submitPayment').mockResolvedValueOnce(submitPaymentRes);

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onAction: mockOnAction,
                onPaymentCompleted: mockOnPaymentCompleted,
                onError: mockOnError
            });
            await core.initialize();
            jest.spyOn(core, 'createFromAction').mockReturnValue({} as any);
            core.processPayment(paymentData);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnAction).toHaveBeenCalled();
            expect(mockOnPaymentCompleted).not.toHaveBeenCalled();
        });

        test('calls onError with IMPLEMENTATION_ERROR when response has an action but onAction is not configured', async () => {
            const submitPaymentRes = {
                resultCode: 'RedirectShopper' as const,
                sessionData: 'dummySessionData',
                action: { type: 'redirect', paymentMethodType: 'ideal', paymentData: 'mock' },
                sessionResult: 'dummySessionResult'
            };
            // @ts-ignore: testing
            jest.spyOn(Session.prototype, 'submitPayment').mockResolvedValueOnce(submitPaymentRes);

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onError: mockOnError
            });
            await core.initialize();
            core.processPayment(paymentData);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnError).toHaveBeenCalledWith(expect.objectContaining({ name: 'IMPLEMENTATION_ERROR' }));
            expect(mockOnPaymentCompleted).not.toHaveBeenCalled();
        });

        test('calls onPaymentFailed when the payment is refused', async () => {
            const submitPaymentRes = { resultCode: 'Refused' as const, sessionData: 'dummySessionData' };
            // @ts-ignore: testing purpose
            jest.spyOn(Session.prototype, 'submitPayment').mockResolvedValueOnce(submitPaymentRes);

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onPaymentFailed: mockOnPaymentFailed,
                onError: mockOnError
            });
            await core.initialize();
            core.processPayment(paymentData);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnPaymentFailed).toHaveBeenCalledWith(submitPaymentRes);
            expect(mockOnPaymentCompleted).not.toHaveBeenCalled();
        });

        test('calls onOrderUpdated when response has a remaining amount, and does not call onPaymentCompleted', async () => {
            const order = {
                orderData: 'mock-order-data',
                pspReference: 'mock-psp',
                remainingAmount: { value: 500, currency: 'USD' }
            };
            const submitPaymentRes = { resultCode: 'Authorised' as const, sessionData: 'dummySessionData', order };
            // @ts-ignore: testing
            jest.spyOn(Session.prototype, 'submitPayment').mockResolvedValueOnce(submitPaymentRes);

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onOrderUpdated: mockOnOrderUpdated,
                onError: mockOnError
            });
            await core.initialize();
            // submitPayment is mocked, so emulate the session storing the new data blob
            (core.session as unknown as { data: string }).data = 'dummySessionData';
            core.processPayment(paymentData);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnOrderUpdated).toHaveBeenCalledWith({ order, sessionData: 'dummySessionData' });
            expect(mockOnPaymentCompleted).not.toHaveBeenCalled();
        });
    });

    describe('submitDetails', () => {
        const details = { details: { redirectResult: 'dummy-redirect-result' } };
        const mockOnPaymentCompleted = jest.fn();
        const mockOnError = jest.fn();
        const mockAfterAdditionalDetails = jest.fn();

        test('calls onPaymentCompleted for the successful payment', async () => {
            const submitDetailsRes = { resultCode: 'Authorised', sessionData: 'dummySessionData' };
            // @ts-ignore: testing purpose
            jest.spyOn(Session.prototype, 'submitDetails').mockImplementation(() => {
                return Promise.resolve(submitDetailsRes);
            });

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onError: mockOnError
            });
            await core.initialize();
            core.submitDetails(details);
            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();
            expect(mockOnPaymentCompleted).toHaveBeenCalledWith(submitDetailsRes);
        });

        test('calls afterAdditionalDetails if there is an action from the response that needs to be exposed', async () => {
            const submitDetailsRes = {
                resultCode: 'RedirectShopper',
                sessionData: 'dummySessionData',
                action: {
                    paymentData: 'mockPaymentData',
                    paymentMethodType: 'paybybank_pix',
                    type: 'redirect'
                }
            };
            // @ts-ignore test purpose
            jest.spyOn(Session.prototype, 'submitDetails').mockImplementation(() => {
                return Promise.resolve(submitDetailsRes);
            });

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                session: { id: 'session-id' },
                environment: 'test',
                exposeLibraryMetadata: false,
                onPaymentCompleted: mockOnPaymentCompleted,
                onError: mockOnError,
                afterAdditionalDetails: mockAfterAdditionalDetails
            });

            await core.initialize();
            core.modules = setupCoreMock().modules;
            core.submitDetails(details);

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            expect(mockAfterAdditionalDetails).toHaveBeenCalled();
        });

        test('calls onAdditionalDetails without a component on the advanced flow', async () => {
            const onAdditionalDetails = jest.fn((_state, _component, actions) => actions.resolve({ resultCode: 'Authorised' }));
            const onPaymentCompleted = jest.fn();

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                environment: 'test',
                analytics: { enabled: false },
                onAdditionalDetails,
                onPaymentCompleted
            });
            await core.initialize();
            core.submitDetails(details);

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            expect(onAdditionalDetails).toHaveBeenCalledWith(
                { data: details },
                undefined,
                expect.objectContaining({ resolve: expect.any(Function) })
            );
            expect(onPaymentCompleted).toHaveBeenCalledWith({ resultCode: 'Authorised' });
        });

        test('calls onError with IMPLEMENTATION_ERROR when neither onAdditionalDetails nor a session is configured', async () => {
            const onError = jest.fn();
            const onPaymentCompleted = jest.fn();

            const core = new AdyenCheckout({
                countryCode: 'US',
                clientKey: 'test_CLIENT_KEY',
                environment: 'test',
                analytics: { enabled: false },
                onError,
                onPaymentCompleted
            });
            await core.initialize();
            core.submitDetails(details);

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            expect(onError).toHaveBeenCalledWith(expect.objectContaining({ name: 'IMPLEMENTATION_ERROR' }));
            expect(onPaymentCompleted).not.toHaveBeenCalled();
        });
    });
});
