import { h } from 'preact';
import UIElement from '../internal/UIElement';
import CardElement from '../Card';
import { EMIComponent } from './EMIComponent';
import { TxVariants } from '../tx-variants';
import { buildEmiPlanPayload, getEmiPlansError } from './utils';
import AdyenCheckoutError, { NETWORK_ERROR, ERROR, IMPLEMENTATION_ERROR } from '../../core/Errors/AdyenCheckoutError';
import { AnalyticsInfoEvent, InfoEventType, UiTarget } from '../../core/Analytics/events/AnalyticsInfoEvent';
import { AnalyticsErrorEvent, ErrorEventCode, ErrorEventType } from '../../core/Analytics/events/AnalyticsErrorEvent';
import type { ICore } from '../../core/types';
import type { UIElementStatus } from '../internal/UIElement/types';
import { EMIConfiguration, EMISupportedPaymentMethod } from './types';
import type {
    EmiIssuer,
    EmiPaymentMethodEntry,
    EMIPaymentData,
    EmiPlansResponse,
    EmiPlansState,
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

    private plans?: EmiPlansState;
    private plansPromise?: Promise<EmiPlansState>;
    private emiToken?: string;

    constructor(checkout: ICore, props?: EMIConfiguration) {
        super(checkout, props);

        this.initSupportedPaymentMethods();
    }

    protected override formatProps(props: EMIConfiguration): EMIConfiguration {
        if (this.core.session && props.plans) {
            throw new AdyenCheckoutError(IMPLEMENTATION_ERROR, EMI_PLANS_NOT_SUPPORTED_WITH_SESSIONS_MESSAGE);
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

        this.supportedPaymentMethodElements[EMISupportedPaymentMethod.CARD] = new CardElement(this.core, {
            ...(firstMethod.brands && { brands: firstMethod.brands }),
            ...this.props.supportedPaymentMethodsConfiguration?.card,
            fundingSource: undefined,
            modules: this.props.modules,
            i18n: this.props.i18n,
            _disableClickToPay: true,
            showPayButton: false,
            elementRef: this.elementRef,
            onChange: () => this.onChange()
        });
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

    private readonly loadPlans = (): Promise<EmiPlansState> => {
        this.plansPromise ??= this.requestPlans().then(plans => (this.plans = plans));
        return this.plansPromise;
    };

    private async requestPlans(): Promise<EmiPlansState> {
        if (this.core.session) {
            try {
                const response = await this.core.session.fetchEmiPlans(EMI_PLANS_TIMEOUT_MS);
                this.emiToken = response.emiToken;
                return this.resolvePlans(response);
            } catch (error) {
                const { code, message } = getEmiPlansError(error);
                this.trackError(code, message);
                this.handleError(new AdyenCheckoutError(NETWORK_ERROR, message));
                return { status: 'unavailable' };
            }
        }

        if (this.props.plans) return this.resolvePlans(this.props.plans);

        this.handleError(new AdyenCheckoutError(IMPLEMENTATION_ERROR, EMI_MISSING_PLANS_MESSAGE));
        return { status: 'unavailable' };
    }

    private resolvePlans({ issuers }: EmiPlansResponse): EmiPlansState {
        if (issuers.length) return { status: 'ready', issuers };
        this.trackNoPlans();
        this.handleError(new AdyenCheckoutError(ERROR, EMI_NO_INSTALLMENT_PLANS_MESSAGE));
        return { status: 'unavailable' };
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

    private get issuers(): EmiIssuer[] {
        return this.plans?.status === 'ready' ? this.plans.issuers : [];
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
                emiPlan: this.emiToken
                    ? { token: this.emiToken, planId: selection.plan.planId }
                    : buildEmiPlanPayload(selection.issuer, selection.plan)
            })
        };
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
                initialPlans={this.plans}
                onPlansDisplayed={this.onPlansDisplayed}
                onPlanSelect={this.onPlanSelect}
                showPayButton={this.props.showPayButton}
                payButton={this.payButton}
                setComponentRef={this.setComponentRef}
            />
        );
    }
}

export default EMI;
