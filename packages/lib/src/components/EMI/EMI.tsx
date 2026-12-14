import { h } from 'preact';
import UIElement from '../internal/UIElement';
import CardElement from '../Card';
import { EMIComponent } from './EMIComponent';
import { TxVariants } from '../tx-variants';
import {
    areValidIssuers,
    buildEmiIssuerInstallment,
    buildEmiPlanPayload,
    buildEmiValidatePaymentMethod,
    getEmiPlansError,
    isEmiValidateResponse,
    isEmiValidationIneligible
} from './utils';
import AdyenCheckoutError, { NETWORK_ERROR, ERROR, IMPLEMENTATION_ERROR } from '../../core/Errors/AdyenCheckoutError';
import { AnalyticsInfoEvent, InfoEventType, UiTarget } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { AnalyticsErrorEvent, ErrorEventCode, ErrorEventType } from '../../core/Analytics/events/AnalyticsErrorEvent';
import type { ICore } from '../../core/types';
import type {
    CheckoutSessionEmiPlansResponse,
    CheckoutSessionEmiValidateRequestData,
    CheckoutSessionEmiValidateResponse
} from '../../core/CheckoutSession/types';
import { ENCRYPTED_CARD_NUMBER } from '../internal/SecuredFields/lib/constants';
import type { CardBinValueData } from '../internal/SecuredFields/lib/types';
import type { UIElementStatus } from '../internal/UIElement/types';
import { EMIConfiguration, EMISupportedPaymentMethod } from './types';
import type {
    EmiIssuer,
    EmiPaymentMethodEntry,
    EMIPaymentData,
    EmiSelection,
    EmiSelectTarget,
    EmiValidatePaymentMethod,
    EMISupportedPaymentMethodElement,
    EMISupportedPaymentMethodElements
} from './types';
import {
    EMI_MISSING_PLANS_MESSAGE,
    EMI_NO_INSTALLMENT_PLANS,
    EMI_NO_INSTALLMENT_PLANS_MESSAGE,
    EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE,
    EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE,
    EMI_INELIGIBLE_CARD_ERROR,
    EMI_PLANS_TIMEOUT_MS,
    EMI_VALIDATE_DEBOUNCE_MS,
    EMI_VALIDATE_TIMEOUT_MS,
    SUPPORTED_PAYMENT_METHODS
} from './constants';

class EMI extends UIElement<EMIConfiguration> {
    public static readonly type = TxVariants.emi;

    private readonly supportedPaymentMethodElements: Partial<EMISupportedPaymentMethodElements> = {};
    private activeSupportedPaymentMethod: EMISupportedPaymentMethod | null = null;

    private issuers: EmiIssuer[] = [];
    private issuersPromise?: Promise<EmiIssuer[]>;
    private emiToken?: string;

    private validationKey?: string;
    private validationTimer?: ReturnType<typeof setTimeout>;
    private validationRequestId = 0;
    private lastValidatedPaymentMethod?: EmiValidatePaymentMethod;

    constructor(checkout: ICore, props?: EMIConfiguration) {
        super(checkout, props);

        this.initSupportedPaymentMethods();
    }

    protected override formatProps(props: EMIConfiguration): EMIConfiguration {
        if (this.core.session && props.issuers) {
            console.warn(EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE);
        }

        return super.formatProps(props);
    }

    private get paymentMethodEntry(): EmiPaymentMethodEntry | undefined {
        return this.getPaymentMethodFromPaymentMethodsResponse(EMI.type, this.props.paymentMethodId);
    }

    private initSupportedPaymentMethods(): void {
        const firstMethod = this.paymentMethodEntry?.supportedPaymentMethods?.find(m => SUPPORTED_PAYMENT_METHODS[m.type] !== undefined);
        if (!firstMethod) return;

        this.activeSupportedPaymentMethod = SUPPORTED_PAYMENT_METHODS[firstMethod.type];

        const card = new CardElement(this.core, {
            onError: this.props.onError,
            ...(firstMethod.brands && { brands: firstMethod.brands }),
            ...this.props.supportedPaymentMethodsConfiguration?.card,
            fundingSource: undefined,
            installmentOptions: {},
            modules: this.props.modules,
            i18n: this.props.i18n,
            _disableClickToPay: true,
            showPayButton: false,
            // Required for every EMI supported payment method: EMI renders it, so the core must not keep a ref and remount it on update().
            isDropin: true,
            elementRef: this.elementRef,
            // The secured fields call the card's key handler, so Enter must go back through EMI
            onEnterKeyPressed: (activeElement: Element) => this.onEnterKeyPressed(activeElement, this),
            onChange: ({ errors, valid }) => {
                this.setState({ errors, valid });
                this.onChange();
                this.onCardChange();
            },
            onBinValue: this.onCardBinValue
        });
        // The card falls back to the disclaimer of its own payment methods entry; only the EMI pay button may show one
        card.props = { ...card.props, disclaimerMessage: undefined };
        this.supportedPaymentMethodElements[EMISupportedPaymentMethod.CARD] = card;
    }

