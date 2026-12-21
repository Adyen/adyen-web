import { h } from 'preact';
import { render, fireEvent, waitFor, screen } from '@testing-library/preact';
import { mock } from 'jest-mock-extended';
import { PayPalPayLaterButton } from './PayPalPayLaterButton';
import type { PayPalService } from '../services/PayPalService';
import type { PayPalSdkInstance } from '../paypal-js-types';

const getWebComponent = () => screen.getByTestId('paypal-paylater-button');
const queryWebComponent = () => screen.queryByTestId('paypal-paylater-button');

const createSessionMock = () => ({ start: jest.fn().mockResolvedValue(undefined) });

const setup = ({ isEligible = true, withEligibilityError = true } = {}) => {
    const oneTimeSession = createSessionMock();

    const sdkInstance = {
        createPayLaterOneTimePaymentSession: jest.fn().mockReturnValue(oneTimeSession)
    } as unknown as PayPalSdkInstance;

    const isEligibleMock = jest.fn().mockReturnValue(isEligible);
    const getDetailsMock = jest.fn().mockReturnValue({ productCode: 'PAY_LATER_SHORT_TERM', countryCode: 'US' });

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
        onEligibilityError: withEligibilityError ? jest.fn() : undefined,
        onSubmit: jest.fn().mockResolvedValue('order-1')
    };

    const view = render(<PayPalPayLaterButton {...props} />);

    return { ...view, sdkInstance, oneTimeSession, isEligibleMock, getDetailsMock, props };
};

describe('PayPalPayLaterButton', () => {
    test('should not render and should call onEligibilityError when the funding source is not eligible', async () => {
        const { props } = setup({ isEligible: false });
        expect(queryWebComponent()).not.toBeInTheDocument();
        await waitFor(() =>
            expect(props.onEligibilityError).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'PayPal - The "paylater" button is not eligible' })
            )
        );
        expect(props.onError).not.toHaveBeenCalled();
    });

    test('should not call onError when the funding source is not eligible and onEligibilityError is not provided', async () => {
        const { isEligibleMock, props } = setup({ isEligible: false, withEligibilityError: false });
        await waitFor(() => expect(isEligibleMock).toHaveBeenCalledWith('paylater'));
        expect(queryWebComponent()).not.toBeInTheDocument();
        expect(props.onError).not.toHaveBeenCalled();
    });

    test('should render the paypal-pay-later-button web component when eligible', async () => {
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

    test('should set the productCode attribute from the eligible method details', async () => {
        const { getDetailsMock } = setup();

        await waitFor(() => expect(getWebComponent()).toHaveAttribute('productCode', 'PAY_LATER_SHORT_TERM'));
        expect(getDetailsMock).toHaveBeenCalledWith('paylater');
    });

    test('should set the countryCode attribute from the eligible method details', async () => {
        setup();

        await waitFor(() => expect(getWebComponent()).toHaveAttribute('countryCode', 'US'));
    });

    test('should call onSubmit with the paylater funding source on click', async () => {
        const { props } = setup();

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        await waitFor(() => expect(props.onSubmit).toHaveBeenCalledWith('paylater'));
    });

    test('should start a one-time payment session on click', async () => {
        const { sdkInstance, oneTimeSession } = setup();

        await waitFor(() => expect(getWebComponent()).toBeInTheDocument());
        fireEvent.click(getWebComponent());

        expect(sdkInstance.createPayLaterOneTimePaymentSession).toHaveBeenCalled();
        await waitFor(() => expect(oneTimeSession.start).toHaveBeenCalled());
    });
});
