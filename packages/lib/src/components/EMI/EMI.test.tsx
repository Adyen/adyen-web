import { act, render, screen, waitFor, within } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import EMI from './EMI';
import CardElement from '../Card';
import { TxVariants } from '../tx-variants';
import { Resources } from '../../core/Context/Resources';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import PaymentMethods from '../../core/ProcessResponse/PaymentMethods';
import AdyenCheckoutError, { NETWORK_ERROR, IMPLEMENTATION_ERROR, ERROR } from '../../core/Errors/AdyenCheckoutError';
import { AdyenCheckout, ThreeDS2Challenge, ThreeDS2DeviceFingerprint } from '../../index';
import { httpPost } from '../../core/Services/http';
import { InfoEventType, UiTarget } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { AnalyticsErrorEvent, ErrorEventCode, ErrorEventType } from '../../core/Analytics/events/AnalyticsErrorEvent';
import {
    EMI_NO_INSTALLMENT_PLANS,
    EMI_NO_INSTALLMENT_PLANS_MESSAGE,
    EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE,
    EMI_MISSING_PLANS_MESSAGE,
    EMI_PLANS_ERROR_PREFIX,
    EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE,
    EMI_PLANS_TIMEOUT_MS,
    EMI_INELIGIBLE_CARD_ERROR,
    EMI_VALIDATE_DEBOUNCE_MS,
    EMI_VALIDATE_TIMEOUT_MS,
    EMI_VALIDATION_STATUS
} from './constants';
import { emiPaymentMethodMock, emiPlansEmptyResponseMock, emiPlansResponseMock } from './stories/mocks';
import type { PaymentActionsType, PaymentData, RawPaymentMethod } from '../../types/global-types';
import type {
    CheckoutSessionEmiPlansResponse,
    CheckoutSessionEmiValidateRequestData,
    CheckoutSessionEmiValidateResponse
} from '../../core/CheckoutSession/types';
import type { EMIConfiguration, EmiIssuer, EmiPaymentMethodEntry, EmiSessionsPlanPayload, SupportedPaymentMethod } from './types';

jest.mock('../../core/Services/http', () => {
    const actual = jest.requireActual('../../core/Services/http');
    return { ...actual, httpPost: jest.fn(actual.httpPost) };
});

const httpPostMock = httpPost as jest.Mock;

const mockedGetEmiPlans = jest.fn<Promise<CheckoutSessionEmiPlansResponse>, [number?]>();
const mockedValidateEmi = jest.fn<Promise<CheckoutSessionEmiValidateResponse>, [CheckoutSessionEmiValidateRequestData, number?]>();

const core = setupCoreMock();

const CLIENT_KEY = 'test_clientkey';

const ECHOED_TOKEN = 'test-emi-token';

const baseProps = {
    i18n: core.modules.i18n,
    clientKey: CLIENT_KEY,
    loadingContext: 'test',
    modules: { resources: new Resources('test') }
};

const PLANS_TOKEN = 'test-emi-plans-token';

const sessionPlansResponse: CheckoutSessionEmiPlansResponse = { emiToken: PLANS_TOKEN, ...emiPlansResponseMock };

const sessionEmptyPlansResponse: CheckoutSessionEmiPlansResponse = { emiToken: PLANS_TOKEN, ...emiPlansEmptyResponseMock };

const [hdfc, icici] = emiPlansResponseMock.issuers;

const schemePaymentMethod = {
    type: 'scheme',
    name: 'Card',
    brands: ['visa', 'mc']
};
const upiPaymentMethod = { type: 'upi', name: 'UPI' };

function createCoreWithEmi(hasSupportedScheme = true, entry: EmiPaymentMethodEntry = {}) {
    const emiEntry = {
        ...emiPaymentMethodMock,
        ...(!hasSupportedScheme && { supportedPaymentMethods: undefined }),
        ...entry
    } as RawPaymentMethod;

    const coreWithEmi = setupCoreMock({
        paymentMethods: new PaymentMethods({
            paymentMethods: [emiEntry, schemePaymentMethod]
        })
    });
    if (coreWithEmi.session) {
        coreWithEmi.session.fetchEmiPlans = mockedGetEmiPlans;
        coreWithEmi.session.validateEmi = mockedValidateEmi;
    }

    return coreWithEmi;
}

const createEmi = (props: Partial<EMIConfiguration> = {}, hasSupportedScheme = true, entry: EmiPaymentMethodEntry = {}) => {
    const coreWithEmi = createCoreWithEmi(hasSupportedScheme, entry);
    const emi = new EMI(coreWithEmi, { ...baseProps, ...props });

    return {
        emi,
        coreWithEmi,
        sendAnalytics: coreWithEmi.modules.analytics.sendAnalytics as jest.Mock
    };
};

const splitFundingSourceSchemes: RawPaymentMethod[] = [
    {
        type: 'scheme',
        name: 'Debit Card',
        fundingSource: 'debit',
        brands: ['maestro']
    },
    {
        type: 'scheme',
        name: 'Credit Card',
        fundingSource: 'credit',
        brands: ['visa', 'mc', 'amex']
    }
];

function createCoreWithSplitSchemes(supportedPaymentMethods: SupportedPaymentMethod[]) {
    const paymentMethods = {
        paymentMethods: [{ ...emiPaymentMethodMock, supportedPaymentMethods } as RawPaymentMethod, ...splitFundingSourceSchemes]
    };

    return setupCoreMock({ paymentMethods: new PaymentMethods(paymentMethods) });
}

const cardOf = (emi: EMI): CardElement => {
    const { card } = emi;
    if (!card) throw new Error('EMI created no Card child');
    return card;
};

const renderWithPlans = async (emi: EMI) => {
    const view = render(emi.render());
    await screen.findByLabelText('Provider');
    await waitFor(() => expect(emi.formatData()).toHaveProperty('emiPlan'));

    return view;
};

const apiError = (body: {
    type: string;
    title: string;
    status: number;
    errorCode: string;
    detail?: string;
    requestId?: string;
    invalidFields?: { name: string; value: string; message: string }[];
}) => new AdyenCheckoutError(NETWORK_ERROR, 'Service is not available', { cause: body });

const errorEvents = (sendAnalytics: jest.Mock) =>
    sendAnalytics.mock.calls.map(([event]) => event).filter((event): event is AnalyticsErrorEvent => event instanceof AnalyticsErrorEvent);

const eventsOfType = (sendAnalytics: jest.Mock, type: InfoEventType) =>
    sendAnalytics.mock.calls.map(([event]) => event).filter(event => event.type === type);

const validationErrorEvents = (sendAnalytics: jest.Mock) => eventsOfType(sendAnalytics, InfoEventType.validationError);

