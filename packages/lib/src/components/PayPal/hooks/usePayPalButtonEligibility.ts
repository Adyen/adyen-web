import { useEffect, useMemo } from 'preact/hooks';
import AdyenCheckoutError from '../../../core/Errors/AdyenCheckoutError';

import type { PayPalService } from '../services/PayPalService';
import type { SupportedPayPalFundingSources } from '../types';

export const usePayPalButtonEligibility = (
    paypalService: PayPalService,
    fundingSource: SupportedPayPalFundingSources,
    onEligibilityError?: (error: Error) => void
): { isEligible: boolean } => {
    const isEligible = useMemo(() => paypalService.getEligiblePaymentMethods().isEligible(fundingSource), [paypalService, fundingSource]);

    useEffect(() => {
        if (!isEligible) onEligibilityError?.(new AdyenCheckoutError('ERROR', `PayPal - The "${fundingSource}" button is not eligible`));
    }, [isEligible, fundingSource, onEligibilityError]);

    return { isEligible };
};
