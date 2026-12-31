import { screen, render, fireEvent, waitFor, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { mock } from 'jest-mock-extended';

import { AdyenCheckout } from '../../index';
import ThreeDS2DeviceFingerprint from '../ThreeDS2/ThreeDS2DeviceFingerprint';
import ThreeDS2Challenge from '../ThreeDS2/ThreeDS2Challenge';
import Dropin from './Dropin';
import type { DropinComponent } from './components/DropinComponent';
import Fastlane from '../PayPalFastlane';
import Card from '../Card';
import Giftcard from '../Giftcard';
import PaypalElement from '../PayPal';
import ANCV from '../ANCV';
import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import { SRPanel } from '../../core/Errors/SRPanel';

import type { CoreConfiguration, ICore } from '../../core/types';
import type { Order, OrderStatus, PaymentActionsType, PaymentAmount } from '../../types/global-types';
import type UIElement from '../internal/UIElement/UIElement';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import { mockSecuredFieldsConfigured } from '../../../config/testMocks/secured-fields-mock';
import { InfoEventType } from '../../core/Analytics/events/AnalyticsInfoEvent';
import PaymentMethods from '../../core/ProcessResponse/PaymentMethods';
import getOrderStatus from '../../core/Services/order-status';
import type CheckoutSession from '../../core/CheckoutSession';

jest.mock('../../core/Services/order-status');
jest.mock('../internal/SecuredFields/lib/CSF');

async function createAdyenCheckout(configuration) {
    return await AdyenCheckout(configuration);
}

function getAdyenCheckoutConfiguration(config?): CoreConfiguration {
    return {
        amount: {
            value: 2999,
            currency: 'USD'
        },
        countryCode: 'US',
        environment: 'test',
        clientKey: 'test_123456',
        analytics: { enabled: false },
        paymentMethodsResponse: {
            paymentMethods: [
                { name: 'AliPay', type: 'alipay' },
                { name: 'KakaoPay', type: 'kakaopay' },
                { name: 'Paytm', type: 'paytm' }
            ]
        },
        risk: {
            enabled: false
        },
        ...config
    };
}

describe('Dropin', () => {
    let checkout: ICore;
    let configObj: any;

    beforeEach(async () => {
        configObj = getAdyenCheckoutConfiguration();
        checkout = await AdyenCheckout(configObj);
    });

    describe('Configuration "disableFinalAnimation"', () => {
        test('should not set the Dropin status if disableFinalAnimation is set to true', () => {
            const dropin = new Dropin(checkout, { disableFinalAnimation: true });
            const setStatusMock = jest.fn();
            dropin.dropinRef = mock<DropinComponent>({ setStatus: setStatusMock });
            dropin.displayFinalAnimation('success');

            expect(dropin.props.disableFinalAnimation).toBeTruthy();
            expect(setStatusMock).toHaveBeenCalledTimes(0);
        });

        test('should set the Dropin final status if configuration is not provided', () => {
            const dropin = new Dropin(checkout);
            const setStatusMock = jest.fn();
            dropin.dropinRef = mock<DropinComponent>({ setStatus: setStatusMock });
            dropin.displayFinalAnimation('success');

            expect(dropin.props.disableFinalAnimation).toBeFalsy();
            expect(setStatusMock).toHaveBeenCalledWith('success');
            expect(setStatusMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('isValid', () => {
        test('should fail if no activePaymentMethod', () => {
            const dropin = new Dropin(checkout);
            expect(dropin.isValid).toEqual(false);
        });
    });

    describe('showValidation', () => {
        test('should call showValidation on the active payment method', () => {
            const dropin = new Dropin(checkout);
            const showValidation = jest.fn();
            dropin.dropinRef = {
                state: { activePaymentMethod: { showValidation } as unknown as UIElement }
            } as unknown as DropinComponent;
            expect(dropin.showValidation()).toBe(dropin);
            expect(showValidation).toHaveBeenCalledTimes(1);
        });

        test('should return the dropin without throwing when dropinRef is null', () => {
            const dropin = new Dropin(checkout);
            expect(dropin.dropinRef).toBeNull();
            expect(dropin.showValidation()).toBe(dropin);
        });
    });

    describe('data', () => {
        test('should return null if no activePaymentMethod', () => {
            const dropin = new Dropin(checkout);
            expect(dropin.data).toBeNull();
        });

        test('should return the active payment method data', () => {
            const dropin = new Dropin(checkout);
            const paymentMethodData = { paymentMethod: { type: 'scheme' } };
            jest.spyOn(dropin, 'activePaymentMethod', 'get').mockReturnValue(mock<UIElement>({ data: paymentMethodData }));
            expect(dropin.data).toEqual(paymentMethodData);
        });
    });

    describe('submit', () => {
        test('should fail if no activePaymentMethod', () => {
            const dropin = new Dropin(checkout);
            expect(() => dropin.submit()).toThrow();
        });
    });

    describe('closeActivePaymentMethod', () => {
        test('should close the active payment method', async () => {
            const dropin = new Dropin(checkout);
            const { container } = render(dropin.render());
            const dropinScreen = within(container as HTMLElement);
            await waitFor(() => expect(dropinScreen.getByRole('button', { name: 'Continue to AliPay' })).toBeVisible());
            dropin.closeActivePaymentMethod();
            await waitFor(() => expect(dropinScreen.queryByRole('button', { name: 'Continue to AliPay' })).not.toBeInTheDocument());
            expect(dropin.activePaymentMethod).toBeNull();
        });
    });

    describe('handleAction() for "threeDS2" type', () => {
        test('should handle new fingerprint action', () => {
            const fingerprintAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                paymentMethodType: 'scheme',
                subtype: 'fingerprint',
                token: 'test',
                type: 'threeDS2' as PaymentActionsType
            };

            const dropin = new Dropin(checkout);

            dropin.handleAction(fingerprintAction);
            expect(dropin.componentFromAction).toBeInstanceOf(ThreeDS2DeviceFingerprint);
            expect(dropin.componentFromAction?.props).toMatchObject({ showSpinner: false, statusType: 'loading', isDropin: true });
        });

        test('should handle new challenge action', () => {
            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                subtype: 'challenge',
                token: 'xxx',
                type: 'threeDS2' as PaymentActionsType,
                paymentMethodType: 'scheme'
            };

            const dropin = new Dropin(checkout);

            dropin.handleAction(challengeAction);
            expect(dropin.componentFromAction).toBeInstanceOf(ThreeDS2Challenge);
            expect(dropin.componentFromAction?.props).toMatchObject({ statusType: 'custom', isDropin: true, size: '02' });
        });

        test('new challenge action gets challengeWindowSize from paymentMethodsConfiguration', async () => {
            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                subtype: 'challenge',
                token: 'xxx',
                type: 'threeDS2' as PaymentActionsType,
                paymentMethodType: 'scheme'
            };

            const checkout = await AdyenCheckout({
                countryCode: 'US',
                environment: 'test',
                clientKey: 'test_123456',
                analytics: { enabled: false }
            });

            const dropin = new Dropin(checkout, { paymentMethodsConfiguration: { card: { challengeWindowSize: '02' } } });
            jest.spyOn(dropin, 'activePaymentMethod', 'get').mockReturnValue(
                mock<UIElement & { props: { challengeWindowSize?: string }; updateWithAction?: undefined }>({
                    props: { challengeWindowSize: '02' },
                    updateWithAction: undefined
                })
            );

            dropin.handleAction(challengeAction);
            expect(dropin.componentFromAction).toBeInstanceOf(ThreeDS2Challenge);
            expect(dropin.componentFromAction?.props).toMatchObject({ challengeWindowSize: '02' });
        });

        test('new challenge action gets challengeWindowSize from handleAction config', () => {
            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                subtype: 'challenge',
                token: 'xxx',
                type: 'threeDS2' as PaymentActionsType,
                paymentMethodType: 'scheme'
            };

            const dropin = new Dropin(checkout);

            dropin.handleAction(challengeAction, {
                challengeWindowSize: '03'
            });
            expect(dropin.componentFromAction).toBeInstanceOf(ThreeDS2Challenge);
            expect(dropin.componentFromAction?.props).toMatchObject({ challengeWindowSize: '03' });
        });
    });

    describe('handleAction() for payment methods implementing updateWithAction', () => {
        test('should let the activePaymentMethod handle the action', () => {
            const dropin = new Dropin(checkout);
            const updateWithAction = jest.fn();
            jest.spyOn(dropin, 'activePaymentMethod', 'get').mockReturnValue(mock<PaypalElement>({ updateWithAction }));
            const sdkAction = { type: 'sdk' as PaymentActionsType, paymentMethodType: 'paypal', sdkData: { token: 'token' } };
            expect(dropin.handleAction(sdkAction)).toBeNull();
            expect(updateWithAction).toHaveBeenCalledWith(sdkAction);
            expect(dropin.componentFromAction).toBeUndefined();
        });

        test('should create an action component when the action type is "redirect"', () => {
            const dropin = new Dropin(checkout);
            const updateWithAction = jest.fn();
            jest.spyOn(dropin, 'activePaymentMethod', 'get').mockReturnValue(mock<PaypalElement>({ updateWithAction }));
            const redirectAction = {
                type: 'redirect' as PaymentActionsType,
                paymentMethodType: 'paypal',
                url: 'https://checkoutshopper-test.adyen.com/checkoutshopper/redirect',
                method: 'GET'
            };
            dropin.handleAction(redirectAction);
            expect(updateWithAction).not.toHaveBeenCalled();
            expect(dropin.componentFromAction).toBeDefined();
        });
    });

    describe('Instant Payments feature', () => {
        test('formatProps formats instantPaymentTypes removing duplicates and invalid values', () => {
            // @ts-ignore Testing invalid interface
            const dropin = new Dropin(checkout, { instantPaymentTypes: ['paywithgoogle', 'paywithgoogle', 'paypal', 'alipay'] });
            expect(dropin.props.instantPaymentTypes).toStrictEqual(['paywithgoogle']);
        });
    });

    describe('Payment status', () => {
        test('should show a spinner until the payment methods availability is resolved', async () => {
            let resolveIsAvailable: () => void = () => {};
            const isAvailable = new Promise<void>(resolve => {
                resolveIsAvailable = resolve;
            });
            const dropin = new Dropin(checkout);
            const isAvailableSpy = jest.spyOn(Object.getPrototypeOf(Dropin.prototype), 'isAvailable').mockReturnValue(isAvailable);

            render(dropin.render());
            isAvailableSpy.mockRestore();
            expect(screen.getByTestId('spinner')).toBeInTheDocument();
            expect(screen.queryByRole('radio')).not.toBeInTheDocument();

            resolveIsAvailable();
            expect(await screen.findAllByRole('radio')).toHaveLength(3);
            expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();
        });

        test('should show success status', async () => {
            const dropin = new Dropin(checkout);
            render(dropin.render());
            expect(await screen.findAllByRole('radio')).toBeTruthy();
            dropin.setStatus('success');
            expect(await screen.findByText(/Payment Successful/i)).toBeTruthy();
        });

        test('should show Error status', async () => {
            const dropin = new Dropin(checkout);
            render(dropin.render());
            expect(await screen.findAllByRole('radio')).toBeTruthy();
            dropin.setStatus('error');
            expect(await screen.findByText(/An unknown error occurred/i)).toBeTruthy();
        });

        test('should show the Error status when preparing Drop-in data fails', async () => {
            (getOrderStatus as jest.Mock).mockRejectedValueOnce(new Error('Network request failed'));

            const dropin = new Dropin(checkout, { order: { orderData: 'xxx', pspReference: 'yyy' } });
            render(dropin.render());

            expect(await screen.findByText(/An unknown error occurred/i)).toBeTruthy();
            expect(screen.queryByText(/Network request failed/i)).not.toBeInTheDocument();
        });
    });

    describe('Complying with local regulations', () => {
        test('Default values for openFirstPaymentMethod & openFirstStoredPaymentMethod are true', () => {
            const dropin = new Dropin(checkout);

            expect(dropin.props.openFirstPaymentMethod).toBe(true);
            expect(dropin.props.openFirstStoredPaymentMethod).toBe(true);
        });

        test('when countryCode is Finland openFirstPaymentMethod & openFirstStoredPaymentMethod should be false by default', () => {
            checkout.options.countryCode = 'FI';

            const dropin = new Dropin(checkout);

            expect(dropin.props.openFirstPaymentMethod).toBe(false);
            expect(dropin.props.openFirstStoredPaymentMethod).toBe(false);
        });

        test('if openFirstPaymentMethod & openFirstStoredPaymentMethod are set by merchant then these values should be used', () => {
            checkout.options.countryCode = 'FI';

            const dropin = new Dropin(checkout, { openFirstPaymentMethod: true, openFirstStoredPaymentMethod: true });

            expect(dropin.props.openFirstPaymentMethod).toBe(true);
            expect(dropin.props.openFirstStoredPaymentMethod).toBe(true);
        });
    });

    describe('Open specific payment method', () => {
        test('should open specific payment method if configured', async () => {
            const dropin = new Dropin(checkout, { openPaymentMethod: { type: 'paytm' } });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: 'Continue to Paytm' })).toBeVisible());
        });

        test('should open the first payment method by default', async () => {
            const dropin = new Dropin(checkout);
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: 'Continue to AliPay' })).toBeVisible());
        });

        test('should not open any payment method if configured', async () => {
            const dropin = new Dropin(checkout, { openFirstPaymentMethod: false, openFirstStoredPaymentMethod: false });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.queryByRole('button', { name: /continue/i })).not.toBeInTheDocument());
        });
    });

    describe('Analytics', () => {
        test('should send the "render" event with drop-in config data', () => {
            const srPanel = mock<SRPanel>();

            const core = setupCoreMock();

            const dropin = new Dropin(core, {
                instantPaymentTypes: ['googlepay'],
                modules: { srPanel }
            });
            render(dropin.render());

            expect(core.modules.analytics.sendAnalytics).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: InfoEventType.rendered,
                    component: 'dropin',
                    configData: {
                        instantPaymentTypes: 'googlepay',
                        showPayButton: true
                    }
                })
            );

            jest.restoreAllMocks();
        });

        test('should report "dropin" flavor when created', () => {
            const core = setupCoreMock();
            const dropin = new Dropin(core, {});
            expect(dropin.core.modules.analytics.sendFlavor).toHaveBeenCalledWith('dropin');
        });

        test('should report all baseline PMs as unavailable on "ready" event when no component handles them', async () => {
            const core = setupCoreMock({
                paymentMethods: new PaymentMethods({
                    paymentMethods: [
                        { name: 'AliPay', type: 'alipay' },
                        { name: 'KakaoPay', type: 'kakaopay' }
                    ]
                })
            });

            const dropin = new Dropin(core);
            render(dropin.render());

            await waitFor(() =>
                expect(core.modules.analytics.sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.PaymentListDisplayed,
                        component: 'dropin',
                        availablePaymentMethods: [],
                        unavailablePaymentMethods: [
                            expect.objectContaining({ paymentMethodType: 'alipay', displayMode: 'regular' }),
                            expect.objectContaining({ paymentMethodType: 'kakaopay', displayMode: 'regular' })
                        ]
                    })
                )
            );
        });

        test('should not include PII fields on stored payment method entries on "ready" event', async () => {
            const core = setupCoreMock({
                paymentMethods: new PaymentMethods({
                    paymentMethods: [],
                    storedPaymentMethods: [
                        {
                            id: 'stored-1',
                            type: 'scheme',
                            name: 'Visa',
                            supportedShopperInteractions: ['Ecommerce'],
                            lastFour: '1234',
                            holderName: 'John Doe',
                            shopperEmail: 'john@example.com'
                        }
                    ]
                })
            });

            const dropin = new Dropin(core);
            render(dropin.render());

            await waitFor(() =>
                expect(core.modules.analytics.sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.PaymentListDisplayed,
                        component: 'dropin',
                        unavailablePaymentMethods: [{ paymentMethodType: 'scheme', displayMode: 'stored' }]
                    })
                )
            );
        });

        test('should emit the "ready" event exactly once per mount', async () => {
            const core = setupCoreMock();
            const dropin = new Dropin(core);
            render(dropin.render());

            await waitFor(() =>
                expect(core.modules.analytics.sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({ type: InfoEventType.PaymentListDisplayed })
                )
            );

            const readyCallCount = jest
                .mocked(core.modules.analytics.sendAnalytics)
                .mock.calls.filter(([event]) => (event as { type?: InfoEventType }).type === InfoEventType.PaymentListDisplayed).length;
            expect(readyCallCount).toBe(1);
        });

        test('should report filtered-out stored PMs as unavailable and kept ones as rendered in the "ready" event', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [],
                    storedPaymentMethods: [
                        {
                            id: 'stored-visa',
                            type: 'scheme',
                            name: 'VISA',
                            brand: 'visa',
                            lastFour: '1111',
                            expiryMonth: '03',
                            expiryYear: '2030',
                            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
                        },
                        {
                            id: 'stored-mc',
                            type: 'scheme',
                            name: 'Mastercard',
                            brand: 'mc',
                            lastFour: '4444',
                            expiryMonth: '12',
                            expiryYear: '2028',
                            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
                        },
                        {
                            id: 'stored-ach',
                            type: 'ach',
                            name: 'ACH Direct Debit',
                            supportedShopperInteractions: ['Ecommerce']
                        }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const sendAnalyticsSpy = jest.spyOn(checkout.modules.analytics, 'sendAnalytics');

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Card],
                filterStoredPaymentMethods: pms => pms.filter(pm => pm.type === 'scheme')
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() =>
                expect(sendAnalyticsSpy).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.PaymentListDisplayed,
                        component: 'dropin',
                        availablePaymentMethods: [
                            { paymentMethodType: 'scheme', brands: ['visa'], displayMode: 'stored' },
                            { paymentMethodType: 'scheme', brands: ['mc'], displayMode: 'stored' }
                        ],
                        unavailablePaymentMethods: [{ paymentMethodType: 'ach', displayMode: 'stored' }]
                    })
                )
            );
        });

        test('should report paymentMethods in render order, not API response order', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [],
                    storedPaymentMethods: [
                        {
                            id: 'stored-visa',
                            type: 'scheme',
                            name: 'VISA',
                            brand: 'visa',
                            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
                        },
                        {
                            id: 'stored-mc',
                            type: 'scheme',
                            name: 'Mastercard',
                            brand: 'mc',
                            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
                        }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const sendAnalyticsSpy = jest.spyOn(checkout.modules.analytics, 'sendAnalytics');

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Card],
                filterStoredPaymentMethods: pms => [...pms].reverse()
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() =>
                expect(sendAnalyticsSpy).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.PaymentListDisplayed,
                        component: 'dropin',
                        availablePaymentMethods: [
                            { paymentMethodType: 'scheme', brands: ['mc'], displayMode: 'stored' },
                            { paymentMethodType: 'scheme', brands: ['visa'], displayMode: 'stored' }
                        ]
                    })
                )
            );
        });

        test('should ignore properties injected via filterStoredPaymentMethods in the "ready" event', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [],
                    storedPaymentMethods: [
                        {
                            id: 'stored-visa',
                            type: 'scheme',
                            name: 'VISA',
                            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
                        }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const sendAnalyticsSpy = jest.spyOn(checkout.modules.analytics, 'sendAnalytics');

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Card],
                filterStoredPaymentMethods: pms => pms.map(pm => ({ ...pm, injectedField: 'should-be-ignored' }))
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() =>
                expect(sendAnalyticsSpy).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.PaymentListDisplayed,
                        component: 'dropin',
                        availablePaymentMethods: [{ paymentMethodType: 'scheme', displayMode: 'stored' }]
                    })
                )
            );
        });
    });

    describe('Dropin with Fastlane', () => {
        test('should render Fastlane if available and configured and should hide other payment methods', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [
                        { name: 'AliPay', type: 'alipay' },
                        { name: 'KakaoPay', type: 'kakaopay' },
                        { name: 'Fastlane', type: 'fastlane', brands: ['visa'] }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Fastlane],
                paymentMethodsConfiguration: {
                    fastlane: {
                        tokenId: 'xxx',
                        lastFour: '1111',
                        brand: 'visa',
                        email: 'email@adyen.com',
                        fastlaneSessionId: 'session-id'
                    }
                }
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: /Pay \$29.99/i })).toBeVisible());

            expect(screen.queryByText('AliPay')).not.toBeInTheDocument();
            expect(screen.queryByText('KakaoPay')).not.toBeInTheDocument();
            expect(screen.queryByTestId('payment-method-fastlane')).toBeVisible();
            expect(screen.queryByRole('button', { name: /Other payment methods/i })).toBeVisible();
        });

        test('should not return Fastlane if available and but not configured', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [
                        { name: 'AliPay', type: 'alipay' },
                        { name: 'KakaoPay', type: 'kakaopay' },
                        { name: 'Fastlane', type: 'fastlane', brands: ['visa'] }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Fastlane]
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: /Continue to AliPay/i })).toBeVisible());

            expect(screen.getByText('KakaoPay')).toBeVisible();
            expect(screen.queryByTestId('payment-method-fastlane')).toBeNull();
            expect(screen.queryByRole('button', { name: /Other payment methods/i })).toBeNull();
        });

        test('should remove Fastlane and display remaining payment methods once "Other payment methods" button is clicked', async () => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [
                        { name: 'AliPay', type: 'alipay' },
                        { name: 'KakaoPay', type: 'kakaopay' },
                        { name: 'Fastlane', type: 'fastlane', brands: ['visa'] }
                    ]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const user = userEvent.setup();

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Fastlane],
                paymentMethodsConfiguration: {
                    fastlane: {
                        tokenId: 'xxx',
                        lastFour: '1111',
                        brand: 'visa',
                        email: 'email@adyen.com',
                        fastlaneSessionId: 'session-id'
                    }
                }
            });
            render(dropin.render());

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: /Pay \$29.99/i })).toBeVisible());
            expect(screen.queryByTestId('payment-method-fastlane')).toBeVisible();
            expect(screen.queryByText('AliPay')).not.toBeInTheDocument();
            expect(screen.queryByText('KakaoPay')).not.toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: /Other payment methods/i }));

            expect(screen.queryByText('AliPay')).toBeVisible();
            expect(screen.queryByText('KakaoPay')).toBeVisible();
            expect(screen.queryByTestId('payment-method-fastlane')).toBeNull();
            expect(screen.queryByRole('button', { name: /Other payment methods/i })).toBeNull();
        });
    });

    describe('Detecting Enter key presses', () => {
        test('should see merchant defined onEnterKeyPressed callback fired', async () => {
            const onEnterKeyPressedMock = jest.fn();
            const config = getAdyenCheckoutConfiguration({
                onEnterKeyPressed: onEnterKeyPressedMock
            });
            const checkout = await createAdyenCheckout(config);

            render(new Dropin(checkout).mount('body'));

            const flushPromises = () => new Promise(process.nextTick);
            await flushPromises();

            await waitFor(() => expect(screen.getByRole('button', { name: 'Continue to AliPay' })).toBeVisible());

            const alipayHeader = screen.getByText('AliPay');
            fireEvent.keyDown(alipayHeader, { key: 'Enter', code: 'Enter', charCode: 13 });

            expect(onEnterKeyPressedMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('updateAmount()', () => {
        test('should update amount and propagate it to all payment method elements', async () => {
            const initialAmount = { value: 2999, currency: 'USD ' };
            const config = getAdyenCheckoutConfiguration({ amount: initialAmount });

            const checkout = await createAdyenCheckout(config);
            const dropin = new Dropin(checkout);
            render(dropin.render());

            await waitFor(() => expect(screen.getByRole('button', { name: 'Continue to AliPay' })).toBeVisible());

            expect(dropin.props.amount).toEqual(initialAmount);
            dropin.paymentMethodElements.forEach(element => {
                expect(element.props.amount).toEqual(initialAmount);
            });

            const newAmount = { value: 5000, currency: 'USD' };
            dropin.updateAmount(newAmount);

            expect(dropin.props.amount).toEqual(newAmount);
            dropin.paymentMethodElements.forEach(element => {
                expect(element.props.amount).toEqual(newAmount);
            });
        });
    });

    describe('Stored payment method removal', () => {
        const storedCard = {
            id: 'stored-card-1',
            type: 'scheme',
            name: 'VISA',
            brand: 'visa',
            lastFour: '1111',
            expiryMonth: '03',
            expiryYear: '2030',
            supportedShopperInteractions: ['Ecommerce', 'ContAuth']
        };

        const renderDropinWithStoredCard = async (onDisableStoredPaymentMethod?: jest.Mock) => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [],
                    storedPaymentMethods: [storedCard]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Card],
                showRemovePaymentMethodButton: true,
                openFirstStoredPaymentMethod: true,
                ...(onDisableStoredPaymentMethod && { onDisableStoredPaymentMethod })
            });
            const { container } = render(dropin.render());
            const dropinScreen = within(container as HTMLElement);
            await waitFor(() => expect(dropinScreen.getByRole('button', { name: 'Remove' })).toBeVisible());
            await userEvent.click(dropinScreen.getByRole('button', { name: 'Remove' }));
            await userEvent.click(dropinScreen.getByRole('button', { name: 'Yes, remove' }));
            return { dropin, dropinScreen };
        };

        test('should remove the stored payment method when onDisableStoredPaymentMethod resolves', async () => {
            const onDisableStoredPaymentMethod = jest.fn((_, resolve) => resolve());
            const { dropinScreen } = await renderDropinWithStoredCard(onDisableStoredPaymentMethod);
            await waitFor(() => expect(dropinScreen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument());
            expect(onDisableStoredPaymentMethod).toHaveBeenCalledWith('stored-card-1', expect.any(Function), expect.any(Function));
        });

        test('should keep the stored payment method when onDisableStoredPaymentMethod rejects', async () => {
            const onDisableStoredPaymentMethod = jest.fn((_, __, reject) => reject());
            const { dropinScreen } = await renderDropinWithStoredCard(onDisableStoredPaymentMethod);
            await waitFor(() => expect(onDisableStoredPaymentMethod).toHaveBeenCalledTimes(1));
            expect(dropinScreen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
        });

        test('should keep the stored payment method without throwing when onDisableStoredPaymentMethod is not provided', async () => {
            const { dropinScreen } = await renderDropinWithStoredCard();
            await waitFor(() => expect(dropinScreen.queryByRole('button', { name: 'Yes, remove' })).not.toBeInTheDocument());
            expect(dropinScreen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
        });
    });

    describe('Session-based order cancel', () => {
        test('should call session.cancelOrder when the order cancel button is clicked', async () => {
            const cancelOrderMock = jest.fn().mockResolvedValue({});

            const mockOrderStatus: OrderStatus = {
                expiresAt: '2030-01-01T00:00:00Z',
                pspReference: 'mockPsp',
                reference: 'mockRef',
                paymentMethods: [{ type: 'visa', lastFour: '1234', amount: { value: 1000, currency: 'EUR' } }],
                remainingAmount: { value: 0, currency: 'EUR' }
            };

            (getOrderStatus as jest.Mock).mockResolvedValue(mockOrderStatus);

            const config = getAdyenCheckoutConfiguration();
            const sessionCheckout = await createAdyenCheckout(config);

            const dropin = new Dropin(sessionCheckout, {
                order: { orderData: 'mockOrderData', pspReference: 'mockPsp' },
                // @ts-ignore test only
                session: { cancelOrder: cancelOrderMock }
            });

            render(dropin.render());

            await waitFor(() => expect(screen.getByRole('button', { name: /Remove/i })).toBeVisible());

            await userEvent.click(screen.getByRole('button', { name: /Remove/i }));

            expect(cancelOrderMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('Advanced flow order cancel', () => {
        const mockOrderStatus: OrderStatus = {
            expiresAt: '2030-01-01T00:00:00Z',
            pspReference: 'mockPsp',
            reference: 'mockRef',
            paymentMethods: [{ type: 'visa', lastFour: '1234', amount: { value: 1000, currency: 'EUR' } }],
            remainingAmount: { value: 0, currency: 'EUR' }
        };

        test('should call onOrderCancel with the sanitized order when the remove button is clicked', async () => {
            const onOrderCancelMock = jest.fn();
            (getOrderStatus as jest.Mock).mockResolvedValue(mockOrderStatus);
            const config = getAdyenCheckoutConfiguration({ onOrderCancel: onOrderCancelMock });
            const orderCheckout = await createAdyenCheckout(config);
            const dropin = new Dropin(orderCheckout, {
                order: { orderData: 'mockOrderData', pspReference: 'mockPsp' }
            });
            render(dropin.render());
            await waitFor(() => expect(screen.getByRole('button', { name: /Remove/i })).toBeVisible());
            await userEvent.click(screen.getByRole('button', { name: /Remove/i }));
            expect(onOrderCancelMock).toHaveBeenCalledTimes(1);
            expect(onOrderCancelMock).toHaveBeenCalledWith(
                { order: { orderData: 'mockOrderData', pspReference: 'mockPsp' } },
                expect.objectContaining({ resolve: expect.any(Function), reject: expect.any(Function) })
            );
        });

        test('should call handleAdvanceFlowPaymentMethodsUpdate with the resolved amount when onOrderCancel resolves', async () => {
            const amount = { value: 1000, currency: 'EUR' };
            const onOrderCancelMock = jest.fn((data, { resolve }) => resolve({ amount }));
            (getOrderStatus as jest.Mock).mockResolvedValue(mockOrderStatus);
            const config = getAdyenCheckoutConfiguration({ onOrderCancel: onOrderCancelMock });
            const orderCheckout = await createAdyenCheckout(config);
            const dropin = new Dropin(orderCheckout, {
                order: { orderData: 'mockOrderData', pspReference: 'mockPsp' }
            });
            const handleUpdateSpy = jest
                .spyOn(
                    dropin as unknown as {
                        handleAdvanceFlowPaymentMethodsUpdate: (order: Order | null, amount?: PaymentAmount) => Promise<void>;
                    },
                    'handleAdvanceFlowPaymentMethodsUpdate'
                )
                .mockResolvedValue(undefined);

            render(dropin.render());
            await waitFor(() => expect(screen.getByRole('button', { name: /Remove/i })).toBeVisible());
            await userEvent.click(screen.getByRole('button', { name: /Remove/i }));
            await waitFor(() => expect(handleUpdateSpy).toHaveBeenCalledWith(null, amount));
        });

        test('should not call onOrderCancel when the order has no pspReference', async () => {
            const onOrderCancelMock = jest.fn();
            const incompleteOrder: Order = { orderData: 'mockOrderData', pspReference: '' };
            (getOrderStatus as jest.Mock).mockResolvedValue(mockOrderStatus);
            const config = getAdyenCheckoutConfiguration({ onOrderCancel: onOrderCancelMock });
            const orderCheckout = await createAdyenCheckout(config);
            const dropin = new Dropin(orderCheckout, { order: incompleteOrder });
            render(dropin.render());
            await waitFor(() => expect(screen.getByRole('button', { name: /Remove/i })).toBeVisible());
            await userEvent.click(screen.getByRole('button', { name: /Remove/i }));
            expect(onOrderCancelMock).not.toHaveBeenCalled();
        });
    });

    describe('Gift card balance check', () => {
        type BalanceCheckResponse = { balance?: { value: number; currency: string } };

        const getDropinStatus = (dropin: Dropin) => dropin.dropinRef?.state.status.type;

        beforeEach(() => {
            mockSecuredFieldsConfigured();
        });

        const mountDropinWithGiftcard = async (onBalanceCheck: jest.Mock) => {
            const config = getAdyenCheckoutConfiguration({
                paymentMethodsResponse: {
                    paymentMethods: [{ name: 'Generic GiftCard', type: 'giftcard', brand: 'genericgiftcard' }]
                }
            });
            const checkout = await createAdyenCheckout(config);
            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [Giftcard],
                openFirstPaymentMethod: true,
                paymentMethodsConfiguration: { giftcard: { onBalanceCheck } }
            });

            render(dropin.render());

            const redeemButton = await screen.findByRole('button', { name: 'Redeem' });
            const giftcard = dropin.activePaymentMethod as Giftcard;
            // The card fields live in SecuredFields iframes, so validity is set directly
            giftcard.setState({ isValid: true });

            return { dropin, giftcard, redeemButton };
        };

        // While loading, the button content is aria-hidden, so it has no accessible name: keep hold of the element instead of re-querying it
        test('should disable the pay button while the balance check is pending', async () => {
            const onBalanceCheck = jest.fn();
            const { dropin, redeemButton } = await mountDropinWithGiftcard(onBalanceCheck);

            await userEvent.click(redeemButton);

            await waitFor(() => expect(redeemButton).toBeDisabled());
            expect(onBalanceCheck).toHaveBeenCalledTimes(1);
            expect(getDropinStatus(dropin)).toBe('loading');
        });

        test('should re-enable the pay button when onBalanceCheck rejects', async () => {
            const onBalanceCheck = jest.fn((resolve, reject) => reject());
            const { dropin, redeemButton } = await mountDropinWithGiftcard(onBalanceCheck);

            await userEvent.click(redeemButton);

            await waitFor(() => expect(onBalanceCheck).toHaveBeenCalledTimes(1));
            await waitFor(() => expect(redeemButton).toBeEnabled());
            expect(getDropinStatus(dropin)).toBe('ready');
        });

        test.each<[string, BalanceCheckResponse]>([
            ['has zero balance', { balance: { value: 0, currency: 'USD' } }],
            ['is in a different currency', { balance: { value: 5000, currency: 'EUR' } }],
            ['has no balance', {}]
        ])('should re-enable the pay button when the card %s', async (_, response) => {
            const onBalanceCheck = jest.fn(resolve => resolve(response));
            const { dropin, redeemButton } = await mountDropinWithGiftcard(onBalanceCheck);

            await userEvent.click(redeemButton);

            await waitFor(() => expect(onBalanceCheck).toHaveBeenCalledTimes(1));
            await waitFor(() => expect(redeemButton).toBeEnabled());
            expect(getDropinStatus(dropin)).toBe('ready');
        });

        test('should end in the ready status when the balance covers the full amount', async () => {
            const onBalanceCheck = jest.fn(resolve => resolve({ balance: { value: 5000, currency: 'USD' } }));
            const { dropin, redeemButton } = await mountDropinWithGiftcard(onBalanceCheck);

            await userEvent.click(redeemButton);

            await waitFor(() => expect(screen.getByRole('button', { name: /Pay \$29.99/i })).toBeEnabled());
            expect(getDropinStatus(dropin)).toBe('ready');
        });
    });

    describe('ANCV order creation', () => {
        const createdOrder: Order = { orderData: 'order-data', pspReference: 'order-psp' };

        const mountDropinWithANCV = async ({
            config,
            session,
            ancvConfiguration
        }: {
            config?: Partial<CoreConfiguration>;
            session?: CheckoutSession;
            ancvConfiguration?: Record<string, unknown>;
        }) => {
            const checkout = await createAdyenCheckout(
                getAdyenCheckoutConfiguration({ paymentMethodsResponse: { paymentMethods: [{ name: 'ANCV', type: 'ancv' }] }, ...config })
            );
            if (session) checkout.session = session;

            const dropin = new Dropin(checkout, {
                paymentMethodComponents: [ANCV],
                paymentMethodsConfiguration: { ancv: ancvConfiguration ?? {} }
            });

            render(dropin.render());

            // While loading, the button content is aria-hidden, so it has no accessible name: keep hold of the element instead of re-querying it
            const payButton = await screen.findByRole('button', { name: 'Confirm purchase' });
            const user = userEvent.setup();
            await user.type(screen.getByLabelText(/Your ANCV identification/i), '12345678901');
            await user.click(payButton);

            return { dropin, payButton };
        };

        describe('advanced flow', () => {
            test('should re-enable the pay button and skip the payment when onOrderRequest rejects', async () => {
                const onOrderRequest = jest.fn((_resolve, reject) => reject(new AdyenCheckoutError('NETWORK_ERROR', 'Order could not be created')));
                const onSubmit = jest.fn();
                const onError = jest.fn();

                const { dropin, payButton } = await mountDropinWithANCV({ config: { onSubmit, onError }, ancvConfiguration: { onOrderRequest } });

                await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
                await waitFor(() => expect(payButton).toBeEnabled());
                expect(dropin.dropinRef?.state.status.type).toBe('ready');
                expect(onSubmit).not.toHaveBeenCalled();
            });

            test('should make the payment with the created order when onOrderRequest resolves', async () => {
                const onOrderRequest = jest.fn(resolve => resolve(createdOrder));
                const onSubmit = jest.fn();

                const { dropin } = await mountDropinWithANCV({ config: { onSubmit }, ancvConfiguration: { onOrderRequest } });

                await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
                expect(onSubmit.mock.calls[0][0].data.order).toEqual(createdOrder);
                expect(dropin.dropinRef?.state.status.type).toBe('loading');
            });
        });

        describe('sessions flow', () => {
            test('should re-enable the pay button and skip the payment when session.createOrder rejects', async () => {
                const session = mock<CheckoutSession>();
                session.createOrder.mockRejectedValue(new AdyenCheckoutError('NETWORK_ERROR', 'Order could not be created'));
                const onError = jest.fn();

                const { dropin, payButton } = await mountDropinWithANCV({ config: { onError }, session });

                await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
                await waitFor(() => expect(payButton).toBeEnabled());
                expect(dropin.dropinRef?.state.status.type).toBe('ready');
                expect(session.createOrder).toHaveBeenCalledTimes(1);
                expect(session.submitPayment).not.toHaveBeenCalled();
            });

            test('should make the payment with the created order when session.createOrder resolves', async () => {
                const session = mock<CheckoutSession>();
                session.createOrder.mockResolvedValue({ ...createdOrder, sessionData: 'session-data' });
                // Keep the payment pending so the assertion runs against the in-flight state
                session.submitPayment.mockReturnValue(new Promise(() => {}));

                const { dropin } = await mountDropinWithANCV({ session });

                await waitFor(() => expect(session.submitPayment).toHaveBeenCalledTimes(1));
                expect(session.submitPayment.mock.calls[0][0].order).toEqual(createdOrder);
                expect(dropin.dropinRef?.state.status.type).toBe('loading');
            });
        });
    });
});
