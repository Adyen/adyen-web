import { ENCRYPTED_CARD_NUMBER } from '../internal/SecuredFields/lib/constants';
import { buildEmiSessionsPlanPayload, buildEmiValidatePaymentMethod, isEmiValidateResponse, isEmiValidationIneligible } from './utils';
import { EMI_INELIGIBLE_CARD_ERROR, EMI_VALIDATE_DEBOUNCE_MS, EMI_VALIDATE_TIMEOUT_MS } from './constants';
import type CardElement from '../Card';
import type { ICore } from '../../core/types';
import type { CheckoutSessionEmiValidateRequestData, CheckoutSessionEmiValidateResponse } from '../../core/CheckoutSession/types';
import type { CardBinValueData } from '../internal/SecuredFields/lib/types';
import type { EmiSelection, EmiValidatePaymentMethod } from './types';

interface EmiCardValidationOptions {
    getSession(): ICore['session'];
    getCard(): CardElement | undefined;
    getSelection(): EmiSelection | undefined;
    getEmiToken(): string | undefined;
}

export class EmiCardValidation {
    private requestKey?: string;
    private debounceTimer?: ReturnType<typeof setTimeout>;
    private lastValidatedPaymentMethod?: EmiValidatePaymentMethod;

    constructor(private readonly options: EmiCardValidationOptions) {}

    public onCardChange(): void {
        if (this.hasIneligibleCardError && this.hasExpiryDateChangedSinceValidation()) {
            this.clearIneligibleCardError();
            return;
        }

        this.validate();
    }

    public onPlanChange(): void {
        // Showing the error removes the encrypted number from the card state. Clearing it makes the
        // secured field send the number again, which then validates the card against the new plan.
        if (this.hasIneligibleCardError) this.clearIneligibleCardError();
        this.validate();
    }

    public onBinValue(event: CardBinValueData): void {
        if (event.encryptedBin && this.hasIneligibleCardError) this.clearIneligibleCardError();
    }

    public cancel(): void {
        clearTimeout(this.debounceTimer);
        this.requestKey = undefined;
    }

    private get card(): CardElement | undefined {
        return this.options.getCard();
    }

    private get hasIneligibleCardError(): boolean {
        return this.card?.state.errors?.[ENCRYPTED_CARD_NUMBER]?.error === EMI_INELIGIBLE_CARD_ERROR;
    }

    private showIneligibleCardError(): void {
        this.card?.handleUnsupportedCard({ type: 'card', fieldType: ENCRYPTED_CARD_NUMBER, error: EMI_INELIGIBLE_CARD_ERROR });
    }

    private clearIneligibleCardError(): void {
        this.card?.handleUnsupportedCard({ type: 'card', fieldType: ENCRYPTED_CARD_NUMBER, error: '' });
    }

    private isCurrentRequest(key: string): boolean {
        return key === this.requestKey;
    }

    private hasExpiryDateChangedSinceValidation(): boolean {
        const lastValidated = this.lastValidatedPaymentMethod;
        const { encryptedExpiryMonth, encryptedExpiryYear } = this.card?.state.data ?? {};
        if (!lastValidated || !encryptedExpiryMonth || !encryptedExpiryYear) return false;

        return encryptedExpiryMonth !== lastValidated.encryptedExpiryMonth || encryptedExpiryYear !== lastValidated.encryptedExpiryYear;
    }

    private validate(): void {
        const session = this.options.getSession();
        if (!session) return;

        const selection = this.options.getSelection();
        const paymentMethod = buildEmiValidatePaymentMethod(this.card?.state.data);
        const emiPlan = selection && buildEmiSessionsPlanPayload(selection.plan, this.options.getEmiToken());

        if (!paymentMethod || !emiPlan) {
            this.cancel();
            return;
        }

        const data: CheckoutSessionEmiValidateRequestData = { paymentMethod, emiPlan };

        this.debounceRequest(session, data, JSON.stringify(data));
    }

    private debounceRequest(session: NonNullable<ICore['session']>, data: CheckoutSessionEmiValidateRequestData, key: string): void {
        if (this.isCurrentRequest(key)) return;

        clearTimeout(this.debounceTimer);
        this.requestKey = key;
        this.debounceTimer = setTimeout(() => void this.request(session, data, key), EMI_VALIDATE_DEBOUNCE_MS);
    }

    private async request(session: NonNullable<ICore['session']>, data: CheckoutSessionEmiValidateRequestData, key: string): Promise<void> {
        this.lastValidatedPaymentMethod = data.paymentMethod;

        let response: CheckoutSessionEmiValidateResponse;
        try {
            response = await session.validateEmi(data, EMI_VALIDATE_TIMEOUT_MS);
        } catch {
            // Validation is advisory: on any failure the payment goes ahead and authorisation does the real check
            return;
        }

        if (!this.isCurrentRequest(key) || !isEmiValidateResponse(response)) return;

        if (isEmiValidationIneligible(response)) {
            this.showIneligibleCardError();
        } else if (this.hasIneligibleCardError) {
            this.clearIneligibleCardError();
        }
    }
}
