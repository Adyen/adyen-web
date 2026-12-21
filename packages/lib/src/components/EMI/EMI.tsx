import { h } from 'preact';
import UIElement from '../internal/UIElement';
import CardElement from '../Card';
import { EMIComponent } from './EMIComponent';
import { TxVariants } from '../tx-variants';
import { EmiCardValidation } from './EmiCardValidation';
import { areValidIssuers, buildEmiPlanPayload, getEmiPlansError } from './utils';
import AdyenCheckoutError, { NETWORK_ERROR, ERROR, IMPLEMENTATION_ERROR } from '../../core/Errors/AdyenCheckoutError';
import { AnalyticsInfoEvent, InfoEventType, UiTarget } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { AnalyticsErrorEvent, ErrorEventCode, ErrorEventType } from '../../core/Analytics/events/AnalyticsErrorEvent';
import type { ICore } from '../../core/types';
import type { CheckoutSessionEmiPlansResponse } from '../../core/CheckoutSession/types';
import type { UIElementStatus } from '../internal/UIElement/types';
import { EMIConfiguration, EMISupportedPaymentMethod } from './types';
import type {
    EmiIssuer,
    EmiPaymentMethodEntry,
    EMIPaymentData,
    EmiSelection,
    EmiSelectTarget,
    EMISupportedPaymentMethodElement,
    EMISupportedPaymentMethodElements
} from './types';
import {
    EMI_MISSING_PLANS_MESSAGE,
    EMI_NO_INSTALLMENT_PLANS,
    EMI_NO_INSTALLMENT_PLANS_MESSAGE,
    EMI_NO_SUPPORTED_PAYMENT_METHOD_MESSAGE,
    EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE,
    EMI_PLANS_TIMEOUT_MS,
    SUPPORTED_PAYMENT_METHODS
} from './constants';

class EMI extends UIElement<EMIConfiguration> {
    public static readonly type = TxVariants.emi;

    private readonly supportedPaymentMethodElements: Partial<EMISupportedPaymentMethodElements> = {};
    private activeSupportedPaymentMethod: EMISupportedPaymentMethod | null = null;

    private issuers: EmiIssuer[] = [];
    private issuersPromise?: Promise<EmiIssuer[]>;
    private emiToken?: string;

    private readonly cardValidation = new EmiCardValidation({
        getSession: () => this.core.session,
        getCard: () => this.card,
        getSelection: () => this.state.emiSelection,
        getEmiToken: () => this.emiToken
    });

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
                this.cardValidation.onCardChange();
            },
            onBinValue: event => {
                this.props.supportedPaymentMethodsConfiguration?.card?.onBinValue?.(event);
                this.cardValidation.onBinValue(event);
            }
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
        if (this.isValid) this.cardValidation.cancel();
        super.submit();
    }

    public override unmount(): this {
        this.cardValidation.cancel();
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

        this.cardValidation.onPlanChange();
    };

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
