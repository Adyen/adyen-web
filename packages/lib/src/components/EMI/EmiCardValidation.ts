import { ENCRYPTED_CARD_NUMBER } from '../internal/SecuredFields/lib/constants';
import { buildEmiIssuerInstallment, buildEmiValidatePaymentMethod, isEmiValidateResponse, isEmiValidationIneligible } from './utils';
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
}

export class EmiCardValidation {
    private key?: string;
    private timer?: ReturnType<typeof setTimeout>;
    private requestId = 0;
    private lastValidatedPaymentMethod?: EmiValidatePaymentMethod;

    constructor(private readonly options: EmiCardValidationOptions) {}

    public onCardChange(): void {
        if (this.hasIneligibleCardError && this.hasCardDetailsChangedSinceValidation()) {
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
        clearTimeout(this.timer);
        this.timer = undefined;
        this.key = undefined;
        this.requestId++;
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

    private hasCardDetailsChangedSinceValidation(): boolean {
        const lastValidated = this.lastValidatedPaymentMethod;
        const { encryptedExpiryMonth, encryptedExpiryYear, holderName } = this.card?.state.data ?? {};
        if (!lastValidated || !encryptedExpiryMonth || !encryptedExpiryYear) return false;

        return (
            encryptedExpiryMonth !== lastValidated.encryptedExpiryMonth ||
            encryptedExpiryYear !== lastValidated.encryptedExpiryYear ||
            (holderName?.trim() ? holderName : undefined) !== lastValidated.holderName
        );
    }

    private validate(): void {
        if (!this.options.getSession()) return;

        const selection = this.options.getSelection();
        const paymentMethod = buildEmiValidatePaymentMethod(this.card?.state.data);

        if (!selection || !paymentMethod) {
            this.cancel();
            return;
        }

        const data: CheckoutSessionEmiValidateRequestData = {
            paymentMethod,
            issuerInstallment: buildEmiIssuerInstallment(selection.issuer, selection.plan)
        };
        const key = JSON.stringify(data);
        if (key === this.key) return;

        this.cancel();
        this.key = key;
        this.timer = setTimeout(() => void this.request(data), EMI_VALIDATE_DEBOUNCE_MS);
    }

    private async request(data: CheckoutSessionEmiValidateRequestData): Promise<void> {
        const session = this.options.getSession();
        if (!session) return;

        const requestId = ++this.requestId;
        this.lastValidatedPaymentMethod = data.paymentMethod;

        let response: CheckoutSessionEmiValidateResponse;
        try {
            response = await session.validateEmi(data, EMI_VALIDATE_TIMEOUT_MS);
        } catch {
            // Validation is advisory: on any failure the payment goes ahead and authorisation does the real check
            return;
        }

        if (requestId !== this.requestId || !isEmiValidateResponse(response)) return;

        if (isEmiValidationIneligible(response)) {
            this.showIneligibleCardError();
        } else if (this.hasIneligibleCardError) {
            this.clearIneligibleCardError();
        }
    }
}
