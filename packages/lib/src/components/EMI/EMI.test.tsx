import { act, render, screen } from '@testing-library/preact';
import EMI from './EMI';
import CardElement from '../Card';
import { TxVariants } from '../tx-variants';
import { Resources } from '../../core/Context/Resources';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import PaymentMethods from '../../core/ProcessResponse/PaymentMethods';
import AdyenCheckoutError, { ERROR } from '../../core/Errors/AdyenCheckoutError';
import { InfoEventType } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { AdyenCheckout, ThreeDS2Challenge, ThreeDS2DeviceFingerprint } from '../../index';
import type { PaymentActionsType } from '../../types/global-types';
import type { EMIConfiguration } from './types';

const core = setupCoreMock();

const baseProps = {
    i18n: core.modules.i18n,
    loadingContext: 'test',
    modules: { resources: new Resources('test') }
};

const schemePaymentMethod = { type: 'scheme', name: 'Card', brands: ['visa', 'mc'] };

function createCoreWithEmi(hasSupportedScheme: boolean) {
    const paymentMethods = hasSupportedScheme
        ? {
              paymentMethods: [
                  {
                      type: 'emi',
                      name: 'EMI',
                      supportedPaymentMethods: [schemePaymentMethod]
                  },
                  schemePaymentMethod
              ]
          }
        : {
              paymentMethods: [
                  {
                      type: 'emi',
                      name: 'EMI'
                  }
              ]
          };

    return setupCoreMock({ paymentMethods: new PaymentMethods(paymentMethods) });
}

const createEmi = (props: Partial<EMIConfiguration> = {}) => {
    const coreWithEmi = createCoreWithEmi(true);
    const emi = new EMI(coreWithEmi, { ...baseProps, supportedPaymentMethods: [schemePaymentMethod], ...props });

    return {
        emi,
        coreWithEmi,
        sendAnalytics: coreWithEmi.modules.analytics.sendAnalytics as jest.Mock
    };
};

const cardOf = (emi: EMI): CardElement => {
    const { card } = emi;
    if (!card) throw new Error('EMI created no Card child');
    return card;
};

const eventsOfType = (sendAnalytics: jest.Mock, type: InfoEventType) =>
    sendAnalytics.mock.calls.map(([event]) => event).filter(event => event.type === type);