    public get card(): CardElement | undefined {
        return this.supportedPaymentMethodElements[EMISupportedPaymentMethod.CARD];
    }

    public override get additionalInfo(): string {
        return this.props.i18n?.get('emi.subtitle') ?? '';
    }

    private get activeSupportedPaymentMethodElement(): EMISupportedPaymentMethodElement | undefined {
        return this.activeSupportedPaymentMethod ? this.supportedPaymentMethodElements[this.activeSupportedPaymentMethod] : undefined;
    }

    public override isAvailable(): Promise<void> {
        if (this.activeSupportedPaymentMethod) return Promise.resolve();

        this.trackError(ErrorEventCode.EMI_NO_SUPPORTED_PAYMENT_METHOD, EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE);
        return Promise.reject(new AdyenCheckoutError(ERROR, EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE));
    }

    private trackError(code: ErrorEventCode, message: string): void {
        const event = new AnalyticsErrorEvent({
            component: this.type,
            errorType: ErrorEventType.apiError,
            code,
            message
        });

        this.submitAnalytics(event);
    }

    private readonly loadPlans = (): Promise<EmiIssuer[]> => {
        this.issuersPromise ??= this.requestPlans().then(issuers => (this.issuers = issuers));
        return this.issuersPromise;
    };

    private async requestPlans(): Promise<EmiIssuer[]> {
        if (!this.core.session) {
            if (areValidIssuers(this.props.issuers)) return this.resolvePlans(this.props.issuers);

            console.warn(EMI_MISSING_PLANS_MESSAGE);
            this.handleError(new AdyenCheckoutError(IMPLEMENTATION_ERROR, EMI_MISSING_PLANS_MESSAGE));
            return [];
        }

        let response: CheckoutSessionEmiPlansResponse;
        try {
            response = await this.core.session.fetchEmiPlans(EMI_PLANS_TIMEOUT_MS);
        } catch (error) {
            const { code, message } = getEmiPlansError(error);
            this.trackError(code, message);
            console.warn(message);
            this.handleError(new AdyenCheckoutError(NETWORK_ERROR, message));
            return [];
        }

        this.emiToken = response.emiToken;
        return this.resolvePlans(response.issuers);
    }

    private resolvePlans(issuers: EmiIssuer[]): EmiIssuer[] {
        if (issuers.length) return issuers;
        this.trackNoPlans();
        console.warn(EMI_NO_INSTALLMENT_PLANS_MESSAGE);
        this.handleError(new AdyenCheckoutError(ERROR, EMI_NO_INSTALLMENT_PLANS_MESSAGE));
        return [];
    }

    private trackNoPlans(): void {
        const event = new AnalyticsInfoEvent({
            component: this.type,
            type: InfoEventType.validationError,
            validationErrorCode: EMI_NO_INSTALLMENT_PLANS,
            validationErrorMessage: EMI_NO_INSTALLMENT_PLANS_MESSAGE
        });
        this.submitAnalytics(event);
    }

    public get isValid(): boolean {
        return !!this.state.emiSelection && (this.activeSupportedPaymentMethodElement?.isValid ?? false);
    }

    public formatData(): EMIPaymentData {
        if (!this.activeSupportedPaymentMethodElement) return { paymentMethod: { type: EMI.type } };

        const selection: EmiSelection | undefined = this.state.emiSelection;

        return {
            ...this.activeSupportedPaymentMethodElement.formatData(),
            ...(selection && {
                emiPlan: buildEmiPlanPayload(selection.issuer, selection.plan, this.emiToken)
            })
        };
    }

    public override submit(): void {
        // A response that arrives once the payment has started must not flag the card being paid with
        if (this.isValid) this.cancelValidation();
        super.submit();
    }

    public override unmount(): this {
        this.cancelValidation();
        return super.unmount();
    }

    public override showValidation(): this {
        super.showValidation();
        this.activeSupportedPaymentMethodElement?.showValidation();
        return this;
    }

    public override setStatus(status: UIElementStatus): this {
        super.setStatus(status);
        this.activeSupportedPaymentMethodElement?.setStatus(status);
        return this;
    }

    protected override beforeRender(configSetByMerchant?: EMIConfiguration): void {
        if (configSetByMerchant?.originalAction) {
            return;
        }

        const event = new AnalyticsInfoEvent({
            type: InfoEventType.rendered,
            component: this.type,
            configData: {
                showPayButton: this.props.showPayButton,
                fundingSource: this.activeSupportedPaymentMethod ?? 'none'
            }
        });

        this.submitAnalytics(event);
    }

    private readonly onPlansDisplayed = (emiSelection: EmiSelection): void => {
        this.setState({ emiSelection });
        this.trackSelectDisplayed(
            UiTarget.emiProvider,
            this.issuers.map(issuer => issuer.issuerCode),
            emiSelection.issuer.issuerCode
        );
        this.trackPlansDisplayed(emiSelection);
    };

