import { h } from 'preact';
import UIElement from '../internal/UIElement';
import CardElement from '../Card';
import { EMIComponent } from './EMIComponent';
import { TxVariants } from '../tx-variants';
import type { ICore } from '../../core/types';
import type { UIElementStatus } from '../internal/UIElement/types';
import type { PaymentData } from '../../types/global-types';
import { EMISupportedPaymentMethod } from './types';
import type { EMIConfiguration, EMIPaymentData, EMISupportedPaymentMethodElement, EMISupportedPaymentMethodElements } from './types';
import { SUPPORTED_PAYMENT_METHODS } from './constants';

class EMI extends UIElement<EMIConfiguration> {
    public static readonly type = TxVariants.emi;

    private readonly supportedPaymentMethodElements: Partial<EMISupportedPaymentMethodElements> = {};
    private activeSupportedPaymentMethod: EMISupportedPaymentMethod | null = null;

    constructor(checkout: ICore, props?: EMIConfiguration) {
        super(checkout, props);
        if (this.validateSupportedPaymentMethods()) {
            this.initSupportedPaymentMethods();
        } else {
            const types = this.props.supportedPaymentMethods?.map(m => m.type).join(', ') || '';
            console.warn(
                `EMI: No valid supported payment methods found. Received types: [${types}]. Supported types: [${Object.keys(SUPPORTED_PAYMENT_METHODS).join(', ')}].`
            );
        }
    }

    private validateSupportedPaymentMethods(): boolean {
        if (!this.props.supportedPaymentMethods?.length) return false;

        return this.props.supportedPaymentMethods.some(method => SUPPORTED_PAYMENT_METHODS[method.type] !== undefined);
    }

    private initSupportedPaymentMethods(): void {
        const firstMethod = this.props.supportedPaymentMethods?.find(m => SUPPORTED_PAYMENT_METHODS[m.type] !== undefined);
        if (!firstMethod) return;

        this.activeSupportedPaymentMethod = SUPPORTED_PAYMENT_METHODS[firstMethod.type];

        const card = new CardElement(this.core, {
            onError: this.props.onError,
            ...this.props.supportedPaymentMethodsConfiguration?.card,
            modules: this.props.modules,
            i18n: this.props.i18n,
            _disableClickToPay: true,
            showPayButton: false,
            // Required for every EMI supported payment method: EMI renders it, so the core must not keep a ref and remount it on update().
            isDropin: true,
            elementRef: this.elementRef,
            // The secured fields call the card's key handler, so Enter must go back through EMI
            onEnterKeyPressed: (activeElement: Element) => this.onEnterKeyPressed(activeElement, this),
            onChange: ({ errors, valid }) => this.setState({ errors, valid })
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
        return this.validateSupportedPaymentMethods()
            ? Promise.resolve()
            : Promise.reject(new Error('EMI: No valid supported payment methods available'));
    }

    public get isValid(): boolean {
        return this.activeSupportedPaymentMethodElement?.isValid ?? false;
    }

    public formatData(): EMIPaymentData | PaymentData {
        if (!this.activeSupportedPaymentMethodElement) return { paymentMethod: { type: EMI.type } };
        return this.activeSupportedPaymentMethodElement.formatData();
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

    protected override componentToRender(): h.JSX.Element {
        return (
            <EMIComponent
                activeSupportedPaymentMethodElement={this.activeSupportedPaymentMethodElement ?? null}
                payButton={this.payButton}
                setComponentRef={this.setComponentRef}
            />
        );
    }
}

export default EMI;
