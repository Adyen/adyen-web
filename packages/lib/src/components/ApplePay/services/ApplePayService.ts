import { ApplePayConfiguration, ApplePayPaymentAuthorizationResult } from '../types';

export interface ApplePayServiceOptions {
    version: number;
    onError: (error?: unknown) => void;
    onCancel?: (event: ApplePayJS.Event) => void;
    onValidateMerchant: NonNullable<ApplePayConfiguration['onValidateMerchant']>;
    onCouponCodeChanged?: ApplePayConfiguration['onCouponCodeChanged'];
    onPaymentMethodSelected?: ApplePayConfiguration['onPaymentMethodSelected'];
    onShippingMethodSelected?: ApplePayConfiguration['onShippingMethodSelected'];
    onShippingContactSelected?: ApplePayConfiguration['onShippingContactSelected'];
    onPaymentAuthorized: (
        resolve: (result: ApplePayPaymentAuthorizationResult) => void,
        reject: (result: ApplePayPaymentAuthorizationResult) => void,
        event: ApplePayJS.ApplePayPaymentAuthorizedEvent
    ) => void;
}

/**
 * An authorization result always carries a numeric 'status'. Anything else reaching the completion of a
 * payment is a rejection reason that is not a result - an exception thrown by the payment chain, typically.
 */
function isAuthorizationResult(value: unknown): value is ApplePayPaymentAuthorizationResult {
    return typeof value === 'object' && value !== null && 'status' in value && typeof value.status === 'number';
}

class ApplePayService {
    private session: ApplePaySession;
    private readonly options: ApplePayServiceOptions;

    constructor(paymentRequest: ApplePayJS.ApplePayPaymentRequest, options: ApplePayServiceOptions) {
        this.options = options;
        const {
            onValidateMerchant,
            onPaymentAuthorized,
            onCancel,
            onPaymentMethodSelected,
            onShippingContactSelected,
            onShippingMethodSelected,
            onCouponCodeChanged
        } = options;

        this.session = new ApplePaySession(options.version, paymentRequest);
        this.session.onvalidatemerchant = event => {
            void this.onvalidatemerchant(event, onValidateMerchant);
        };
        this.session.onpaymentauthorized = event => {
            void this.onpaymentauthorized(event, onPaymentAuthorized);
        };

        this.session.oncancel = event => {
            this.oncancel(event, onCancel);
        };

        if (typeof onPaymentMethodSelected === 'function') {
            this.session.onpaymentmethodselected = event => {
                void this.onpaymentmethodselected(event, onPaymentMethodSelected);
            };
        }

        if (typeof onShippingContactSelected === 'function') {
            this.session.onshippingcontactselected = event => {
                void this.onshippingcontactselected(event, onShippingContactSelected);
            };
        }

        if (typeof onShippingMethodSelected === 'function') {
            this.session.onshippingmethodselected = event => {
                void this.onshippingmethodselected(event, onShippingMethodSelected);
            };
        }

        if (typeof onCouponCodeChanged === 'function') {
            this.session.oncouponcodechanged = event => {
                void this.oncouponcodechanged(event, onCouponCodeChanged);
            };
        }
    }

    /**
     * Begins the merchant validation process.
     * When this method is called, the payment sheet is presented and the merchant validation process is initiated.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/begin}
     */
    begin() {
        return this.session.begin();
    }

    /**
     * An event handler that is called when the payment sheet is displayed.
     * Use this attribute to request and return a merchant session.
     * @param event - An ApplePayValidateMerchantEvent object (contains validationURL)
     * @param onValidateMerchant - A function implemented by the merchant that will resolve with the merchantSession
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/onvalidatemerchant}
     */
    onvalidatemerchant(event: ApplePayJS.ApplePayValidateMerchantEvent, onValidateMerchant: ApplePayServiceOptions['onValidateMerchant']) {
        return new Promise<unknown>((resolve, reject) => {
            void onValidateMerchant(resolve, reject, event.validationURL);
        })
            .then(response => {
                this.session.completeMerchantValidation(response);
            })
            .catch(error => {
                try {
                    this.session.abort();
                } catch (abortError) {
                    // The session was already canceled, and the 'oncancel' event has reported it. No need to call 'onError' again
                    console.warn('ApplePayService: onvalidatemerchant session.abort() failed', abortError);
                    return;
                }
                this.options.onError(error);
            });
    }

    /**
     * An event handler that is called when the user has authorized the Apple Pay payment with Touch ID, Face ID, or passcode.
     * The onpaymentauthorized function must complete the payment and respond by calling completePayment before the 30 second timeout.
     *
     * @param event - An ApplePayPaymentAuthorizedEvent object (contains payment).
     * @param onPaymentAuthorized - A function that will complete the payment when resolved. Use this promise to process the payment.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/onpaymentauthorized}
     */
    onpaymentauthorized(
        event: ApplePayJS.ApplePayPaymentAuthorizedEvent,
        onPaymentAuthorized: ApplePayServiceOptions['onPaymentAuthorized']
    ): Promise<void> {
        return new Promise((resolve, reject) => onPaymentAuthorized(resolve, reject, event))
            .then((result: ApplePayPaymentAuthorizationResult) => {
                this.completePayment(result);
            })
            .catch((resultOrError: unknown) => {
                const result = isAuthorizationResult(resultOrError) ? resultOrError : { status: ApplePaySession.STATUS_FAILURE };
                this.completePayment(result);
            });
    }

