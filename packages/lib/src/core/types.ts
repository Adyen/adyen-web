import Session from './CheckoutSession';
import PaymentMethods from './ProcessResponse/PaymentMethods';
import AdyenCheckoutError from './Errors/AdyenCheckoutError';
import UIElement from '../components/internal/UIElement';
import type { CustomTranslations } from '../language/types';
import type {
    Order,
    OrderUpdatedData,
    OrderStatus,
    PaymentAction,
    PaymentMethodsResponse,
    ActionHandledReturnObject,
    CheckoutAdvancedFlowResponse,
    PaymentMethodsRequestData,
    SessionsResponse,
    ResultCode,
    PaymentData,
    PaymentAmount
} from '../types/global-types';
import type { AnalyticsOptions } from './Analytics/types';
import RiskModule, { RiskModuleOptions } from './RiskModule/RiskModule';
import type { onBalanceCheckCallbackType, onOrderRequestCallbackType } from '../components/Giftcard/types';
import type { SRPanelConfig } from './Errors/types';
import type { NewableComponent } from './core.registry';
import type { onOrderCancelType } from '../components/Dropin/types';
import { Resources } from './Context/Resources';
import Language from '../language';
import { SRPanel } from './Errors/SRPanel';
import { IAnalytics } from './Analytics/Analytics';
import type { DonationOptions } from '../components/Donation/types';
import type { GENERIC_OPTIONS } from './config';
import type { UIElementProps } from '../components/internal/UIElement/types';
import type { ThreeDS2ConfigProps } from '../components/ThreeDS2/types';

export { CheckoutSession } from './CheckoutSession/types';

/**
 * The subset of the merchant configuration that is forwarded to every Component (see GENERIC_OPTIONS).
 * Every property is optional, since only the ones set by the merchant are forwarded
 * @group Core
 */
export type GlobalOptions = Partial<Pick<CoreConfiguration, Extract<keyof CoreConfiguration, (typeof GENERIC_OPTIONS)[number]>>>;

/**
 * @internal
 * The props that the Core provides to every Component it creates
 * @group Core
 */
export type CorePropsForComponent = Omit<GlobalOptions, 'session'> & {
    core: ICore;
    i18n: Language;
    modules: CoreModules;
    session?: Session;
    loadingContext: string;
    cdnContext: string;
    createFromAction: ICore['createFromAction'];
};

/** @group Core */
export type CreateFromActionOptions = Partial<UIElementProps> &
    Pick<ThreeDS2ConfigProps, 'challengeWindowSize' | 'isMDFlow' | 'on3DS2RedirectFlowComplete' | 'usePasskeyIFrameAttributes'>;

/** @group Core */
export interface ICore {
    initialize(): Promise<ICore>;
    register(...items: NewableComponent[]): void;
    update(props: Partial<CoreConfiguration>, options?: { shouldReinitializeCheckout?: boolean }): Promise<ICore>;
    remove(component): ICore;
    submitDetails(details: AdditionalDetailsData['data']): void;
    getCorePropsForComponent(): CorePropsForComponent;
    getComponent(txVariant: string): NewableComponent | undefined;
    createFromAction(action: PaymentAction, options?: CreateFromActionOptions): UIElement;
    storeElementReference(element: UIElement): void;
    processPayment(data: PaymentData): void;
    options: CoreConfiguration;
    modules: CoreModules;
    paymentMethodsResponse: PaymentMethods;
    session?: Session;
}

/** @group Core */
export type CoreModules = Readonly<{
    risk: RiskModule;
    analytics: IAnalytics;
    resources: Resources;
    i18n: Language;
    srPanel: SRPanel;
}>;

/** @group Callbacks */
export type PaymentCompletedData = SessionsResponse | { resultCode: ResultCode; donationToken?: string; askDonation?: boolean };

/** @group Callbacks */
export type PaymentFailedData = SessionsResponse | { resultCode: ResultCode };

/** @group Callbacks */
export type SubmitData = {
    data: PaymentData;
    isValid: boolean;
};

/** @group Callbacks */
export type SubmitActions = {
    resolve: (response: CheckoutAdvancedFlowResponse) => void;
    reject: (error?: Pick<CheckoutAdvancedFlowResponse, 'error'>) => void;
};

/** @group Callbacks */
export type ReviewDetails = {
    orderStatus?: OrderStatus;
};

/** @group Callbacks */
export type AdditionalDetailsData = {
    data: {
        details: {
            redirectResult?: string;
            threeDSResult?: string;
            [key: string]: string | undefined;
        };
        paymentData?: string;
        sessionData?: string;
    };
};