    private readonly onPlanSelect = (emiSelection: EmiSelection, target: EmiSelectTarget): void => {
        this.setState({ emiSelection });

        const event = new AnalyticsInfoEvent({
            component: this.type,
            type: InfoEventType.selected,
            target,
            selectedValue: target === UiTarget.emiPlan ? String(emiSelection.plan.tenureMonths) : emiSelection.issuer.issuerCode,
            issuer: emiSelection.issuer.issuerCode
        });
        this.submitAnalytics(event);

        if (target === UiTarget.emiProvider) this.trackPlansDisplayed(emiSelection);

        // Showing the error removes the encrypted number from the card state. Clearing it makes the
        // secured field send the number again, which then validates the card against the new plan.
        if (this.hasIneligibleCardError) this.clearIneligibleCardError();
        this.validateCard();
    };

    private get hasIneligibleCardError(): boolean {
        return this.card?.state.errors?.[ENCRYPTED_CARD_NUMBER]?.error === EMI_INELIGIBLE_CARD_ERROR;
    }

    private showIneligibleCardError(): void {
        this.card?.handleUnsupportedCard({ type: 'card', fieldType: ENCRYPTED_CARD_NUMBER, error: EMI_INELIGIBLE_CARD_ERROR });
    }

    private clearIneligibleCardError(): void {
        this.card?.handleUnsupportedCard({ type: 'card', fieldType: ENCRYPTED_CARD_NUMBER, error: '' });
    }

    private readonly onCardChange = (): void => {
        if (this.hasIneligibleCardError && this.hasCardDetailsChangedSinceValidation()) {
            this.clearIneligibleCardError();
            return;
        }

        this.validateCard();
    };

    /**
     * While the error shows, the secured field holds back the card number, so a corrected expiry date
     * or holder name can only be validated once the error is cleared.
     */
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

    /**
     * The secured field holds back the card number while the shopper's number is flagged as unsupported,
     * and a new BIN does not clear an error that the bin lookup did not set.
     */
    private readonly onCardBinValue = (event: CardBinValueData): void => {
        this.props.supportedPaymentMethodsConfiguration?.card?.onBinValue?.(event);

        if (event.encryptedBin && this.hasIneligibleCardError) this.clearIneligibleCardError();
    };

    private cancelValidation(): void {
        clearTimeout(this.validationTimer);
        this.validationTimer = undefined;
        this.validationKey = undefined;
        this.validationRequestId++;
    }

    private validateCard(): void {
        if (!this.core.session) return;

        const selection: EmiSelection | undefined = this.state.emiSelection;
        const paymentMethod = buildEmiValidatePaymentMethod(this.card?.state.data);

        if (!selection || !paymentMethod) {
            this.cancelValidation();
            return;
        }

        const data: CheckoutSessionEmiValidateRequestData = {
            paymentMethod,
            issuerInstallment: buildEmiIssuerInstallment(selection.issuer, selection.plan)
        };
        const key = JSON.stringify(data);
        if (key === this.validationKey) return;

        this.cancelValidation();
        this.validationKey = key;
        this.validationTimer = setTimeout(() => void this.requestValidation(data), EMI_VALIDATE_DEBOUNCE_MS);
    }

    private async requestValidation(data: CheckoutSessionEmiValidateRequestData): Promise<void> {
        const { session } = this.core;
        if (!session) return;

        const requestId = ++this.validationRequestId;
        this.lastValidatedPaymentMethod = data.paymentMethod;

        let response: CheckoutSessionEmiValidateResponse;
        try {
            response = await session.validateEmi(data, EMI_VALIDATE_TIMEOUT_MS);
        } catch {
            // Validation is advisory: on any failure the payment goes ahead and authorisation does the real check
            return;
        }

        if (requestId !== this.validationRequestId || !isEmiValidateResponse(response)) return;

        if (isEmiValidationIneligible(response)) {
            this.showIneligibleCardError();
        } else if (this.hasIneligibleCardError) {
            this.clearIneligibleCardError();
        }
    }

    private trackPlansDisplayed({ issuer, plan }: EmiSelection): void {
        this.trackSelectDisplayed(
            UiTarget.emiPlan,
            issuer.plans.map(candidate => String(candidate.tenureMonths)),
            String(plan.tenureMonths)
        );
    }

    private trackSelectDisplayed(target: EmiSelectTarget, presentedValues: string[], selectedValue: string): void {
        const event = new AnalyticsInfoEvent({
            component: this.type,
            type: InfoEventType.displayed,
            target,
            presentedValues,
            selectedValue
        });
        this.submitAnalytics(event);
    }

    protected override componentToRender(): h.JSX.Element | null {
        const element = this.activeSupportedPaymentMethodElement;
        if (!element) return null;

        return (
            <EMIComponent
                activeSupportedPaymentMethodElement={element}
                loadPlans={this.loadPlans}
                initialIssuers={this.issuers}
                onPlansDisplayed={this.onPlansDisplayed}
                onPlanSelect={this.onPlanSelect}
                payButton={this.payButton}
                setComponentRef={this.setComponentRef}
            />
        );
    }
}

export default EMI;