describe('EMI', () => {
    describe('formatData', () => {
        test('should delegate to Card formatData when scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            const data = emi.formatData();
            expect(data).toHaveProperty('paymentMethod');
            expect(data.paymentMethod).toHaveProperty('type', TxVariants.scheme);
        });

        test('should return only the EMI payment method type when scheme is not supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(emi.formatData()).toEqual({
                paymentMethod: { type: TxVariants.emi }
            });
        });

        test('should not include emiPlan in formatData', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(emi.formatData()).not.toHaveProperty('emiPlan');
        });
    });

    describe('isValid', () => {
        test('should return false when no scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(emi.isValid).toBe(false);
        });

        test('should return false initially when scheme is supported (card not yet filled)', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(emi.isValid).toBe(false);
        });
    });

    describe('showValidation', () => {
        test('should not throw when no scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(() => emi.showValidation()).not.toThrow();
        });

        test('should delegate to card when scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(() => emi.showValidation()).not.toThrow();
        });
    });

    describe('setStatus', () => {
        test('should not throw when no scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(() => emi.setStatus('loading')).not.toThrow();
        });
    });

    describe('unsupported scheme rail', () => {
        test('should not create Card child when supportedPaymentMethods has no scheme', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(emi.card).toBeUndefined();
            expect(emi.isValid).toBe(false);
        });

        test('should render empty body when scheme is not supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            const { container } = render(emi.render());
            expect(container.innerHTML).toBe('');
        });

        test('should not initialize card when supportedPaymentMethods contains unsupported rail', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [{ type: 'unsupported_rail' }]
            });

            expect(emi.card).toBeUndefined();
            expect(emi.isValid).toBe(false);
        });
    });

    describe('mixed supported payment methods', () => {
        const upiPaymentMethod = { type: 'upi', name: 'UPI' };

        test('should create Card when supportedPaymentMethods contains both scheme and upi', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            expect(emi.card).toBeDefined();
            expect(emi.card).toBeInstanceOf(CardElement);
        });

        test('should resolve isAvailable when at least one supported payment method is supported', async () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            await expect(emi.isAvailable()).resolves.toBeUndefined();
        });

        test('should render card form with mixed supported payment methods', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            const { container } = render(emi.render());
            expect(container.innerHTML).not.toBe('');
        });

        test('should initialize Card even when scheme is not the first entry', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [upiPaymentMethod, schemePaymentMethod]
            });

            expect(emi.card).toBeDefined();
            expect(emi.card).toBeInstanceOf(CardElement);

            const { container } = render(emi.render());
            expect(container.innerHTML).not.toBe('');
        });
    });

    describe('card getter', () => {
        test('should return CardElement when scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(emi.card).toBeDefined();
            expect((emi.card?.constructor as { type?: string })?.type).toBe(TxVariants.scheme);
        });

        test('should return undefined when scheme is not supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            expect(emi.card).toBeUndefined();
        });
    });

    describe('prop overrides', () => {
        test('should pass forced overrides to CardElement alongside user config', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const onBinLookupMock = jest.fn();

            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod],
                supportedPaymentMethodsConfiguration: {
                    card: {
                        hasHolderName: false,
                        onBinLookup: onBinLookupMock
                    }
                }
            });

            const card = emi.card;
            expect(card).toBeDefined();
            expect(card).toBeInstanceOf(CardElement);

            // Forced overrides set by EMI
            expect(card?.props._disableClickToPay).toBe(true);
            expect(card?.props.showPayButton).toBe(false);

            // User-provided config passed through
            expect(card?.props.hasHolderName).toBe(false);
            expect(card?.props.onBinLookup).toBe(onBinLookupMock);
        });
    });

    describe('delegation', () => {
        test('formatData delegates to the active supported payment method element', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            const card = emi.card;
            expect(card).toBeDefined();

            const cardFormatData = card?.formatData();
            const emiFormatData = emi.formatData();

            expect(emiFormatData).toEqual(cardFormatData);
        });

        test('isValid reflects the underlying CardElement validity', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(emi.isValid).toBe(emi.card?.isValid);
        });
    });

    describe('submit and custom payment button', () => {
        test('submit triggers showValidation when card is invalid', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                showPayButton: false,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            const showValidationSpy = jest.spyOn(emi, 'showValidation');

            emi.submit();

            expect(showValidationSpy).toHaveBeenCalled();
            showValidationSpy.mockRestore();
        });

        test('native pay button is not rendered when showPayButton is false', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                showPayButton: false,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            render(emi.render());
            expect(screen.queryByRole('button', { name: /pay/i })).toBeNull();
        });
    });

    describe('onChange', () => {
        test('should call onChange prop on EMI when Card child state changes', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const onChangeMock = jest.fn();

            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod],
                onChange: onChangeMock
            });

            expect(emi.card).toBeDefined();

            // Trigger a state change on the child Card to simulate card input
            emi.card?.setState({ data: { cardNumber: '4111111111111111' } });

            expect(onChangeMock).toHaveBeenCalled();
        });

        test('should not throw when onChange is not provided', () => {
            const coreWithEmi = createCoreWithEmi(true);

            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(() => emi.card?.setState({ data: {} })).not.toThrow();
        });
    });

    describe('isAvailable', () => {
        test('should resolve when valid supported payment methods exist', async () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            await expect(emi.isAvailable()).resolves.toBeUndefined();
        });

        test('should reject when no supportedPaymentMethods are provided', async () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            await expect(emi.isAvailable()).rejects.toThrow('EMI: No valid supported payment methods available');
        });

        test('should reject when supportedPaymentMethods contains unsupported rail', async () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [{ type: 'unsupported_rail' }]
            });

            await expect(emi.isAvailable()).rejects.toThrow('EMI: No valid supported payment methods available');
        });
    });

    describe('handleAction (3DS)', () => {
        test('should handle fingerprint action via elementRef propagation', async () => {
            const fingerprintAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                authorisationToken: 'BQABAQCmFNEdaCE3rcbbB...',
                paymentMethodType: 'scheme',
                subtype: 'fingerprint',
                token: 'eyJ0aHJlZURTTWV0aG9kTm90a...',
                type: 'threeDS2' as PaymentActionsType
            };

            const checkout = await AdyenCheckout({
                countryCode: 'IN',
                environment: 'test',
                clientKey: 'test_123456'
            });

            const emi = new EMI(checkout, {
                supportedPaymentMethods: [schemePaymentMethod]
            }).mount('body');

            const actionComponent = emi.handleAction(fingerprintAction);
            expect(actionComponent instanceof ThreeDS2DeviceFingerprint).toBe(true);
        });

        test('should handle challenge action via elementRef propagation', async () => {
            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                authorisationToken: 'BQABAQCmFNEdaCE3rcbbB...',
                subtype: 'challenge',
                token: 'xxx',
                paymentMethodType: 'scheme',
                type: 'threeDS2' as PaymentActionsType
            };

            const checkout = await AdyenCheckout({
                countryCode: 'IN',
                environment: 'test',
                clientKey: 'test_123456',
                analytics: { enabled: false },
                srConfig: { enabled: false }
            });

            const emi = new EMI(checkout, {
                supportedPaymentMethods: [schemePaymentMethod]
            }).mount('body');

            const actionComponent = emi.handleAction(challengeAction);
            expect(actionComponent instanceof ThreeDS2Challenge).toBe(true);
        });
    });

    describe('UI Rendering', () => {
        test('should render card form when scheme is supported', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            const { container } = render(emi.render());
            expect(container.innerHTML).not.toBe('');
        });

        test('should render nothing when scheme is not supported', () => {
            const coreWithEmi = createCoreWithEmi(false);
            const emi = new EMI(coreWithEmi, {
                ...baseProps
            });

            const { container } = render(emi.render());
            expect(container.innerHTML).toBe('');
        });

        test('should expose subtitle via additionalInfo for Drop-in', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            expect(emi.additionalInfo).toMatch(/installment plans on credit cards/i);
        });

        test('should not render Phase 2 UI elements', () => {
            const coreWithEmi = createCoreWithEmi(true);
            const emi = new EMI(coreWithEmi, {
                ...baseProps,
                supportedPaymentMethods: [schemePaymentMethod]
            });

            render(emi.render());

            expect(screen.queryByText(/^provider$/i)).toBeNull();
            expect(screen.queryByText(/^plans$/i)).toBeNull();
            expect(screen.queryByText(/^offers$/i)).toBeNull();
            expect(screen.queryByText(/^summary$/i)).toBeNull();
            expect(screen.queryByText(/no cost/i)).toBeNull();
            expect(screen.queryByText(/low cost/i)).toBeNull();
        });
    });

    describe('Enter key in the nested card', () => {
        test('should submit through EMI, not through the nested card', () => {
            const { emi } = createEmi();
            const card = cardOf(emi);
            const emiSubmit = jest.spyOn(emi, 'submit').mockImplementation(() => {});
            const cardSubmit = jest.spyOn(card, 'submit').mockImplementation(() => {});

            card['handleKeyDown']({ key: 'Enter', preventDefault: jest.fn() } as unknown as KeyboardEvent);

            expect(emiSubmit).toHaveBeenCalledTimes(1);
            expect(cardSubmit).not.toHaveBeenCalled();
        });
    });

    describe('core registration of the nested card', () => {
        test('should not store the nested card on the core', () => {
            const { emi, coreWithEmi } = createEmi();
            const storedElements = (coreWithEmi.storeElementReference as jest.Mock).mock.calls.map(([element]) => element);

            expect(storedElements).toContain(emi);
            expect(storedElements).not.toContain(cardOf(emi));
        });

        test('should let a mounted EMI survive an update of the checkout', async () => {
            const checkout = await AdyenCheckout({
                countryCode: 'IN',
                environment: 'test',
                clientKey: 'test_123456',
                analytics: { enabled: false },
                srConfig: { enabled: false },
                paymentMethodsResponse: {
                    paymentMethods: [{ type: 'emi', name: 'EMI' }, schemePaymentMethod]
                }
            });
            const root = document.createElement('div');
            document.body.appendChild(root);

            try {
                new EMI(checkout, { supportedPaymentMethods: [schemePaymentMethod] }).mount(root);

                await expect(checkout.update({ amount: { value: 200000, currency: 'INR' } })).resolves.toBe(checkout);
            } finally {
                root.remove();
            }
        });
    });

    describe('rendered event of the nested card', () => {
        const cardRenderedEvents = (sendAnalytics: jest.Mock) =>
            eventsOfType(sendAnalytics, InfoEventType.rendered).filter(event => event.component === TxVariants.scheme);

        test('should send the card rendered event exactly once when EMI renders', () => {
            const { emi, sendAnalytics } = createEmi();

            render(emi.render());

            expect(cardRenderedEvents(sendAnalytics)).toHaveLength(1);
        });

        test('should send the card rendered event exactly once when the status of EMI changes', async () => {
            const { emi, sendAnalytics } = createEmi();
            render(emi.render());

            await act(() => {
                emi.setStatus('loading');
            });
            await act(() => {
                emi.setStatus('ready');
            });

            expect(cardRenderedEvents(sendAnalytics)).toHaveLength(1);
        });
    });

    describe('onChange state of the nested card', () => {
        test('should pass the errors and valid state of the card to onChange, with EMI as the component', () => {
            const onChange = jest.fn();
            const { emi } = createEmi({ onChange });
            const errors = { encryptedCardNumber: { error: 'error.va.sf-cc-num.01', isValid: false } };
            const valid = { encryptedCardNumber: false, encryptedExpiryDate: true };

            cardOf(emi).setState({ errors, valid });

            const [state, component] = onChange.mock.calls.at(-1) as [{ errors?: unknown; valid?: unknown }, unknown];
            expect(state.errors).toEqual(errors);
            expect(state.valid).toEqual(valid);
            expect(component).toBe(emi);
        });
    });

    describe('onError of the nested card', () => {
        test('should forward an error of the card to the EMI onError, with EMI as the component', () => {
            const onError = jest.fn();
            const { emi } = createEmi({ onError });
            const error = new AdyenCheckoutError(ERROR, 'card failure');

            cardOf(emi)['handleError'](error);

            expect(onError).toHaveBeenCalledWith(error, emi);
        });

        test('should let an onError configured on the card take precedence over the EMI onError', () => {
            const emiOnError = jest.fn();
            const cardOnError = jest.fn();
            const { emi } = createEmi({ onError: emiOnError, supportedPaymentMethodsConfiguration: { card: { onError: cardOnError } } });
            const error = new AdyenCheckoutError(ERROR, 'card failure');

            cardOf(emi)['handleError'](error);

            expect(cardOnError).toHaveBeenCalledWith(error, emi);
            expect(emiOnError).not.toHaveBeenCalled();
        });
    });

    describe('disclaimer message', () => {
        // The card only renders its pay button area once SecuredFields leave the loading status. Their
        // iframes never load in jsdom, so the load failure timeout of SecuredFieldsProvider ends the loading.
        const SECURED_FIELDS_LOAD_FAIL_TIMEOUT_MS = 30000;

        const renderWithCardReady = async (emi: EMI) => {
            render(emi.render());
            await act(async () => {
                await jest.advanceTimersByTimeAsync(SECURED_FIELDS_LOAD_FAIL_TIMEOUT_MS);
            });
            expect(screen.getByText(core.modules.i18n.get('form.instruction'))).toBeInTheDocument();
        };

        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        test('should render the EMI disclaimer exactly once, without a pay button, when showPayButton is false', async () => {
            const { emi } = createEmi({ showPayButton: false, disclaimerMessage: { message: 'EMI terms apply' } });

            await renderWithCardReady(emi);

            expect(screen.queryAllByText('EMI terms apply')).toHaveLength(1);
            expect(screen.queryByRole('button', { name: /pay/i })).toBeNull();
        });

        test('should not render the disclaimer of the scheme entry of the payment methods response', async () => {
            const coreWithSchemeDisclaimer = setupCoreMock({
                paymentMethods: new PaymentMethods({
                    paymentMethods: [
                        { type: 'emi', name: 'EMI' },
                        { ...schemePaymentMethod, configuration: { disclaimerMessage: 'Scheme terms' } }
                    ]
                })
            });
            const emi = new EMI(coreWithSchemeDisclaimer, { ...baseProps, supportedPaymentMethods: [schemePaymentMethod] });

            await renderWithCardReady(emi);

            expect(screen.queryByText('Scheme terms')).toBeNull();
        });

        test('should not render a disclaimer configured on the nested card', async () => {
            const { emi } = createEmi({
                supportedPaymentMethodsConfiguration: {
                    card: { disclaimerMessage: { message: 'Card terms' } } as never
                }
            });

            await renderWithCardReady(emi);

            expect(screen.queryByText('Card terms')).toBeNull();
        });
    });
});