/** @group Callbacks */
export type AdditionalDetailsActions = {
    resolve: (response: CheckoutAdvancedFlowResponse) => void;
    reject: () => void;
};

/** @group Callbacks */
export type BeforeSubmitActions = {
    resolve: (data: PaymentData) => void;
    reject: () => void;
};

/** @group Callbacks */
export type OnChangeDataErrors = Record<
    string,
    { isValid: boolean; errorMessage: string; errorI18n: string; error?: string; rootNode?: HTMLElement }
>;

/** @group Callbacks */
export type OnChangeData = {
    data: PaymentData;
    isValid: boolean;
    valid?: {
        [fieldKey: string]: boolean;
    };
    errors?: OnChangeDataErrors;
};

/** @group Core */
export interface CoreConfiguration {
    /**
     * The payment session object from your call to /sessions.
     */
    session?: {
        id: string;
        sessionData?: string;
        shopperEmail?: string;
        telephoneNumber?: string;
    };
    /**
     * Use 'test'. When you're ready to accept live payments, change the value to one of our {@link https://docs.adyen.com/checkout/drop-in-web#testing-your-integration | live environments}.
     */
    environment?: 'test' | 'live' | 'live-us' | 'live-au' | 'live-apse' | 'live-in' | 'live-nea';

    /**
     * Show or hides a Pay Button for each payment method
     * @default true
     */
    showPayButton?: boolean;

    /**
     * A public key linked to your web service user, used for {@link https://docs.adyen.com/user-management/client-side-authentication | client-side authentication}.
     */
    clientKey?: string;

    /**
     * The shopper's locale. This is used to set the language rendered in the UI.
     * For a list of supported locales, see {@link https://docs.adyen.com/checkout/components-web/localization-components | Localization}.
     * For adding a custom locale, see {@link https://docs.adyen.com/checkout/components-web/localization-components#create-localization | Create localization}.*
     */
    locale?: string;

    /**
     * Custom translations and localizations
     * See {@link https://docs.adyen.com/checkout/components-web/localization-components | Localizing Components}
     */
    translations?: CustomTranslations;

    /**
     * The full `/paymentMethods` response
     */
    paymentMethodsResponse?: PaymentMethodsResponse;

    /**
     * Amount of the payment
     */
    amount?: PaymentAmount;

    /**
     * Secondary amount of the payment - alternative currency & value converted according to rate
     */
    secondaryAmount?: PaymentAmount;

    /**
     * The shopper's country code. A valid value is an ISO two-character country code (e.g. 'NL').
     */
    countryCode?: string;

    /**
     * Display only these payment methods
     */
    allowPaymentMethods?: string[];

    /**
     * Never display these payment methods
     */
    removePaymentMethods?: string[];

    /**
     * Screen Reader configuration
     */
    srConfig?: SRPanelConfig;

    analytics?: AnalyticsOptions;

    risk?: RiskModuleOptions;

    donation?: DonationOptions;

    order?: Order;

    /**
     * Suppress warnings about configuration issues. ATM this just relates to warnings about multiple instances of checkout on the same page.
     */
    suppressConfigWarnings?: boolean;

    /**
     * Add @adyen/web metadata to the window object.
     * It helps to identify version number and bundle type in the merchant environment
     *
     * @default true
     */
    exposeLibraryMetadata?: boolean;

    /**
     * Called before the page redirect happens.
     * Allows you to perform any sort of action before redirecting the shopper to another page.
     *
     * @param resolve
     * @param reject
     * @param redirectData
     */
    beforeRedirect?(
        resolve: () => void,
        reject: () => void,
        redirectData: {
            url: string;
            method: string;
            data?: Record<string, unknown>;
        }
    ): void;

    /**
     * Called when the shopper selects the Pay button (it only works on Sessions flow)
     *
     * Allows you to add details which will be sent in the payment request to Adyen's servers.
     * For example, you can add shopper details like 'billingAddress', 'deliveryAddress', 'shopperEmail' or 'shopperName'
     *
     * @param state
     * @param component
     * @param actions
     */
    beforeSubmit?(state: PaymentData, component: UIElement, actions: BeforeSubmitActions): Promise<void> | void;

    /**
     * Called when the payment succeeds.
     *
     * The first parameter is the sessions response (when using sessions flow), or the result code.
     *
     * @param data
     * @param component
     */
    onPaymentCompleted?(data: PaymentCompletedData, component?: UIElement): void;

    /**
     * Called when the payment fails.
     *
     * The first parameter is populated when merchant is using sessions, or when the payment was rejected
     * with an object. (Ex: 'action.reject(obj)' ). Otherwise, it will be empty.
     *
     * @param data - session response or resultCode. It can also be undefined if payment was rejected without argument ('action.reject()')
     * @param component
     */
    onPaymentFailed?(data?: PaymentFailedData, component?: UIElement): void;

