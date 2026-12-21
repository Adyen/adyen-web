import { createRef, h } from 'preact';
import { render, fireEvent, waitFor, screen } from '@testing-library/preact';
import { mock } from 'jest-mock-extended';
import { PayPalCreditButton } from './PayPalCreditButton';
import { AmountProvider, AmountProviderRef } from '../../../core/Context/AmountProvider';
import type { PayPalService } from '../services/PayPalService';
import type { PayPalSdkInstance } from '../paypal-js-types';
import type { PaymentAmount } from '../../../types';

const getWebComponent = () => screen.getByTestId('paypal-credit-button');
const queryWebComponent = () => screen.queryByTestId('paypal-credit-button');

const createSessionMock = () => ({ start: jest.fn().mockResolvedValue(undefined) });

const setup = ({ isEligible = true, amount = { value: 1000, currency: 'USD' } }: { isEligible?: boolean; amount?: PaymentAmount } = {}) => {
    const oneTimeSession = createSessionMock();
    const saveSession = createSessionMock();

    const sdkInstance = {
        createPayPalCreditOneTimePaymentSession: jest.fn().mockReturnValue(oneTimeSession),
        createPayPalCreditSavePaymentSession: jest.fn().mockReturnValue(saveSession)
    } as unknown as PayPalSdkInstance;

    const isEligibleMock = jest.fn().mockReturnValue(isEligible);
    const getDetailsMock = jest.fn().mockReturnValue({ countryCode: 'US' });

    const paypalService = mock<PayPalService>();
    paypalService.getInstance.mockReturnValue(sdkInstance);
    paypalService.getEligiblePaymentMethods.mockReturnValue({
        isEligible: isEligibleMock,
        getDetails: getDetailsMock
    });

    const props = {
        paypalService,
        commit: true,
        vault: false,
        onApprove: jest.fn(),
        onShippingAddressChange: jest.fn(),
        onShippingOptionsChange: jest.fn(),
        onCancel: jest.fn(),
        onError: jest.fn(),
        onEligibilityError: jest.fn(),
        onSubmit: jest.fn().mockResolvedValue('order-1')
    };

    const providerRef = createRef<AmountProviderRef>();
    const view = render(
        <AmountProvider amount={amount} providerRef={providerRef}>
            <PayPalCreditButton {...props} />
        </AmountProvider>
    );

    return { ...view, sdkInstance, oneTimeSession, saveSession, isEligibleMock, getDetailsMock, props };
};

describe('PayPalCreditButton', () => {
    test('should not render and should call onEligibilityError when the funding source is not eligible', async () => {
        const { props } = setup({ isEligible: false });
        expect(queryWebComponent()).not.toBeInTheDocument();
        await waitFor(() =>
            expect(props.onEligibilityError).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'PayPal - The "credit" button is not eligible' })
            )
        );
        expect(props.onError).not.toHaveBeenCalled();
    });

    test('should not call onEligibilityError when the funding source is eligible', async () => {
        const { props } = setup();
        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        expect(props.onEligibilityError).not.toHaveBeenCalled();
    });

    test('should start the session with the auto presentation mode', async () => {
        const { oneTimeSession } = setup();

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        await waitFor(() => expect(oneTimeSession.start).toHaveBeenCalled());
        expect(oneTimeSession.start).toHaveBeenCalledWith({ presentationMode: 'auto' }, expect.anything());
    });

    test('should render the paypal-credit-button web component when eligible', async () => {
        setup();
        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
    });

    test('should set the countryCode attribute from the eligible method details', async () => {
        const { getDetailsMock } = setup();

        await waitFor(() => expect(getWebComponent()).toHaveAttribute('countryCode', 'US'));
        expect(getDetailsMock).toHaveBeenCalledWith('credit');
    });

    test('should start a one-time payment session on click for a regular transaction', async () => {
        const { sdkInstance, oneTimeSession } = setup({ amount: { value: 1000, currency: 'USD' } });

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        expect(sdkInstance.createPayPalCreditOneTimePaymentSession).toHaveBeenCalled();
        await waitFor(() => expect(oneTimeSession.start).toHaveBeenCalled());
    });

    test('should call onSubmit with the credit funding source on click', async () => {
        const { props } = setup();

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        await waitFor(() => expect(props.onSubmit).toHaveBeenCalledWith('credit'));
    });

    test('should start a save payment session on click for a zero-auth transaction', async () => {
        const { sdkInstance, saveSession } = setup({ amount: { value: 0, currency: 'USD' } });

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        expect(sdkInstance.createPayPalCreditSavePaymentSession).toHaveBeenCalled();
        await waitFor(() => expect(saveSession.start).toHaveBeenCalled());
    });
});
