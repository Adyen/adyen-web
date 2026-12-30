import Giftcard from './Giftcard';
import { render, screen } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import AdyenCheckoutError from '../../core/Errors/AdyenCheckoutError';
import initCSF from '../internal/SecuredFields/lib/CSF';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import { mockSecuredFieldsConfigured } from '../../../config/testMocks/secured-fields-mock';
import { ErrorEventType } from '../../core/Analytics/events/AnalyticsErrorEvent';

jest.mock('../internal/SecuredFields/lib/CSF');

const flushPromises = () => new Promise(process.nextTick);
const core = setupCoreMock();

describe('Giftcard', () => {
    const user = userEvent.setup();

    beforeEach(() => {
        mockSecuredFieldsConfigured();
    });

    const baseProps = {
        modules: { analytics: core.modules.analytics, resources: core.modules.resources },
        clientKey: 'mock',
        amount: { value: 1000, currency: 'EUR' },
        name: 'My Test Gift Card',
        type: 'giftcard',
        brand: 'genericgiftcard',
        i18n: core.modules.i18n,
        loadingContext: 'mock'
    };

    // these test have been changed to trigger on submit instead of balance check
    describe('onBalanceCheck func in submit', () => {
        test('If onBalanceCheck is not provided, step is skipped ayarnnd calls onSubmit', async () => {
            const onSubmitMock = jest.fn();
            const giftcard = new Giftcard(core, { ...baseProps, onSubmit: onSubmitMock });
            giftcard.setState({ isValid: true });

            giftcard.submit();
            await flushPromises();

            expect(onSubmitMock).toHaveBeenCalled();
        });

        test('onBalanceCheck will be skipped if the component is not valid', () => {
            const onBalanceCheck = jest.fn();
            const giftcard = new Giftcard(core, { ...baseProps, onBalanceCheck });
            giftcard.setState({ isValid: false });
            giftcard.submit();

            expect(onBalanceCheck).not.toHaveBeenCalled();
        });
    });

    describe('icon getters', () => {
        test('should default to loading from resources', () => {
            const giftcard = new Giftcard(core, { ...baseProps });

            expect(giftcard.icon).toBe('MOCK');
        });

        test('should use the prop .icon as 2. priority', () => {
            const giftcard = new Giftcard(core, { ...baseProps, icon: 'PROP_ICON_MOCK' });

            expect(giftcard.icon).toBe('PROP_ICON_MOCK');
        });

        test('should use brandsConfiguration as 1. priority', () => {
            const giftcard = new Giftcard(core, {
                ...baseProps,
                icon: 'PROP_ICON_MOCK',
                brandsConfiguration: {
                    genericgiftcard: { icon: 'genericgiftcard_MOCK' },
                    givex: { icon: 'givex_MOCK' }
                }
            });

            expect(giftcard.icon).toBe('genericgiftcard_MOCK');
            expect(giftcard.icon).not.toBe('PROP_ICON_MOCK');
        });
    });

    describe('displayName getters', () => {
        test('should default to props.name', () => {
            const giftcard = new Giftcard(core, { ...baseProps });

            expect(giftcard.displayName).toBe('My Test Gift Card');
        });

        test('should use brandsConfiguration as 1. priority', () => {
            const giftcard = new Giftcard(core, {
                ...baseProps,
                brandsConfiguration: {
                    genericgiftcard: { name: 'genericgiftcard brand name' },
                    givex: { name: 'givex brand name' }
                }
            });

            expect(giftcard.displayName).toBe('genericgiftcard brand name');
            expect(giftcard.displayName).not.toBe('givex brand name');
        });
    });

    describe('onBalanceCheck handling', () => {
        test('onBalanceCheck should be called on pay button click', async () => {
            const onBalanceCheck = jest.fn();

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck
            });
            render(giftcard.render());
            // skip feeling in fields
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            expect(onBalanceCheck).toHaveBeenCalled();
        });

        test('after balance check we should call onOrderRequest if not enough balance for checkout', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 500, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn();

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onOrderRequest
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            // since the balance is not enough for a full we should create an order
            expect(onOrderRequest).toHaveBeenCalled();
        });

        test('should send an error event to the analytics if the createOrder call fails for the session flow', async () => {
            const code = 'mockErrorCode';
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 500, currency: 'EUR' }
                })
            );

            const giftcard = new Giftcard(core, {
                ...baseProps,
                modules: {
                    ...baseProps.modules
                },
                onError: () => {},
                onBalanceCheck,
                // @ts-ignore test only
                session: {
                    createOrder: () => {
                        return Promise.reject(new AdyenCheckoutError('NETWORK_ERROR', '', { code }));
                    }
                }
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            giftcard.balanceCheck();

            await flushPromises();

            expect(core.modules.analytics.sendAnalytics).toHaveBeenCalledWith({
                code,
                component: 'giftcard',
                errorType: ErrorEventType.apiError,
                timestamp: expect.any(String),
                id: expect.any(String)
            });
        });

        test('if there is enough balance for checkout we should require confirmation', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onRequiringConfirmation = jest.fn();

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onRequiringConfirmation
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });

            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            // since there is enough balance we should inform merchant
            // to confirm using the giftcard funds
            expect(await screen.findByText('Gift card balance')).toBeTruthy();
            expect(await screen.findByText('€20.00')).toBeTruthy();

            // onRequiringConfirmation should only be called when there's no pay button
            expect(onRequiringConfirmation).not.toHaveBeenCalled();
        });

        test('if theres 0 balance we should trigger and error', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 0, currency: 'EUR' }
                })
            );
            // mounting and clicking pay button
            const onError = jest.fn();
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onError
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            expect(onBalanceCheck).toHaveBeenCalled();
            expect(onError).toHaveBeenCalled();
        });
    });

    describe('secured fields loading state', () => {
        test('should announce loading and hide the pay button while the secured fields are loading', () => {
            (initCSF as jest.Mock).mockImplementation(() => {});
            const loadingCore = setupCoreMock();
            const setMessagesSpy = jest.spyOn(loadingCore.modules.srPanel, 'setMessages');

            const giftcard = new Giftcard(loadingCore, { ...baseProps });
            render(giftcard.render());

            expect(setMessagesSpy).toHaveBeenCalledWith('Loading…');
            expect(screen.queryByRole('button', { name: 'Redeem' })).not.toBeInTheDocument();
        });

        test('should show the pay button once the secured fields are configured', async () => {
            const giftcard = new Giftcard(core, { ...baseProps });
            render(giftcard.render());

            expect(await screen.findByRole('button', { name: 'Redeem' })).toBeInTheDocument();
        });
    });

    describe('balance check button status', () => {
        test('should show the pay button as loading while the balance check is pending', async () => {
            let resolveBalanceCheck: (response: { balance: { value: number; currency: string } }) => void = () => {};
            const onBalanceCheck = jest.fn(resolve => {
                resolveBalanceCheck = resolve;
                return Promise.resolve();
            });

            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });

            await user.click(await screen.findByRole('button', { name: 'Redeem' }));

            expect(await screen.findByRole('button', { name: 'Loading…' })).toBeInTheDocument();

            resolveBalanceCheck({ balance: { value: 2000, currency: 'EUR' } });
            await flushPromises();
        });

        test('should reset the pay button to ready when the balance check fails', async () => {
            let rejectBalanceCheck: (error: Error) => void = () => {};
            const onBalanceCheck = jest.fn((resolve, reject) => {
                rejectBalanceCheck = reject;
                return Promise.resolve();
            });
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onError: jest.fn()
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });

            await user.click(await screen.findByRole('button', { name: 'Redeem' }));

            expect(await screen.findByRole('button', { name: 'Loading…' })).toBeInTheDocument();

            rejectBalanceCheck(new Error('card-error'));
            await flushPromises();

            expect(await screen.findByRole('button', { name: 'Redeem' })).toBeInTheDocument();
        });
    });

    describe('onOrderRequest handling', () => {
        test('after creating an order we should call submit / payments endpoint', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 500, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve =>
                resolve({
                    orderData: 'mock',
                    pspReference: 'mock'
                })
            );
            const onSubmit = jest.fn();

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onOrderRequest,
                onSubmit
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            expect(onSubmit).toHaveBeenCalled();
        });

        test('should not create new order if one already exists', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 500, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve =>
                resolve({
                    orderData: 'mock',
                    pspReference: 'mock'
                })
            );
            const onSubmit = jest.fn();

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                order: {
                    orderData: 'mock',
                    pspReference: 'xxxx'
                },
                onBalanceCheck,
                onOrderRequest,
                onSubmit
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            expect(onOrderRequest).not.toHaveBeenCalled();
            expect(onSubmit).toHaveBeenCalled();
        });
    });

    describe('onRequiringConfirmation handling', () => {
        test('should require confirmation and resolve payment', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve => resolve({}));
            const onSubmit = jest.fn();
            const onRequiringConfirmation = jest.fn(async resolve => {
                await resolve();
            });

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onOrderRequest,
                onRequiringConfirmation,
                onSubmit,
                showPayButton: false
            });
            render(giftcard.render());
            // we do this because we can't get SF fields to work
            giftcard.setState({ isValid: true });
            giftcard.submit();

            expect(await screen.findByText('Gift card balance')).toBeTruthy();
            expect(await screen.findByText('€20.00')).toBeTruthy();

            expect(onRequiringConfirmation).toHaveBeenCalled();
            expect(onOrderRequest).not.toHaveBeenCalled();
            expect(onSubmit).toHaveBeenCalled();
        });

        test('should require confirmation and cancel payment', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve => resolve({}));
            const onSubmit = jest.fn();
            const onRequiringConfirmation = jest.fn((resolve, reject) => reject());

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onOrderRequest,
                onRequiringConfirmation,
                onSubmit,
                showPayButton: false
            });
            render(giftcard.render());
            // we do this because we can't get SF fields to work
            giftcard.setState({ isValid: true });
            giftcard.submit();

            expect(await screen.findByText('Gift card balance')).toBeTruthy();
            expect(await screen.findByText('€20.00')).toBeTruthy();

            expect(onRequiringConfirmation).toHaveBeenCalled();
            expect(onOrderRequest).not.toHaveBeenCalled();
            expect(onSubmit).not.toHaveBeenCalled();
        });

        test('should finalize the payment and not trigger onRequireConfirmation if payButton is visible and has balance', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve => resolve({}));
            const onSubmit = jest.fn();
            const onRequiringConfirmation = jest.fn(resolve => resolve());

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                order: {
                    orderData: 'mockOrderData',
                    remainingAmount: { value: 1000, currency: 'EUR' },
                    pspReference: 'mock'
                },
                onBalanceCheck,
                onOrderRequest,
                onSubmit,
                showPayButton: true
            });
            render(giftcard.render());
            // we do this because we can't get SF fields to work
            giftcard.setState({ isValid: true });
            const payButton = await screen.findByRole('button');
            await user.click(payButton);

            expect(await screen.findByText('Gift card balance')).toBeTruthy();
            expect(await screen.findByText('€20.00')).toBeTruthy();

            const confirmButton = await screen.findByRole('button');
            await user.click(confirmButton);

            expect(onRequiringConfirmation).not.toHaveBeenCalled();
            // expect payment to be made
            expect(onSubmit).toHaveBeenCalled();
            // order already create, don't call again
            expect(onOrderRequest).not.toHaveBeenCalled();
        });

        test('should finalize the payment and trigger onRequireConfirmation if payButton is NOT visible and has balance', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve => resolve({}));
            const onSubmit = jest.fn();
            const onRequiringConfirmation = jest.fn(resolve => resolve());

            // mounting and clicking pay button
            const giftcard = new Giftcard(core, {
                ...baseProps,
                order: {
                    orderData: 'mockOrderData',
                    remainingAmount: { value: 1000, currency: 'EUR' },
                    pspReference: 'mock'
                },
                onBalanceCheck,
                onOrderRequest,
                onRequiringConfirmation,
                onSubmit,
                showPayButton: false
            });
            render(giftcard.render());
            // we do this because we can't get SF fields to work
            giftcard.setState({ isValid: true });
            giftcard.submit();

            expect(await screen.findByText('Gift card balance')).toBeTruthy();
            expect(await screen.findByText('€20.00')).toBeTruthy();

            expect(onRequiringConfirmation).toHaveBeenCalled();
            // expect payment to be made
            expect(onSubmit).toHaveBeenCalled();
            // order already create, don't call again
            expect(onOrderRequest).not.toHaveBeenCalled();
        });
    });

    describe('onReview handling', () => {
        test('the balance check button should keep its own label when onReview is configured', async () => {
            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck: jest.fn(),
                onReview: jest.fn()
            });
            render(giftcard.render());
            expect(await screen.findByRole('button', { name: 'Redeem' })).toBeInTheDocument();
        });

        test('should show the review label on the confirmation button when the balance covers the amount', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );

            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onReview: jest.fn(),
                showPayButton: true
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            await user.click(await screen.findByRole('button', { name: 'Redeem' }));
            expect(await screen.findByRole('button', { name: 'Continue' })).toBeInTheDocument();
        });

        test('should trigger the review flow when the balance covers the amount', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 2000, currency: 'EUR' }
                })
            );
            const onReview = jest.fn();
            const onSubmit = jest.fn();

            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onReview,
                onSubmit,
                showPayButton: true
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            await user.click(await screen.findByRole('button', { name: 'Redeem' }));
            await user.click(await screen.findByRole('button', { name: 'Continue' }));
            expect(onReview).toHaveBeenCalled();
            expect(onSubmit).not.toHaveBeenCalled();
        });

        test('should not trigger the review flow when the balance does not cover the amount, and pay the partial amount instead', async () => {
            const onBalanceCheck = jest.fn(resolve =>
                resolve({
                    balance: { value: 500, currency: 'EUR' }
                })
            );
            const onOrderRequest = jest.fn(resolve => resolve({ orderData: 'mockOrderData', pspReference: 'mock' }));
            const onReview = jest.fn();
            const onSubmit = jest.fn();

            const giftcard = new Giftcard(core, {
                ...baseProps,
                onBalanceCheck,
                onOrderRequest,
                onReview,
                onSubmit
            });
            render(giftcard.render());
            giftcard.setState({ isValid: true });
            giftcard.submit();
            await flushPromises();
            expect(onReview).not.toHaveBeenCalled();
            expect(onSubmit).toHaveBeenCalled();
        });
    });
});