    /**
     * Callback used in the Advanced flow to perform the /payments API call
     *
     * The payment response must be passed to the 'resolve' function, even if the payment wasn't authorized (Ex: resultCode = Refused).
     * The 'reject' should be used only if a critical error occurred.
     *
     * @param state
     * @param component
     * @param actions
     */
    onSubmit?(state: SubmitData, component: UIElement, actions: SubmitActions): void;

    /**
     * Called before the payment is submitted, allowing the shopper to review their payment details.
     *
     * Note: payment methods that manage their own payment submission internally (e.g. Klarna (Klarna widget flow), PayPal, Apple Pay, Google Pay, AmazonPay, ANCV, PayByBankPix)
     * bypass this callback internally to avoid interrupting their native experiences.
     *
     * @param state
     * @param component
     * @param reviewDetails - Additional data relevant to the review page. Currently holds the 'orderStatus', when a partial payment order is in progress.
     */
    onReview?(state: PaymentData, component: UIElement, reviewDetails: ReviewDetails): void;

    /**
     * Callback used in the Advanced flow to perform the /payments/details API call.
     *
     * The payment response must be passed to the 'resolve' function, even if the payment wasn't authorized (Ex: resultCode = Refused).
     * The 'reject' should be used only if a critical error occurred.
     *
     * @param state
     * @param component - Component submitting details. It is undefined when using checkout.submitDetails()
     * @param actions
     */
    onAdditionalDetails?(state: AdditionalDetailsData, component: UIElement | undefined, actions: AdditionalDetailsActions): void;

    /**
     * Callback invoked when the user is redirected back, and an `action` is included in the response (either `/details` or `/paymentDetails`).
     *
     * The `action` from the response will be converted into a UIElement and passed to the callback.
     * For the tree-shakable integration, register the components beforehand.
     *
     * @param component - The UIElement representing the action, which must be mounted on the page for the user to interact with.
     * @internal - used by PBL
     */
    afterAdditionalDetails?(component: UIElement): void;

    /**
     * Callback called when an action (for example a QR code or 3D Secure 2 authentication screen) needs to be mounted by the merchant.
     *
     * @param actionElement - The UIElement representing the action, which needs to get mounted on the page for the user to interact with.
     */
    onAction?(actionElement: UIElement): void;

    /**
     * Callback called when an action (for example a QR code or 3D Secure 2 authentication screen) is shown to the shopper.
     *
     * @param actionHandled
     */
    onActionHandled?(actionHandled: ActionHandledReturnObject): void;

    onChange?(state: OnChangeData, component: UIElement): void;

    /**
     * Callback called in two different scenarios:
     * - when a critical error happened (network error; implementation error; script failed to load)
     * - when the shopper cancels the payment flow in payment methods that have an overlay (GooglePay, PayPal, ApplePay)
     *
     * @param error
     * @param component
     */
    onError?(error: AdyenCheckoutError, component?: UIElement): void;

    onBalanceCheck?: onBalanceCheckCallbackType;

    onOrderRequest?: onOrderRequestCallbackType;

    /**
     * Called when a Component detects, or is told by a SecuredField, that the Enter key has been pressed.
     * - merchant set config option
     */
    onEnterKeyPressed?(activeElement: Element, component: UIElement): void;

    /**
     * Callback called when it is required to fetch/update the payment methods list.
     * It is currently used mainly on Giftcard flow (Partial orders), since the payment method list might change depending on the amount left to be paid
     *
     * The /paymentMethods response must be passed to the 'resolve' function
     *
     * @param data
     * @param actions
     */
    onPaymentMethodsRequest?(
        data: PaymentMethodsRequestData,
        actions: { resolve: (response: PaymentMethodsResponse) => void; reject: () => void }
    ): void;

    onOrderCancel?: onOrderCancelType;

    /**
     * Called when the gift card balance is less than the transaction amount.
     * Returns an Order object that includes the remaining amount to be paid.
     * In the Sessions flow, it also returns the latest `sessionData`, which should be persisted
     * by the merchant (e.g. to restore the session after a page reload).
     * https://docs.adyen.com/payment-methods/gift-cards/web-component?tab=config-sessions_1
     */
    onOrderUpdated?(data: OrderUpdatedData): void;

    /**
     * @internal
     */
    loadingContext?: string;

    /**
     * Used internally in order to set different URL's instead of using the ones mapped in our codebase.
     *
     * @internal
     */
    _environmentUrls?: {
        api?: string;
        analytics?: string;
        cdn?: {
            images?: string;
            translations?: string;
        };
    };
}
