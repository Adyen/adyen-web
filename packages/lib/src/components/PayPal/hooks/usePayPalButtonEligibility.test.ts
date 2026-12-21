import { renderHook } from '@testing-library/preact-hooks';
import { waitFor } from '@testing-library/preact';
import { mock } from 'jest-mock-extended';
import { usePayPalButtonEligibility } from './usePayPalButtonEligibility';
import AdyenCheckoutError from '../../../core/Errors/AdyenCheckoutError';
import type { PayPalService } from '../services/PayPalService';

describe('usePayPalButtonEligibility', () => {
    const createService = (isEligible: boolean) => {
        const isEligibleMock = jest.fn().mockReturnValue(isEligible);
        const service = mock<PayPalService>();
        service.getEligiblePaymentMethods.mockReturnValue({ isEligible: isEligibleMock, getDetails: jest.fn() });
        return { service, isEligibleMock };
    };

    test('should return isEligible true when the funding source is eligible', async () => {
        const { service, isEligibleMock } = createService(true);

        const { result } = renderHook(() => usePayPalButtonEligibility(service, 'paypal', jest.fn()));

        await waitFor(() => expect(result.current?.isEligible).toBe(true));
        expect(isEligibleMock).toHaveBeenCalledWith('paypal');
    });

    test('should keep isEligible false when the funding source is not eligible', async () => {
        const { service, isEligibleMock } = createService(false);

        const { result } = renderHook(() => usePayPalButtonEligibility(service, 'venmo', jest.fn()));

        await waitFor(() => expect(isEligibleMock).toHaveBeenCalledWith('venmo'));
        expect(result.current?.isEligible).toBe(false);
    });

    test('should not call onEligibilityError when the funding source is eligible', async () => {
        const { service, isEligibleMock } = createService(true);
        const onEligibilityError = jest.fn();

        renderHook(() => usePayPalButtonEligibility(service, 'paypal', onEligibilityError));

        await waitFor(() => expect(isEligibleMock).toHaveBeenCalledWith('paypal'));
        expect(onEligibilityError).not.toHaveBeenCalled();
    });

    test('should call onEligibilityError once with an AdyenCheckoutError when the funding source is not eligible', async () => {
        const { service } = createService(false);
        const onEligibilityError = jest.fn();

        const { rerender } = renderHook(() => usePayPalButtonEligibility(service, 'venmo', onEligibilityError));
        rerender();

        await waitFor(() => expect(onEligibilityError).toHaveBeenCalledTimes(1));
        expect(onEligibilityError.mock.calls[0][0]).toBeInstanceOf(AdyenCheckoutError);
        expect(onEligibilityError.mock.calls[0][0]).toMatchObject({ name: 'ERROR', message: 'PayPal - The "venmo" button is not eligible' });
    });

    test('should return isEligible false without reporting when onEligibilityError is not provided', async () => {
        const { service, isEligibleMock } = createService(false);

        const { result } = renderHook(() => usePayPalButtonEligibility(service, 'credit'));

        await waitFor(() => expect(isEligibleMock).toHaveBeenCalledWith('credit'));
        expect(result.current?.isEligible).toBe(false);
    });
});