describe('EMI', () => {
    beforeEach(() => {
        mockedGetEmiPlans.mockReset();
        mockedGetEmiPlans.mockResolvedValue(sessionPlansResponse);
    });

    describe('formatData', () => {
        test('should delegate to Card formatData when scheme is supported', () => {
            const { emi } = createEmi();

            const data = emi.formatData();
            expect(data).toHaveProperty('paymentMethod');
            expect(data.paymentMethod).toHaveProperty('type', TxVariants.scheme);
        });

        test('should return only the EMI payment method type when scheme is not supported', () => {
            const { emi } = createEmi({}, false);

            expect(emi.formatData()).toEqual({
                paymentMethod: { type: TxVariants.emi }
            });
        });

        test('should not include emiPlan while no plan has been selected', () => {
            const { emi } = createEmi();

            expect(emi.formatData()).not.toHaveProperty('emiPlan');
        });
    });

    describe('isValid', () => {
        test('should return false when no scheme is supported', () => {
            const { emi } = createEmi({}, false);

            expect(emi.isValid).toBe(false);
        });

        test('should return false initially when scheme is supported (card not yet filled)', () => {
            const { emi } = createEmi();

            expect(emi.isValid).toBe(false);
        });

        test('should return false without a selected plan, even when the card is valid', () => {
            const { emi } = createEmi();
            jest.spyOn(cardOf(emi), 'isValid', 'get').mockReturnValue(true);

            expect(emi.isValid).toBe(false);
        });

        test('should return true once a plan is selected and the card is valid', async () => {
            const { emi } = createEmi();
            jest.spyOn(cardOf(emi), 'isValid', 'get').mockReturnValue(true);

            await renderWithPlans(emi);

            expect(emi.isValid).toBe(true);
        });

        test('should return false with a selected plan while the card is invalid', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);

            expect(emi.isValid).toBe(false);
        });
    });

    describe('showValidation', () => {
        test('should not throw when no scheme is supported', () => {
            const { emi } = createEmi({}, false);

            expect(() => emi.showValidation()).not.toThrow();
        });

        test('should delegate to card when scheme is supported', () => {
            const { emi } = createEmi();

            expect(() => emi.showValidation()).not.toThrow();
        });
    });

    describe('setStatus', () => {
        test('should not throw when no scheme is supported', () => {
            const { emi } = createEmi({}, false);

            expect(() => emi.setStatus('loading')).not.toThrow();
        });
    });

    describe('unsupported scheme rail', () => {
        test('should not create Card child when the entry lists no scheme', () => {
            const { emi } = createEmi({}, false);

            expect(emi.card).toBeUndefined();
            expect(emi.isValid).toBe(false);
        });

        test('should render empty body, and fetch no plans, when scheme is not supported', () => {
            const { emi } = createEmi({}, false);

            const { container } = render(emi.render());
            expect(container.innerHTML).toBe('');
            expect(mockedGetEmiPlans).not.toHaveBeenCalled();
        });

        test('should not initialize card when the entry lists an unsupported rail only', () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [{ type: 'unsupported_rail' }]
            });

            expect(emi.card).toBeUndefined();
            expect(emi.isValid).toBe(false);
        });

        test('should offer nothing at all when every rail of the response is one it does not render', async () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [upiPaymentMethod, { type: 'unsupported_rail' }]
            });

            const { container } = render(emi.render());

            expect(emi.card).toBeUndefined();
            expect(container.innerHTML).toBe('');
            await expect(emi.isAvailable()).rejects.toThrow(EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
        });
    });

    describe('mixed supported payment methods', () => {
        test('should create Card when the entry lists both scheme and upi', () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            expect(emi.card).toBeDefined();
            expect(emi.card).toBeInstanceOf(CardElement);
        });

        test('should resolve isAvailable when at least one payment method is supported', async () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            await expect(emi.isAvailable()).resolves.toBeUndefined();
        });

        test('should render card form with mixed supported payment methods', async () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [schemePaymentMethod, upiPaymentMethod]
            });

            await renderWithPlans(emi);

            expect(screen.getByRole('form')).toBeInTheDocument();
        });

        test('should initialize Card even when scheme is not the first entry', async () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [upiPaymentMethod, schemePaymentMethod]
            });

            expect(emi.card).toBeDefined();
            expect(emi.card).toBeInstanceOf(CardElement);

            await renderWithPlans(emi);
            expect(screen.getByRole('form')).toBeInTheDocument();
        });
    });

    describe('backend-owned fields', () => {
        test('should ignore supportedPaymentMethods passed as configuration when the entry lists none', async () => {
            const { emi } = createEmi(
                {
                    supportedPaymentMethods: [schemePaymentMethod]
                } as Partial<EMIConfiguration>,
                false
            );

            expect(emi.card).toBeUndefined();
            await expect(emi.isAvailable()).rejects.toThrow(EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
        });

        test('should keep the supported payment methods of the entry over those passed as configuration', () => {
            const { emi } = createEmi({
                supportedPaymentMethods: [upiPaymentMethod]
            } as Partial<EMIConfiguration>);

            expect(emi.card).toBeInstanceOf(CardElement);
        });
    });

    describe('sessions flow', () => {
        test('should fetch the plans from the session', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);

            expect(mockedGetEmiPlans).toHaveBeenCalledWith(EMI_PLANS_TIMEOUT_MS);
        });

        test('should warn, and still fetch the plans from the session, when plans are passed as configuration', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            mockedGetEmiPlans.mockResolvedValue({ ...sessionPlansResponse, issuers: [icici] });

            const { emi } = createEmi({ issuers: emiPlansResponseMock.issuers });
            await renderWithPlans(emi);

            expect(warn).toHaveBeenCalledWith(EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE);
            expect(mockedGetEmiPlans).toHaveBeenCalledWith(EMI_PLANS_TIMEOUT_MS);
            expect(emi.formatData().emiPlan).toEqual({ token: PLANS_TOKEN, planId: icici.plans[0].planId });

            warn.mockRestore();
        });

        test('should call onError once and send no failed fetch event when the merchant onError throws', async () => {
            mockedGetEmiPlans.mockResolvedValue(sessionEmptyPlansResponse);
            const merchantError = new AdyenCheckoutError(ERROR, 'Merchant callback failed');
            const onError = jest.fn(() => {
                throw merchantError;
            });
            const { emi, sendAnalytics } = createEmi({ onError });

            await expect(emi['requestPlans']()).rejects.toBe(merchantError);

            expect(onError).toHaveBeenCalledTimes(1);
            expect(errorEvents(sendAnalytics)).toHaveLength(0);
            expect(validationErrorEvents(sendAnalytics)).toHaveLength(1);
        });
    });

    describe('advanced flow', () => {
        const createAdvancedEmi = (props: Partial<EMIConfiguration> = {}) => {
            const coreWithEmi = createCoreWithEmi();
            coreWithEmi.session = undefined;
            return new EMI(coreWithEmi, { ...baseProps, ...props });
        };

        const sendAnalyticsOf = (emi: EMI) => emi.core.modules.analytics.sendAnalytics as jest.Mock;

        test('should render the plans passed as configuration, and send the emiPlan without a token', async () => {
            const emi = createAdvancedEmi({ issuers: emiPlansResponseMock.issuers });

            await renderWithPlans(emi);

            expect(mockedGetEmiPlans).not.toHaveBeenCalled();
            expect(emi.formatData().emiPlan).toEqual({
                tenureMonths: 3,
                issuerCode: 'HDFC',
                fundingSource: 'credit',
                planType: 'noCost',
                interestRateBps: 1800,
                appliedOfferIds: ['offer-hdfc-cashback', 'offer-hdfc-nocost']
            });
        });

        test('should not render or send card installments configured on the nested card', async () => {
            const emi = createAdvancedEmi({
                // The installments select only renders for a non-zero amount
                amount: { value: 15499900, currency: 'INR' },
                issuers: emiPlansResponseMock.issuers,
                supportedPaymentMethodsConfiguration: {
                    card: { installmentOptions: { card: { values: [3, 6] } } }
                }
            });

            await renderWithPlans(emi);

            expect(screen.queryByText('Number of installments')).not.toBeInTheDocument();
            expect(emi.formatData()).not.toHaveProperty('installments');
        });

        test('should call onError with an implementation error when no plans are passed', async () => {
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError });

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(onError.mock.calls[0][0]).toMatchObject({ name: IMPLEMENTATION_ERROR, message: EMI_MISSING_PLANS_MESSAGE });
        });

        test('should send no error or no-plans event when no plans are passed', async () => {
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError });
            const sendAnalytics = sendAnalyticsOf(emi);

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(errorEvents(sendAnalytics)).toHaveLength(0);
            expect(validationErrorEvents(sendAnalytics)).toHaveLength(0);
        });

        test('should treat issuers that are not an array as missing plans', async () => {
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError, issuers: emiPlansResponseMock as unknown as EmiIssuer[] });

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(onError.mock.calls[0][0]).toMatchObject({ name: IMPLEMENTATION_ERROR, message: EMI_MISSING_PLANS_MESSAGE });
        });

        test('should treat issuers that have a length but are not an array as missing plans', async () => {
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError, issuers: 'HDFC' as unknown as EmiIssuer[] });

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(onError.mock.calls[0][0]).toMatchObject({ name: IMPLEMENTATION_ERROR, message: EMI_MISSING_PLANS_MESSAGE });
        });

        test('should treat issuers with any malformed issuer as missing plans', async () => {
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError, issuers: [hdfc, {} as EmiIssuer] });

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(onError.mock.calls[0][0]).toMatchObject({ name: IMPLEMENTATION_ERROR, message: EMI_MISSING_PLANS_MESSAGE });
        });

        test.each<[string, Partial<EMIConfiguration>]>([
            ['no issuers are passed', {}],
            ['issuers that are not an array are passed', { issuers: 'HDFC' as unknown as EmiIssuer[] }]
        ])('should warn once in the console when %s', async (_case, props) => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError, ...props });

            render(emi.render());
            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));

            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn).toHaveBeenCalledWith(EMI_MISSING_PLANS_MESSAGE);

            warn.mockRestore();
        });

        test('should treat an empty issuers list as no plans to offer, as in the sessions flow', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            const onError = jest.fn();
            const emi = createAdvancedEmi({ onError, issuers: [] });
            const sendAnalytics = sendAnalyticsOf(emi);

            render(emi.render());

            await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
            expect(onError.mock.calls[0][0]).toMatchObject({ name: ERROR, message: EMI_NO_INSTALLMENT_PLANS_MESSAGE });
            expect(validationErrorEvents(sendAnalytics)).toEqual([
                expect.objectContaining({
                    component: TxVariants.emi,
                    type: InfoEventType.validationError,
                    validationErrorCode: EMI_NO_INSTALLMENT_PLANS,
                    validationErrorMessage: EMI_NO_INSTALLMENT_PLANS_MESSAGE
                })
            ]);
            expect(errorEvents(sendAnalytics)).toHaveLength(0);
            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn).toHaveBeenCalledWith(EMI_NO_INSTALLMENT_PLANS_MESSAGE);

            warn.mockRestore();
        });

        test('should send no error event when plans are passed', async () => {
            const emi = createAdvancedEmi({ issuers: emiPlansResponseMock.issuers });
            const sendAnalytics = sendAnalyticsOf(emi);

            await renderWithPlans(emi);

            expect(errorEvents(sendAnalytics)).toHaveLength(0);
        });
    });

    describe('card getter', () => {
        test('should return CardElement when scheme is supported', () => {
            const { emi } = createEmi();

            expect(emi.card).toBeDefined();
            expect((emi.card?.constructor as { type?: string })?.type).toBe(TxVariants.scheme);
        });

        test('should return undefined when scheme is not supported', () => {
            const { emi } = createEmi({}, false);

            expect(emi.card).toBeUndefined();
        });
    });

    describe('prop overrides', () => {
        test('should pass forced overrides to CardElement alongside user config', () => {
            const onBinLookupMock = jest.fn();

            const { emi } = createEmi({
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

            expect(card?.props._disableClickToPay).toBe(true);
            expect(card?.props.showPayButton).toBe(false);

            expect(card?.props.hasHolderName).toBe(false);
            expect(card?.props.onBinLookup).toBe(onBinLookupMock);
        });
    });

    describe('brands', () => {
        test('should take the brands of the matched entry, not those of the first scheme in the response', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards', brands: ['mc', 'rupay', 'visa'] }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), baseProps);

            expect(emi.card?.props.brands).toEqual(['mc', 'rupay', 'visa']);
        });

        test('should fall back to the brands resolved from the response when the matched entry carries none', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards' }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), baseProps);

            expect(emi.card?.props.brands).toEqual(['maestro']);
        });

        test('should let the card configuration override the brands of the matched entry', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards', brands: ['mc', 'rupay', 'visa'] }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), {
                ...baseProps,
                supportedPaymentMethodsConfiguration: { card: { brands: ['rupay'] } }
            });

            expect(emi.card?.props.brands).toEqual(['rupay']);
        });
    });

    describe('child card funding source', () => {
        test('should send no funding source, whichever scheme the response lists first', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards', brands: ['mc', 'rupay', 'visa'] }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), baseProps);

            const data = emi.formatData();

            expect(emi.card?.props.fundingSource).toBeUndefined();
            expect(data.paymentMethod).not.toHaveProperty('fundingSource');
        });

        test('should send no funding source even when one is configured on the card', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards' }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), {
                ...baseProps,
                supportedPaymentMethodsConfiguration: {
                    card: { fundingSource: 'debit' } as never
                }
            });

            const data = emi.formatData();

            expect(emi.card?.props.fundingSource).toBeUndefined();
            expect(data.paymentMethod).not.toHaveProperty('fundingSource');
        });

        test('should keep the config it resolved from the response, which a funding source lookup would lose', () => {
            const supportedPaymentMethods = [{ type: 'scheme', name: 'Cards' }];
            const emi = new EMI(createCoreWithSplitSchemes(supportedPaymentMethods), baseProps);

            expect(emi.card?.props.brands).toEqual(['maestro']);
        });
    });

    describe('delegation', () => {
        test('formatData delegates to the active supported payment method element', () => {
            const { emi } = createEmi();

            const card = emi.card;
            expect(card).toBeDefined();

            const cardFormatData = card?.formatData();
            const emiFormatData = emi.formatData();

            expect(emiFormatData).toEqual(cardFormatData);
        });
    });

    describe('submit and custom payment button', () => {
        test('submit triggers showValidation when card is invalid', () => {
            const { emi } = createEmi({ showPayButton: false });

            const showValidationSpy = jest.spyOn(emi, 'showValidation');

            emi.submit();

            expect(showValidationSpy).toHaveBeenCalled();
            showValidationSpy.mockRestore();
        });

        test('native pay button omits the amount', async () => {
            const { emi } = createEmi({ amount: { value: 100000, currency: 'INR' } });

            await renderWithPlans(emi);

            expect(screen.getByRole('button', { name: 'Pay' })).toBeInTheDocument();
        });

        test('native pay button is not rendered when showPayButton is false', async () => {
            const { emi } = createEmi({ showPayButton: false });

            await renderWithPlans(emi);
            expect(screen.queryByRole('button', { name: /pay/i })).toBeNull();
        });
    });

    describe('onChange', () => {
        test('should call onChange prop on EMI when Card child state changes', () => {
            const onChangeMock = jest.fn();

            const { emi } = createEmi({ onChange: onChangeMock });

            expect(emi.card).toBeDefined();

            emi.card?.setState({ data: { cardNumber: '4111111111111111' } });

            expect(onChangeMock).toHaveBeenCalled();
        });

        test('should not throw when onChange is not provided', () => {
            const { emi } = createEmi();

            expect(() => emi.card?.setState({ data: {} })).not.toThrow();
        });
    });

    describe('isAvailable', () => {
        test('should resolve when valid supported payment methods exist, without fetching the plans', async () => {
            const { emi } = createEmi();

            await expect(emi.isAvailable()).resolves.toBeUndefined();
            expect(mockedGetEmiPlans).not.toHaveBeenCalled();
        });

        test('should reject with an AdyenCheckoutError when the entry lists no supported payment methods', async () => {
            const { emi } = createEmi({}, false);

            const rejection = emi.isAvailable();

            await expect(rejection).rejects.toBeInstanceOf(AdyenCheckoutError);
            await expect(rejection).rejects.toThrow(EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
        });

        test('should reject when the entry lists an unsupported rail only', async () => {
            const { emi } = createEmi({}, true, {
                supportedPaymentMethods: [{ type: 'unsupported_rail' }]
            });

            await expect(emi.isAvailable()).rejects.toThrow(EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
        });

        test('should resolve even when the backend has no plans to offer', async () => {
            mockedGetEmiPlans.mockResolvedValue(sessionEmptyPlansResponse);
            const { emi } = createEmi();

            await expect(emi.isAvailable()).resolves.toBeUndefined();
        });
    });

    describe('loading the plans', () => {
        test('should not request the plans before the component renders', async () => {
            const { emi } = createEmi();

            await emi.isAvailable();

            expect(mockedGetEmiPlans).not.toHaveBeenCalled();
        });

        test('should not request the plans again on a second render, and show them without a spinner', async () => {
            const { emi } = createEmi();

            const { unmount } = await renderWithPlans(emi);
            unmount();

            render(emi.render());

            expect(screen.getByLabelText('Provider')).toHaveTextContent(hdfc.issuerName);
            expect(mockedGetEmiPlans).toHaveBeenCalledTimes(1);
        });

        test('should not request the plans again on a second render after a failure', async () => {
            mockedGetEmiPlans.mockRejectedValue(
                new AdyenCheckoutError(NETWORK_ERROR, 'failed', {
                    cause: new TypeError('Failed to fetch')
                })
            );
            const { emi, sendAnalytics } = createEmi();

            const { unmount } = render(emi.render());
            await waitFor(() => expect(errorEvents(sendAnalytics)).toHaveLength(1));
            unmount();

            render(emi.render());

            expect(screen.getByTestId('spinner')).toBeInTheDocument();
            expect(mockedGetEmiPlans).toHaveBeenCalledTimes(1);
            expect(errorEvents(sendAnalytics)).toHaveLength(1);
        });

        test('should show a spinner first, and the plans and the card form once they arrive', async () => {
            const { emi } = createEmi();

            render(emi.render());

            expect(screen.getByTestId('spinner')).toBeInTheDocument();
            expect(screen.queryByRole('form')).toBeNull();

            expect(await screen.findByLabelText('Provider')).toHaveTextContent(hdfc.issuerName);
            expect(screen.getByRole('form')).toBeInTheDocument();
        });

        test.each<[string, () => void]>([
            ['the response holds no issuer', () => mockedGetEmiPlans.mockResolvedValue(sessionEmptyPlansResponse)],
            ['the request fails', () => mockedGetEmiPlans.mockRejectedValue(new AdyenCheckoutError(NETWORK_ERROR, 'Call failed'))]
        ])('should keep the spinner, and render no card form, when %s', async (_case, arrange) => {
            arrange();
            const { emi, sendAnalytics } = createEmi();

            render(emi.render());
            await waitFor(() => expect([...errorEvents(sendAnalytics), ...validationErrorEvents(sendAnalytics)]).toHaveLength(1));

            expect(screen.getByTestId('spinner')).toBeInTheDocument();
            expect(screen.queryByRole('form')).toBeNull();
            expect(screen.queryByLabelText('Provider')).toBeNull();
            expect(screen.queryByRole('button', { name: 'Pay' })).toBeNull();
            expect(emi.formatData()).not.toHaveProperty('emiPlan');
        });
    });

    describe('handleAction (3DS)', () => {
        const paymentMethodsResponse = { paymentMethods: [emiPaymentMethodMock as RawPaymentMethod, schemePaymentMethod] };

        test('should handle fingerprint action via elementRef propagation', async () => {
            const fingerprintAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                authorisationToken: 'string',
                paymentMethodType: 'scheme',
                subtype: 'fingerprint',
                token: 'eyJ0aHJlZURTTWV0aG9kTm90a...',
                type: 'threeDS2' as PaymentActionsType
            };

            const checkout = await AdyenCheckout({
                countryCode: 'IN',
                environment: 'test',
                clientKey: 'test_123456',
                paymentMethodsResponse
            });

            const emi = new EMI(checkout).mount('body');

            const actionComponent = emi.handleAction(fingerprintAction);
            expect(actionComponent instanceof ThreeDS2DeviceFingerprint).toBe(true);
        });

        test('should handle challenge action via elementRef propagation', async () => {
            const challengeAction = {
                paymentData: 'Ab02b4c0!BQABAgCUeRP+3La4...',
                authorisationToken: 'string',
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
                srConfig: { enabled: false },
                paymentMethodsResponse
            });

            const emi = new EMI(checkout).mount('body');

            const actionComponent = emi.handleAction(challengeAction);
            expect(actionComponent instanceof ThreeDS2Challenge).toBe(true);
        });
    });

    describe('UI Rendering', () => {
        test('should render card form when scheme is supported', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);
            expect(screen.getByRole('form')).toBeInTheDocument();
        });

        test('should render nothing when scheme is not supported', () => {
            const { emi } = createEmi({}, false);

            const { container } = render(emi.render());
            expect(container.innerHTML).toBe('');
        });

        test('should expose subtitle via additionalInfo for Drop-in', () => {
            const { emi } = createEmi();

            expect(emi.additionalInfo).toMatch(/installment plans on credit cards/i);
        });
    });

    describe('plan selection', () => {
        test('should preselect the first issuer and its first plan of the response', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);

            expect(screen.getByLabelText('Provider')).toHaveTextContent(hdfc.issuerName);
            expect(screen.getByLabelText('Plan')).toHaveTextContent('₹46,499.70 x 3 months');
            expect(screen.getByRole('form')).toBeInTheDocument();
        });

        test('should offer every issuer the response carries', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);

            const providerOptions = within(screen.getAllByRole('listbox')[0]).getAllByRole('option');

            expect(providerOptions).toHaveLength(emiPlansResponseMock.issuers.length);
        });

        test('should include the plans token and the id of the preselected plan in formatData', async () => {
            const { emi } = createEmi();

            await renderWithPlans(emi);

            expect(emi.formatData()).toHaveProperty('emiPlan', { token: PLANS_TOKEN, planId: '0-0' });
        });
    });

    describe('payment data', () => {
        const user = userEvent.setup();

        const mountEmi = async (props: Partial<EMIConfiguration> = {}) => {
            const { emi } = createEmi(props);

            await renderWithPlans(emi);

            return emi;
        };

        test('should place emiPlan next to paymentMethod, never inside it', async () => {
            const data = (await mountEmi()).formatData();

            expect(data.emiPlan).toBeDefined();
            expect(data.paymentMethod).not.toHaveProperty('emiPlan');
        });

        test('should leave the payment data of the child untouched', async () => {
            const data = (await mountEmi()).formatData();

            expect(data.paymentMethod).toHaveProperty('type', TxVariants.scheme);
            expect(data).toHaveProperty('browserInfo');
        });

        test('should send no emiPlan while the plans are loading', () => {
            mockedGetEmiPlans.mockReturnValue(new Promise<CheckoutSessionEmiPlansResponse>(() => {}));
            const { emi } = createEmi();

            render(emi.render());

            expect(emi.formatData()).not.toHaveProperty('emiPlan');
        });

        test('should send the plan the shopper switched to', async () => {
            const emi = await mountEmi();

            await user.click(screen.getByLabelText('Plan'));
            await user.click(
                within(screen.getAllByRole('listbox')[1]).getByRole('option', {
                    name: /6 months/i
                })
            );

            expect(emi.formatData()).toHaveProperty('emiPlan', { token: PLANS_TOKEN, planId: '0-1' });
        });

        test('should send the provider the shopper switched to, with that provider first plan', async () => {
            const emi = await mountEmi();

            await user.click(screen.getByLabelText('Provider'));
            await user.click(
                within(screen.getAllByRole('listbox')[0]).getByRole('option', {
                    name: new RegExp(icici.issuerName, 'i')
                })
            );

            expect(emi.formatData()).toHaveProperty('emiPlan', { token: PLANS_TOKEN, planId: '1-0' });
        });

        test('should expose emiPlan on the data getter, alongside the wrapping it adds', async () => {
            const data: PaymentData & { emiPlan?: EmiSessionsPlanPayload } = (await mountEmi()).data;

            expect(data.emiPlan).toEqual({ token: PLANS_TOKEN, planId: '0-0' });
            expect(data.paymentMethod).toHaveProperty('type', TxVariants.scheme);
            expect(data.paymentMethod).toHaveProperty('checkoutAttemptId');
            expect(data).toHaveProperty('clientStateDataIndicator', true);
        });
    });

    describe('analytics', () => {
        const user = userEvent.setup();

        describe('rendered event', () => {
            test('should track the funding source rendered', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                expect(sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.rendered,
                        component: TxVariants.emi,
                        configData: {
                            showPayButton: true,
                            fundingSource: TxVariants.card
                        }
                    })
                );
            });

            test('should carry no merchant configuration at all, not even a configured amount', async () => {
                const { emi, sendAnalytics } = createEmi({
                    amount: { value: 15499900, currency: 'INR' },
                    supportedPaymentMethodsConfiguration: {
                        card: { hasHolderName: true }
                    }
                });

                await renderWithPlans(emi);
                const [rendered] = eventsOfType(sendAnalytics, InfoEventType.rendered);

                expect(Object.keys(rendered.configData).sort()).toEqual(['fundingSource', 'showPayButton']);
            });

            test('should report the absence of a funding source rather than omitting it', () => {
                const { emi, sendAnalytics } = createEmi({}, false);
                render(emi.render());
                expect(eventsOfType(sendAnalytics, InfoEventType.rendered)[0].configData).toHaveProperty('fundingSource', 'none');
            });
        });

        describe('select displayed events', () => {
            test('should report both selects together with the values preselected on the shopper behalf', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                expect(eventsOfType(sendAnalytics, InfoEventType.displayed)).toEqual(
                    expect.arrayContaining([
                        expect.objectContaining({
                            component: TxVariants.emi,
                            target: UiTarget.emiProvider,
                            presentedValues: emiPlansResponseMock.issuers.map(issuer => issuer.issuerCode),
                            selectedValue: hdfc.issuerCode
                        }),
                        expect.objectContaining({
                            component: TxVariants.emi,
                            target: UiTarget.emiPlan,
                            presentedValues: ['3', '6'],
                            selectedValue: '3'
                        })
                    ])
                );
            });

            test('should report the plans of a provider the shopper picks, with its first plan preselected', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                await user.click(screen.getByLabelText('Provider'));
                await user.click(
                    within(screen.getAllByRole('listbox')[0]).getByRole('option', {
                        name: new RegExp(icici.issuerName, 'i')
                    })
                );
                expect(sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.displayed,
                        target: UiTarget.emiPlan,
                        presentedValues: ['3', '9'],
                        selectedValue: '3'
                    })
                );
            });

            test('should report the provider select once regardless of plan changes', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                await user.click(screen.getByLabelText('Plan'));
                await user.click(
                    within(screen.getAllByRole('listbox')[1]).getByRole('option', {
                        name: /6 months/i
                    })
                );
                const providerEvents = eventsOfType(sendAnalytics, InfoEventType.displayed).filter(event => event.target === UiTarget.emiProvider);
                expect(providerEvents).toHaveLength(1);
            });
        });

        describe('selection events', () => {
            test('should send no selected event for the plan the component preselects', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                expect(eventsOfType(sendAnalytics, InfoEventType.selected)).toHaveLength(0);
            });

            test('should report a plan the shopper picks', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                await user.click(screen.getByLabelText('Plan'));
                await user.click(
                    within(screen.getAllByRole('listbox')[1]).getByRole('option', {
                        name: /6 months/i
                    })
                );
                expect(sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        type: InfoEventType.selected,
                        component: TxVariants.emi,
                        target: UiTarget.emiPlan,
                        issuer: hdfc.issuerCode,
                        selectedValue: '6'
                    })
                );
            });

            test('should never send the plans token to analytics', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                await user.click(screen.getByLabelText('Plan'));
                await user.click(
                    within(screen.getAllByRole('listbox')[1]).getByRole('option', {
                        name: /6 months/i
                    })
                );

                const sent = JSON.stringify(sendAnalytics.mock.calls);
                expect(sent).not.toContain(PLANS_TOKEN);
            });

            test('should report a provider the shopper picks exactly once', async () => {
                const { emi, sendAnalytics } = createEmi();
                await renderWithPlans(emi);
                await user.click(screen.getByLabelText('Provider'));
                await user.click(
                    within(screen.getAllByRole('listbox')[0]).getByRole('option', {
                        name: new RegExp(icici.issuerName, 'i')
                    })
                );
                const selected = eventsOfType(sendAnalytics, InfoEventType.selected);
                expect(selected).toHaveLength(1);
                expect(selected[0]).toEqual(
                    expect.objectContaining({
                        target: UiTarget.emiProvider,
                        issuer: icici.issuerCode,
                        selectedValue: icici.issuerCode
                    })
                );
            });
        });

        describe('error events', () => {
            test('should report the dropped tile when no payment method is supported', async () => {
                const { emi, sendAnalytics } = createEmi({}, false);
                await expect(emi.isAvailable()).rejects.toThrow(EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
                expect(sendAnalytics).toHaveBeenCalledWith(
                    expect.objectContaining({
                        component: TxVariants.emi,
                        errorType: ErrorEventType.apiError,
                        code: ErrorEventCode.EMI_NO_SUPPORTED_PAYMENT_METHOD,
                        message: EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE
                    })
                );
            });

            test('should send no error and no validation event when the plans arrive', async () => {
                const { emi, sendAnalytics } = createEmi();

                await renderWithPlans(emi);

                expect(errorEvents(sendAnalytics)).toHaveLength(0);
                expect(validationErrorEvents(sendAnalytics)).toHaveLength(0);
            });

            test('should send one no-plans info event, and no error, for an empty issuers list', async () => {
                mockedGetEmiPlans.mockResolvedValue(sessionEmptyPlansResponse);
                const { emi, sendAnalytics } = createEmi();

                render(emi.render());

                await waitFor(() => expect(validationErrorEvents(sendAnalytics)).toHaveLength(1));
                expect(validationErrorEvents(sendAnalytics)[0]).toEqual(
                    expect.objectContaining({
                        component: TxVariants.emi,
                        type: InfoEventType.validationError,
                        validationErrorCode: EMI_NO_INSTALLMENT_PLANS,
                        validationErrorMessage: EMI_NO_INSTALLMENT_PLANS_MESSAGE
                    })
                );
                expect(errorEvents(sendAnalytics)).toHaveLength(0);
            });

            test.each<[string, () => unknown, ErrorEventCode, string]>([
                [
                    'another API error',
                    () =>
                        apiError({
                            type: 'https://docs.adyen.com/errors/internal',
                            errorCode: '00_500',
                            title: 'Internal error',
                            status: 500
                        }),
                    ErrorEventCode.EMI_PLANS_FETCH_FAILED,
                    `${EMI_PLANS_ERROR_PREFIX} (500): Internal error`
                ],
                [
                    'a network failure',
                    () =>
                        new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', {
                            cause: new TypeError('Failed to fetch')
                        }),
                    ErrorEventCode.EMI_PLANS_FETCH_FAILED,
                    `${EMI_PLANS_ERROR_PREFIX}: Failed to fetch`
                ],
                [
                    'a timeout',
                    () =>
                        new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', {
                            cause: new DOMException('Timed out', 'TimeoutError')
                        }),
                    ErrorEventCode.EMI_PLANS_FETCH_FAILED,
                    `${EMI_PLANS_ERROR_PREFIX}: Timed out`
                ]
            ])('should send one API error event for %s', async (_case, createError, code, message) => {
                mockedGetEmiPlans.mockRejectedValue(createError());
                const { emi, sendAnalytics } = createEmi();

                render(emi.render());

                await waitFor(() => expect(errorEvents(sendAnalytics)).toHaveLength(1));
                expect(errorEvents(sendAnalytics)[0]).toEqual(
                    expect.objectContaining({
                        component: TxVariants.emi,
                        errorType: ErrorEventType.apiError,
                        code,
                        message
                    })
                );
                expect(validationErrorEvents(sendAnalytics)).toHaveLength(0);
            });

            test('should forward the backend error title but never the token the backend echoes in a field value', async () => {
                mockedGetEmiPlans.mockRejectedValue(
                    apiError({
                        type: 'https://docs.adyen.com/errors/bad-request',
                        errorCode: '00_400',
                        title: 'Bad request',
                        detail: 'Size of string value is above allowed limit',
                        requestId: '0dc47c14a735c3d66997fbaf0cbe031c',
                        status: 400,
                        invalidFields: [{ name: 'emiToken', value: ECHOED_TOKEN, message: 'Input value violates constraint value 1000' }]
                    })
                );
                const { emi, sendAnalytics } = createEmi();

                render(emi.render());

                await waitFor(() => expect(errorEvents(sendAnalytics)).toHaveLength(1));
                const payload = JSON.stringify(sendAnalytics.mock.calls.map(([event]) => event));
                expect(errorEvents(sendAnalytics)[0]).toEqual(
                    expect.objectContaining({
                        message: `${EMI_PLANS_ERROR_PREFIX} (400): Bad request`
                    })
                );
                expect(payload).not.toContain(ECHOED_TOKEN);
            });

            describe('onError', () => {
                const onErrorCall = (onError: jest.Mock) => {
                    expect(onError).toHaveBeenCalledTimes(1);
                    const [error, element] = onError.mock.calls[0] as [AdyenCheckoutError, unknown];
                    return { error, element };
                };

                test.each<[string, () => unknown, string]>([
                    [
                        'another API error',
                        () =>
                            apiError({
                                type: 'https://docs.adyen.com/errors/internal',
                                errorCode: '00_500',
                                title: 'Internal error',
                                status: 500
                            }),
                        `${EMI_PLANS_ERROR_PREFIX} (500): Internal error`
                    ],
                    [
                        'a timeout',
                        () =>
                            new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', {
                                cause: new DOMException('Timed out', 'TimeoutError')
                            }),
                        `${EMI_PLANS_ERROR_PREFIX}: Timed out`
                    ],
                    ['an unexpected error', () => new TypeError('Cannot read properties of undefined'), EMI_PLANS_ERROR_PREFIX]
                ])('should call onError once with a network error matching the analytics event for %s', async (_case, createError, message) => {
                    mockedGetEmiPlans.mockRejectedValue(createError());
                    const onError = jest.fn();
                    const { emi, sendAnalytics } = createEmi({ onError });

                    render(emi.render());

                    await waitFor(() => expect(onError).toHaveBeenCalled());
                    const { error, element } = onErrorCall(onError);
                    expect(error).toBeInstanceOf(AdyenCheckoutError);
                    expect(error.name).toBe(NETWORK_ERROR);
                    expect(error.message).toBe(message);
                    expect(errorEvents(sendAnalytics)).toHaveLength(1);
                    expect(errorEvents(sendAnalytics)[0]).toEqual(
                        expect.objectContaining({ errorType: ErrorEventType.apiError, message: error.message })
                    );
                    expect(error.cause).toBeUndefined();
                    expect(element).toBe(emi);
                    expect(screen.getByTestId('spinner')).toBeInTheDocument();
                });

                test('should never pass the backend answer, which can echo the token, to onError', async () => {
                    mockedGetEmiPlans.mockRejectedValue(
                        apiError({
                            type: 'https://docs.adyen.com/errors/bad-request',
                            errorCode: '00_400',
                            title: 'Bad request',
                            requestId: '0dc47c14a735c3d66997fbaf0cbe031c',
                            status: 400,
                            invalidFields: [{ name: 'emiToken', value: ECHOED_TOKEN, message: 'Input value violates constraint value 1000' }]
                        })
                    );
                    const onError = jest.fn();
                    const { emi } = createEmi({ onError });

                    render(emi.render());

                    await waitFor(() => expect(onError).toHaveBeenCalled());
                    const { error } = onErrorCall(onError);
                    expect(error.message).toBe(`${EMI_PLANS_ERROR_PREFIX} (400): Bad request`);
                    expect(error.options).toEqual({});
                    expect(JSON.stringify({ ...error, message: error.message })).not.toContain(ECHOED_TOKEN);
                });

                test('should call onError once when the backend has no plans to offer', async () => {
                    mockedGetEmiPlans.mockResolvedValue(sessionEmptyPlansResponse);
                    const onError = jest.fn();
                    const { emi } = createEmi({ onError });

                    render(emi.render());

                    await waitFor(() => expect(onError).toHaveBeenCalled());
                    const { error, element } = onErrorCall(onError);
                    expect(error).toBeInstanceOf(AdyenCheckoutError);
                    expect(error.name).toBe(ERROR);
                    expect(error.message).toBe(EMI_NO_INSTALLMENT_PLANS_MESSAGE);
                    expect(element).toBe(emi);
                    expect(screen.getByTestId('spinner')).toBeInTheDocument();
                });

                test('should not call onError when the plans arrive', async () => {
                    const onError = jest.fn();
                    const { emi } = createEmi({ onError });

                    await renderWithPlans(emi);

                    expect(onError).not.toHaveBeenCalled();
                });

                test('should not call onError again on a second render after a failure', async () => {
                    mockedGetEmiPlans.mockRejectedValue(new AdyenCheckoutError(NETWORK_ERROR, 'Call failed'));
                    const onError = jest.fn();
                    const { emi } = createEmi({ onError });

                    const { unmount } = render(emi.render());
                    await waitFor(() => expect(onError).toHaveBeenCalled());
                    unmount();

                    render(emi.render());

                    expect(screen.getByTestId('spinner')).toBeInTheDocument();
                    expect(onError).toHaveBeenCalledTimes(1);
                });
            });
        });

        test('should carry no amount, and no data of the card the shopper is filling in', async () => {
            const { emi, sendAnalytics } = createEmi({
                amount: { value: 15499900, currency: 'INR' }
            });
            await renderWithPlans(emi);
            await user.click(screen.getByLabelText('Provider'));
            await user.click(
                within(screen.getAllByRole('listbox')[0]).getByRole('option', {
                    name: new RegExp(hdfc.issuerName, 'i')
                })
            );
            const payload = JSON.stringify(sendAnalytics.mock.calls.map(([event]) => event));
            expect(payload).not.toContain('5166633');
            expect(payload).not.toContain('INR');
            expect(payload).not.toContain('transactionAmounts');
            expect(payload).not.toContain('encryptedCardNumber');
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
                paymentMethodsResponse: { paymentMethods: [emiPaymentMethodMock, schemePaymentMethod] }
            });
            const root = document.createElement('div');
            document.body.appendChild(root);

            try {
                new EMI(checkout, { issuers: emiPlansResponseMock.issuers }).mount(root);

                await expect(checkout.update({ amount: { value: 200000, currency: 'INR' } })).resolves.toBe(checkout);
            } finally {
                root.remove();
            }
        });
    });

    describe('rendered event of the nested card', () => {
        const user = userEvent.setup();
        const cardRenderedEvents = (sendAnalytics: jest.Mock) =>
            eventsOfType(sendAnalytics, InfoEventType.rendered).filter(event => event.component === TxVariants.scheme);

        test('should send the card rendered event exactly once when EMI renders with plans', async () => {
            const { emi, sendAnalytics } = createEmi();

            await renderWithPlans(emi);

            expect(cardRenderedEvents(sendAnalytics)).toHaveLength(1);
        });

        test('should send the card rendered event exactly once when the status of EMI changes', async () => {
            const { emi, sendAnalytics } = createEmi();
            await renderWithPlans(emi);

            await act(() => {
                emi.setStatus('loading');
            });
            await act(() => {
                emi.setStatus('ready');
            });

            expect(cardRenderedEvents(sendAnalytics)).toHaveLength(1);
        });

        test('should send the card rendered event exactly once when the shopper changes the plan and the provider', async () => {
            const { emi, sendAnalytics } = createEmi();
            await renderWithPlans(emi);

            await user.click(screen.getByLabelText('Plan'));
            await user.click(within(screen.getAllByRole('listbox')[1]).getByRole('option', { name: /6 months/i }));
            await user.click(screen.getByLabelText('Provider'));
            await user.click(within(screen.getAllByRole('listbox')[0]).getByRole('option', { name: new RegExp(icici.issuerName, 'i') }));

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

        const renderWithPlansAndCardReady = async (emi: EMI) => {
            await renderWithPlans(emi);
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

            await renderWithPlansAndCardReady(emi);

            expect(screen.queryAllByText('EMI terms apply')).toHaveLength(1);
            expect(screen.queryByRole('button', { name: /pay/i })).toBeNull();
        });

        test('should not render the disclaimer of the scheme entry of the payment methods response', async () => {
            const coreWithSchemeDisclaimer = setupCoreMock({
                paymentMethods: new PaymentMethods({
                    paymentMethods: [emiPaymentMethodMock, { ...schemePaymentMethod, configuration: { disclaimerMessage: 'Scheme terms' } }]
                })
            });
            if (coreWithSchemeDisclaimer.session) coreWithSchemeDisclaimer.session.fetchEmiPlans = mockedGetEmiPlans;
            const emi = new EMI(coreWithSchemeDisclaimer, baseProps);

            await renderWithPlansAndCardReady(emi);

            expect(screen.queryByText('Scheme terms')).toBeNull();
        });

        test('should not render a disclaimer configured on the nested card', async () => {
            const { emi } = createEmi({
                supportedPaymentMethodsConfiguration: {
                    card: { disclaimerMessage: { message: 'Card terms' } } as never
                }
            });

            await renderWithPlansAndCardReady(emi);

            expect(screen.queryByText('Card terms')).toBeNull();
        });
    });

    describe('card validation (sessions flow)', () => {
        const user = userEvent.setup();

        const encryptedCard = {
            encryptedCardNumber: 'test-encrypted-number',
            encryptedExpiryMonth: 'test-encrypted-month',
            encryptedExpiryYear: 'test-encrypted-year'
        };

        const hdfcNoCostInstallment = {
            issuerCode: 'HDFC',
            tenureMonths: 3,
            planType: 'noCost',
            appliedOfferIds: ['offer-hdfc-cashback', 'offer-hdfc-nocost'],
            fundingSource: 'credit'
        };

        const eligible: CheckoutSessionEmiValidateResponse = { status: EMI_VALIDATION_STATUS.ELIGIBLE, offers: [] };
        const ineligible: CheckoutSessionEmiValidateResponse = { status: EMI_VALIDATION_STATUS.INELIGIBLE, offers: [] };

        const unsupportedCardError = (error: string) => ({ type: 'card', fieldType: 'encryptedCardNumber', error });

        const waitForDebounce = () => act(() => jest.advanceTimersByTimeAsync(EMI_VALIDATE_DEBOUNCE_MS + 50));

        /** The card form reports its own (empty) state once its effects run after mounting */
        const settleCard = waitForDebounce;

        const fillCard = (emi: EMI, data: Record<string, string | undefined> = encryptedCard) => cardOf(emi).setState({ data: { ...data } });

        /** Mirrors the secured fields: showing the error drops the encrypted number, clearing it removes the error */
        const mockUnsupportedCardHandling = (emi: EMI) => {
            const card = cardOf(emi);
            return jest.spyOn(card, 'handleUnsupportedCard').mockImplementation(({ error }) => {
                const { encryptedCardNumber, ...dataWithoutNumber } = card.state.data ?? {};
                card.setState({
                    errors: { ...card.state.errors, encryptedCardNumber: error ? { error } : null },
                    data: error ? dataWithoutNumber : { ...dataWithoutNumber, encryptedCardNumber }
                });
                return card;
            });
        };

        const mountEmi = async (props: Partial<EMIConfiguration> = {}) => {
            const { emi, sendAnalytics } = createEmi(props);
            await renderWithPlans(emi);
            await settleCard();
            const handleUnsupportedCard = mockUnsupportedCardHandling(emi);
            return { emi, sendAnalytics, handleUnsupportedCard };
        };

        const selectPlan = async (name: RegExp) => {
            await user.click(screen.getByLabelText('Plan'));
            await user.click(within(screen.getAllByRole('listbox')[1]).getByRole('option', { name }));
        };

        const selectProvider = async (issuer: EmiIssuer) => {
            await user.click(screen.getByLabelText('Provider'));
            await user.click(within(screen.getAllByRole('listbox')[0]).getByRole('option', { name: new RegExp(issuer.issuerName, 'i') }));
        };

        const showIneligibleError = async (emi: EMI, handleUnsupportedCard: jest.SpyInstance) => {
            mockedValidateEmi.mockResolvedValueOnce(ineligible);
            fillCard(emi);
            await waitFor(() => expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(EMI_INELIGIBLE_CARD_ERROR)));
            handleUnsupportedCard.mockClear();
            mockedValidateEmi.mockClear();
        };

        beforeEach(() => {
            jest.useFakeTimers({ advanceTimers: true });
            mockedValidateEmi.mockReset();
            mockedValidateEmi.mockResolvedValue(eligible);
            httpPostMock.mockClear();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        test('should send exactly the documented request once the card number and expiry date are complete', async () => {
            const { emi } = await mountEmi();

            fillCard(emi, { ...encryptedCard, encryptedSecurityCode: 'test-encrypted-cvc' });

            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            const [data, timeout] = mockedValidateEmi.mock.calls[0];
            expect(timeout).toBe(EMI_VALIDATE_TIMEOUT_MS);
            expect(JSON.stringify(data)).toBe(
                JSON.stringify({
                    paymentMethod: { type: 'scheme', ...encryptedCard },
                    issuerInstallment: hdfcNoCostInstallment
                })
            );
        });

        test('should send the holder name when filled in, and validate again when it changes', async () => {
            const { emi } = await mountEmi();

            fillCard(emi, { ...encryptedCard, holderName: 'J. Smith' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            expect(mockedValidateEmi.mock.calls[0][0].paymentMethod).toHaveProperty('holderName', 'J. Smith');

            fillCard(emi, { ...encryptedCard, holderName: 'J. Smithson' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(2));
            expect(mockedValidateEmi.mock.calls[1][0].paymentMethod).toHaveProperty('holderName', 'J. Smithson');
        });

        test('should send one request for a holder name typed letter by letter', async () => {
            const { emi } = await mountEmi();

            ['J', 'J.', 'J. S', 'J. Sm'].forEach(holderName => fillCard(emi, { ...encryptedCard, holderName }));

            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            await waitForDebounce();
            expect(mockedValidateEmi).toHaveBeenCalledTimes(1);
            expect(mockedValidateEmi.mock.calls[0][0].paymentMethod).toHaveProperty('holderName', 'J. Sm');
        });

        test('should not validate before the expiry date is complete', async () => {
            const { emi } = await mountEmi();

            fillCard(emi, { encryptedCardNumber: 'test-encrypted-number' });
            fillCard(emi, { encryptedCardNumber: 'test-encrypted-number', encryptedExpiryMonth: 'test-encrypted-month' });
            await waitForDebounce();

            expect(mockedValidateEmi).not.toHaveBeenCalled();
        });

        test('should not validate again while the card and the plan stay the same', async () => {
            const { emi } = await mountEmi();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));

            fillCard(emi, { ...encryptedCard, encryptedSecurityCode: 'test-encrypted-cvc' });
            await waitForDebounce();

            expect(mockedValidateEmi).toHaveBeenCalledTimes(1);
        });

        test('should show the unsupported card error under the card number when the card is ineligible', async () => {
            mockedValidateEmi.mockResolvedValue(ineligible);
            const { emi } = createEmi();
            await renderWithPlans(emi);
            await settleCard();

            fillCard(emi);

            expect(await screen.findByText('This card type is not supported')).toBeInTheDocument();
            expect(emi.isValid).toBe(false);
        });

        test('should show the error when the card is eligible but an offer is not', async () => {
            mockedValidateEmi.mockResolvedValue({
                status: EMI_VALIDATION_STATUS.ELIGIBLE,
                offers: [
                    { offerId: 'offer-hdfc-cashback', status: EMI_VALIDATION_STATUS.ELIGIBLE },
                    { offerId: 'offer-hdfc-nocost', status: EMI_VALIDATION_STATUS.INELIGIBLE }
                ]
            });
            const { emi, handleUnsupportedCard } = await mountEmi();

            fillCard(emi);

            await waitFor(() => expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(EMI_INELIGIBLE_CARD_ERROR)));
        });

        test('should not touch the card errors when the card is eligible', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalled());
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should report the ineligible card like any other card field error, with no error event and no onError', async () => {
            mockedValidateEmi.mockResolvedValue(ineligible);
            const onError = jest.fn();
            const { emi, sendAnalytics } = createEmi({ onError });
            await renderWithPlans(emi);
            await settleCard();
            sendAnalytics.mockClear();

            fillCard(emi);

            expect(await screen.findByText('This card type is not supported')).toBeInTheDocument();
            await waitFor(() =>
                expect(validationErrorEvents(sendAnalytics)).toEqual([
                    expect.objectContaining({ component: TxVariants.scheme, target: 'card_number', validationErrorCode: '904' })
                ])
            );
            expect(errorEvents(sendAnalytics)).toHaveLength(0);
            expect(onError).not.toHaveBeenCalled();
        });

        test('should clear the error and validate the new plan when the shopper switches plan', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            await selectPlan(/6 months/i);

            expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(''));
            fillCard(emi, { ...encryptedCard, encryptedCardNumber: 'test-encrypted-number-resent' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            expect(mockedValidateEmi.mock.calls[0][0].issuerInstallment).toEqual({
                ...hdfcNoCostInstallment,
                tenureMonths: 6,
                planType: 'standard',
                appliedOfferIds: []
            });
        });

        test('should clear the error and validate the new provider when the shopper switches provider', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            await selectProvider(icici);

            expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(''));
            fillCard(emi, { ...encryptedCard, encryptedCardNumber: 'test-encrypted-number-resent' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            expect(mockedValidateEmi.mock.calls[0][0].issuerInstallment).toHaveProperty('issuerCode', icici.issuerCode);
        });

        test('should validate the new plan straight away when no error shows', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));

            await selectPlan(/6 months/i);

            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(2));
            expect(mockedValidateEmi.mock.calls[1][0].issuerInstallment).toHaveProperty('tenureMonths', 6);
            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should never clear an unsupported brand error set by the bin lookup', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            cardOf(emi).setState({
                data: { encryptedExpiryMonth: 'test-encrypted-month', encryptedExpiryYear: 'test-encrypted-year' },
                errors: { encryptedCardNumber: { error: 'cc.num.903' } }
            });

            await selectPlan(/6 months/i);
            cardOf(emi).props.onBinValue?.({ type: 'card', binValue: '', encryptedBin: 'test-encrypted-bin' });
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
            expect(mockedValidateEmi).not.toHaveBeenCalled();
        });

        test('should clear the error and validate again when the expiry date is corrected', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            fillCard(emi, { encryptedExpiryMonth: 'test-encrypted-month-2', encryptedExpiryYear: 'test-encrypted-year-2' });

            expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(''));
            fillCard(emi, {
                encryptedCardNumber: 'test-encrypted-number-resent',
                encryptedExpiryMonth: 'test-encrypted-month-2',
                encryptedExpiryYear: 'test-encrypted-year-2'
            });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            expect(mockedValidateEmi.mock.calls[0][0].paymentMethod).toHaveProperty('encryptedExpiryMonth', 'test-encrypted-month-2');
        });

        test('should keep the error while the shopper types the security code', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            fillCard(emi, {
                encryptedExpiryMonth: 'test-encrypted-month',
                encryptedExpiryYear: 'test-encrypted-year',
                encryptedSecurityCode: 'test-encrypted-cvc'
            });
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
            expect(mockedValidateEmi).not.toHaveBeenCalled();
        });

        test('should clear the error and validate again when the holder name changes', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            fillCard(emi, { encryptedExpiryMonth: 'test-encrypted-month', encryptedExpiryYear: 'test-encrypted-year', holderName: 'J. Smith' });

            expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(''));
            fillCard(emi, { ...encryptedCard, encryptedCardNumber: 'test-encrypted-number-resent', holderName: 'J. Smith' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            expect(mockedValidateEmi.mock.calls[0][0].paymentMethod).toHaveProperty('holderName', 'J. Smith');
        });

        test('should clear the error when the shopper enters a card with another BIN, and still call the merchant onBinValue', async () => {
            const onBinValue = jest.fn();
            const { emi, handleUnsupportedCard } = await mountEmi({ supportedPaymentMethodsConfiguration: { card: { onBinValue } } });
            await showIneligibleError(emi, handleUnsupportedCard);
            const binValue = { type: 'card', binValue: '', encryptedBin: 'test-encrypted-bin' };

            cardOf(emi).props.onBinValue?.(binValue);

            expect(onBinValue).toHaveBeenCalledWith(binValue);
            expect(handleUnsupportedCard).toHaveBeenCalledWith(unsupportedCardError(''));
        });

        test('should keep the error when the bin value carries no encrypted bin', async () => {
            const onBinValue = jest.fn();
            const { emi, handleUnsupportedCard } = await mountEmi({ supportedPaymentMethodsConfiguration: { card: { onBinValue } } });
            await showIneligibleError(emi, handleUnsupportedCard);

            cardOf(emi).props.onBinValue?.({ type: 'card', binValue: '' });

            expect(onBinValue).toHaveBeenCalled();
            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should keep the error when only spaces are typed in the holder name', async () => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);

            fillCard(emi, { encryptedExpiryMonth: 'test-encrypted-month', encryptedExpiryYear: 'test-encrypted-year', holderName: '   ' });
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
            expect(mockedValidateEmi).not.toHaveBeenCalled();
        });

        test.each<[string, unknown]>([
            ['an empty response', undefined],
            ['an unknown status', { status: 'ERROR', offers: [] }],
            ['offers that are not a list', { status: EMI_VALIDATION_STATUS.ELIGIBLE, offers: {} }]
        ])('should ignore %s and keep the error that shows', async (_case, response) => {
            const { emi, handleUnsupportedCard } = await mountEmi();
            await showIneligibleError(emi, handleUnsupportedCard);
            mockedValidateEmi.mockResolvedValue(response as CheckoutSessionEmiValidateResponse);

            await selectPlan(/6 months/i);
            handleUnsupportedCard.mockClear();
            fillCard(emi, { ...encryptedCard, encryptedCardNumber: 'test-encrypted-number-resent' });
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should apply only the response of the latest request', async () => {
            let resolveStale: (response: CheckoutSessionEmiValidateResponse) => void = () => {};
            mockedValidateEmi.mockReturnValueOnce(new Promise(resolve => (resolveStale = resolve)));
            const { emi, handleUnsupportedCard } = await mountEmi();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            await selectPlan(/6 months/i);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(2));
            await waitForDebounce();

            resolveStale(ineligible);
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should ignore a response that arrives after the card number was removed', async () => {
            let resolveStale: (response: CheckoutSessionEmiValidateResponse) => void = () => {};
            mockedValidateEmi.mockReturnValueOnce(new Promise(resolve => (resolveStale = resolve)));
            const { emi, handleUnsupportedCard } = await mountEmi();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            fillCard(emi, { encryptedExpiryMonth: 'test-encrypted-month', encryptedExpiryYear: 'test-encrypted-year' });

            resolveStale(ineligible);
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should ignore a response that arrives after the shopper paid', async () => {
            let resolveLate: (response: CheckoutSessionEmiValidateResponse) => void = () => {};
            mockedValidateEmi.mockReturnValueOnce(new Promise(resolve => (resolveLate = resolve)));
            const { emi, handleUnsupportedCard } = await mountEmi();
            jest.spyOn(cardOf(emi), 'isValid', 'get').mockReturnValue(true);
            const executePaymentsCall = jest
                .spyOn(emi as unknown as { executePaymentsCall: () => void }, 'executePaymentsCall')
                .mockImplementation(() => {});

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            emi.submit();

            resolveLate(ineligible);
            await waitForDebounce();

            expect(executePaymentsCall).toHaveBeenCalled();
            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should not send a pending validation once the component is unmounted', async () => {
            const { emi } = await mountEmi();

            fillCard(emi);
            emi.unmount();
            await waitForDebounce();

            expect(mockedValidateEmi).not.toHaveBeenCalled();
        });

        test('should ignore a response that arrives after the component is unmounted', async () => {
            let resolveLate: (response: CheckoutSessionEmiValidateResponse) => void = () => {};
            mockedValidateEmi.mockReturnValueOnce(new Promise(resolve => (resolveLate = resolve)));
            const { emi, handleUnsupportedCard } = await mountEmi();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
            emi.unmount();

            resolveLate(ineligible);
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
        });

        test('should keep validating when the shopper presses pay with an incomplete form', async () => {
            const { emi } = await mountEmi();
            const card = cardOf(emi);
            jest.spyOn(card, 'isValid', 'get').mockReturnValue(false);
            // The card form's own state holds no encrypted fields in this test, so keep it from reporting it
            jest.spyOn(card, 'showValidation').mockReturnValue(card);

            fillCard(emi);
            emi.submit();

            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalledTimes(1));
        });

        test('should not block submit while a request is in flight', async () => {
            mockedValidateEmi.mockReturnValue(new Promise<CheckoutSessionEmiValidateResponse>(() => {}));
            const { emi } = await mountEmi();
            jest.spyOn(cardOf(emi), 'isValid', 'get').mockReturnValue(true);

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalled());

            expect(emi.isValid).toBe(true);
        });

        test.each<[string, () => unknown]>([
            ['a 400', () => apiError({ type: 'validation', errorCode: '702', title: 'Bad request', status: 400 })],
            ['a 403', () => apiError({ type: 'security', errorCode: '010', title: 'Forbidden', status: 403 })],
            ['a 422 (wrong bank or debit card)', () => apiError({ type: 'validation', errorCode: '14_030', title: 'Unprocessable', status: 422 })],
            ['a 500', () => apiError({ type: 'internal', errorCode: '00_500', title: 'Internal error', status: 500 })],
            ['a timeout', () => new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', { cause: new DOMException('Timed out', 'TimeoutError') })],
            ['a network failure', () => new AdyenCheckoutError(NETWORK_ERROR, 'Call failed', { cause: new TypeError('Failed to fetch') })]
        ])('should ignore %s: no error shown, no onError, no analytics, no console output', async (_case, createError) => {
            mockedValidateEmi.mockRejectedValue(createError());
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
            const error = jest.spyOn(console, 'error').mockImplementation(() => {});
            const onError = jest.fn();
            const { emi, sendAnalytics, handleUnsupportedCard } = await mountEmi({ onError });
            sendAnalytics.mockClear();
            warn.mockClear();
            error.mockClear();

            fillCard(emi);
            await waitFor(() => expect(mockedValidateEmi).toHaveBeenCalled());
            await waitForDebounce();

            expect(handleUnsupportedCard).not.toHaveBeenCalled();
            expect(onError).not.toHaveBeenCalled();
            expect(sendAnalytics).not.toHaveBeenCalled();
            expect(warn).not.toHaveBeenCalled();
            expect(error).not.toHaveBeenCalled();

            warn.mockRestore();
            error.mockRestore();
        });

        test('should never validate in the advanced flow', async () => {
            const coreWithEmi = createCoreWithEmi();
            coreWithEmi.session = undefined;
            const emi = new EMI(coreWithEmi, { ...baseProps, issuers: emiPlansResponseMock.issuers });
            await renderWithPlans(emi);
            await settleCard();

            fillCard(emi);
            await waitForDebounce();

            expect(httpPostMock).not.toHaveBeenCalledWith(
                expect.objectContaining({ path: expect.stringContaining('emi/validate') }),
                expect.anything()
            );
        });
    });
});