    /**
     * Completes the payment, telling the Apple Pay sheet whether it succeeded or failed.
     *
     * The session throws when it can no longer be completed (the shopper dismissed the sheet or the 30 second
     * completion window elapsed), or when it rejects the result. The exception is logged here rather than
     * escaping as an unhandled rejection.
     *
     * @param result - The authorization result to complete the payment with
     */
    private completePayment(result: ApplePayPaymentAuthorizationResult): void {
        try {
            this.session.completePayment(result);
        } catch (error) {
            console.warn('ApplePayService: onpaymentauthorized session.completePayment() failed', error);
        }
    }

    /**
     * Completes an Apple Pay selection callback, catching exceptions thrown when the session can no longer be
     * completed (for example, after sheet dismissal or timeout) so they are logged instead of escaping or
     * triggering a second completion attempt with the thrown error.
     */
    private completeSelection(handlerName: string, methodName: string, complete: () => void): void {
        try {
            complete();
        } catch (error) {
            console.warn(`ApplePayService: ${handlerName} session.${methodName}() failed`, error);
        }
    }

    /**
     * An event handler that is called when a new payment method is selected.
     * The onpaymentmethodselected function must resolve before the 30 second timeout
     *
     * @param event - An ApplePayPaymentMethodSelectedEvent object (contains paymentMethod).
     * @param onPaymentMethodSelected - A function that will complete the payment when resolved. Use this promise to process the payment.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/onpaymentmethodselected}
     */
    onpaymentmethodselected(
        event: ApplePayJS.ApplePayPaymentMethodSelectedEvent,
        onPaymentMethodSelected: NonNullable<ApplePayServiceOptions['onPaymentMethodSelected']>
    ): Promise<void> {
        const complete = (paymentMethodUpdate: ApplePayJS.ApplePayPaymentMethodUpdate) => {
            this.completeSelection('onpaymentmethodselected', 'completePaymentMethodSelection', () => {
                this.session.completePaymentMethodSelection(paymentMethodUpdate);
            });
        };

        return new Promise<ApplePayJS.ApplePayPaymentMethodUpdate>((resolve, reject) =>
            onPaymentMethodSelected(resolve, reject, event)
        ).then(complete, complete);
    }

    /**
     * An event handler that is called when a new shipping contact is selected.
     * The onshippingcontactselected function must resolve before the 30 second timeout
     * @param event - An ApplePayShippingContactSelectedEvent object (contains shippingContact).
     * @param onShippingContactSelected - A function that will complete the selection of a shipping contact with an update.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/onshippingcontactselected}
     */
    onshippingcontactselected(
        event: ApplePayJS.ApplePayShippingContactSelectedEvent,
        onShippingContactSelected: NonNullable<ApplePayServiceOptions['onShippingContactSelected']>
    ): Promise<void> {
        const complete = (shippingContactUpdate: ApplePayJS.ApplePayShippingContactUpdate) => {
            this.completeSelection('onshippingcontactselected', 'completeShippingContactSelection', () => {
                this.session.completeShippingContactSelection(shippingContactUpdate);
            });
        };

        return new Promise<ApplePayJS.ApplePayShippingContactUpdate>((resolve, reject) =>
            onShippingContactSelected(resolve, reject, event)
        ).then(complete, complete);
    }

    /**
     * An event handler that is called when a new shipping method is selected.
     * The onshippingmethodselected function must resolve before the 30 second timeout
     * @param event - An ApplePayShippingMethodSelectedEvent object (contains shippingMethod).
     * @param onShippingMethodSelected - A function that will complete the selection of a shipping method with an update.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/onshippingmethodselected}
     */
    onshippingmethodselected(
        event: ApplePayJS.ApplePayShippingMethodSelectedEvent,
        onShippingMethodSelected: NonNullable<ApplePayServiceOptions['onShippingMethodSelected']>
    ): Promise<void> {
        const complete = (shippingMethodUpdate: ApplePayJS.ApplePayShippingMethodUpdate) => {
            this.completeSelection('onshippingmethodselected', 'completeShippingMethodSelection', () => {
                this.session.completeShippingMethodSelection(shippingMethodUpdate);
            });
        };

        return new Promise<ApplePayJS.ApplePayShippingMethodUpdate>((resolve, reject) =>
            onShippingMethodSelected(resolve, reject, event)
        ).then(complete, complete);
    }

    /**
     * An event handler called by the system when the user enters or updates a coupon code.
     * The oncouponcodechanged function must resolve before the 30 second timeout
     * @param event - An ApplePayCouponCodeChangedEvent object (contains couponCode).
     * @param onCouponCodeChanged - A function that will complete the entry or update of a coupon code with an update.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/oncouponcodechanged}
     */
    oncouponcodechanged(
        event: ApplePayJS.ApplePayCouponCodeChangedEvent,
        onCouponCodeChanged: NonNullable<ApplePayServiceOptions['onCouponCodeChanged']>
    ): Promise<void> {
        const complete = (couponCodeUpdate: ApplePayJS.ApplePayCouponCodeUpdate) => {
            this.completeSelection('oncouponcodechanged', 'completeCouponCodeChange', () => {
                this.session.completeCouponCodeChange(couponCodeUpdate);
            });
        };

        return new Promise<ApplePayJS.ApplePayCouponCodeUpdate>((resolve, reject) =>
            onCouponCodeChanged(resolve, reject, event)
        ).then(complete, complete);
    }

    /**
     * An event handler that is automatically called when the payment UI is dismissed.
     * This function can be called even after an onpaymentauthorized event has been dispatched.
     * @param event - An ApplePayJS.Event object
     * @param onCancel - A function that will complete the cancellation of the payment.
     * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaysession/oncancel}
     */
    oncancel(event: ApplePayJS.Event, onCancel?: (event: ApplePayJS.Event) => void): void {
        onCancel?.(event);
    }
}

export default ApplePayService;
