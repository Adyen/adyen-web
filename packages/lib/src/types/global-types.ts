import { ADDRESS_SCHEMA } from '../components/internal/Address/constants';
import actionTypes from '../core/ProcessResponse/PaymentAction/actionTypes';
import { CardFocusData } from '../components/internal/SecuredFields/lib/types';
import { BankDetailsSchema } from '../components/internal/OpenInvoice/types';

/** @group Shared data */
export type PaymentActionsType = keyof typeof actionTypes;

/**
 * {@link https://docs.adyen.com/api-explorer/#/PaymentSetupAndVerificationService/v51/payments__resParam_action API Explorer /payments action}
 * @group Shared data
 */
export interface PaymentAction {
    /**
     * General type of action that needs to be taken by the client
     */
    type: PaymentActionsType;

    /**
     * Refinement of type of action that needs to be taken by the client (currently only applies to the new 'threeDS2' type)
     */
    subtype?: string;

    /**
     * Specifies the payment method.
     */
    paymentMethodType: string;

    /**
     * When non-empty, contains a value that you must submit to the /payments/details endpoint. In some cases, required for polling.
     */
    paymentData?: string; // comes from the /payments endpoint
    authorisationToken?: string; // comes from the /submitThreeDS2Fingerprint endpoint

    // Redirect Actions

    /**
     * Specifies the HTTP method, for example GET or POST.
     */
    method?: string;

    /**
     * Specifies the URL to redirect to.
     */
    url?: string;

    // Vouchers

    alternativeReference?: string;
    downloadUrl?: string;
    entity?: string;
    expiresAt?: string;
    instructionsUrl?: string;
    issuer?: string;
    maskedTelephoneNumber?: string;
    merchantName?: string;
    merchantReference?: string;
    reference?: string;
    shopperEmail?: string;
    shopperName?: string;

    // QR Code

    qrCodeData?: string;

    // 3DS2

    /**
     * A token to pass to the 3DS2 Component to get the fingerprint/challenge.
     */
    token?: string;

    // SDK

    /**
     * An object containing data to be used in external SDKs like PayPal Buttons SDK.
     */
    sdkData?: {
        [key: string]: any;
    };
}

type Issuer = {
    id: string;
    name: string;
    disabled?: boolean;
};

/**
 * Raw payment method object returned in the /paymentMethods response.
 * @group Shared data
 */
export interface RawPaymentMethod {
    /**
     * The unique payment method code.
     */
    type: string;

    /**
     * The displayable name of this payment method.
     */
    name: string;

    /**
     * A list of issuers for this payment method.
     */
    issuers?: Issuer[];

    /**
     * Configuration props as set by the merchant in the CA and received in the PM object in the /paymentMethods response
     */
    configuration?: object;

    /**
     * Brand for the selected gift card. For example: plastix, hmclub.
     */
    brand?: string;

    /**
     * List of possible brands. For example: visa, mc.
     */
    brands?: string[];

    /**
     * The funding source of the payment method.
     */
    fundingSource?: 'debit' | 'credit' | 'prepaid';

    /**
     * The group where this payment method belongs to.
     */
    group?: PaymentMethodGroup;
}

/**
 * List of the available payment methods
 * {@link https://docs.adyen.com/api-explorer/Checkout/70/post/paymentMethods API Explorer /paymentMethods}.
 * @group Shared data
 */
export interface PaymentMethodsResponse {
    /**
     * Detailed list of payment methods required to generate payment forms.
     */
    paymentMethods?: RawPaymentMethod[];
    /**
     * List of all stored payment methods.
     */
    storedPaymentMethods?: RawStoredPaymentMethod[];
}

/**
 * Raw stored payment method object returned in the /paymentMethods response.
 * @group Shared data
 */
export interface RawStoredPaymentMethod extends RawPaymentMethod {
    id: string;
    name: string;
    supportedShopperInteractions: string[];
    expiryMonth?: string;
    expiryYear?: string;
    holderName?: string;
    iban?: string;
    lastFour?: string;
    networkTxReference?: string;
    ownerName?: string;
    shopperEmail?: string;
    /** The shopper’s issuer account label */
    label?: string;
}

/**
 * The group where this payment method belongs to.
 * @group Shared data
 */
export interface PaymentMethodGroup {
    /**
     * The name of the group.
     */
    name: string;

    /**
     * Echo data to be used if the payment method is displayed as part of this group.
     */
    paymentMethodData: string;

    /**
     * The unique code of the group.
     */
    type: string;
}

/** @group Shared data */
export interface ProcessedPaymentStatusResponse {
    type: string;
    props?: Record<string, any>;
}

/** @group Shared data */
export interface PaymentAmount {
    /**
     * The payment amount in minor units for the specified `currency`.
     */
    value: number;
    /**
     * The 3-letter ISO 4217 currency code.
     */
    currency: string;
    /**
     * Influences how the currency is displayed on the pay button.
     *
     * This maps to `Intl.NumberFormat`'s `currencyDisplay` option (for example, `"symbol"`, `"code"`, `"name"`, `"narrowSymbol"`).
     *
     * @default 'symbol'
     * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#currencydisplay
     */
    currencyDisplay?: string;
}

/** @group Shared data */
export type AddressField = (typeof ADDRESS_SCHEMA)[number];

/** @group Shared data */
export type AddressData = {
    [key in AddressField]?: string;
};

/** @group Shared data */
export interface PersonalDetailsSchema {
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    shopperEmail?: string;
    telephoneNumber?: string;
}

/** @group Shared data */
export interface Order {
    /**
     * The encrypted order data.
     */
    orderData: string;

    /**
     * The pspReference that belongs to the order.
     */
    pspReference: string;

    /**
     * The remaining amount to complete the order.
     */
    remainingAmount?: PaymentAmount;
}

/** @group Shared data */
export interface OrderUpdatedData {
    order: Order;
    /**
     * The latest session data. Only present in the Sessions flow.
     */
    sessionData?: string;
}

/** @group Shared data */
export interface OrderStatus {
    expiresAt: string;
    paymentMethods: {
        amount?: PaymentAmount;
        lastFour?: string;
        type: string;
        name?: string;
        label?: string;
    }[];
    pspReference: string;
    reference: string;
    remainingAmount: PaymentAmount;
}

/**
 * {@link https://docs.adyen.com/api-explorer/#/PaymentSetupAndVerificationService/v52/post/payments__reqParam_browserInfo API Explorer /payments browserInfo}
 * @group Shared data
 */
export interface BrowserInfo {
    acceptHeader: string;
    colorDepth: number;
    language: string;
    javaEnabled: boolean;
    screenHeight: number;
    screenWidth: number;
    userAgent: string;
    timeZoneOffset: number;
}

/**
 * Visibility options for a fieldset
 * @group Shared data
 */
export type FieldsetVisibility = 'editable' | 'hidden' | 'readOnly';

/** @group Shared data */
export interface PaymentMethodData {
    paymentMethod: {
        [key: string]: any;
        checkoutAttemptId?: string;
    };
    browserInfo?: BrowserInfo;
}

/**
 * Represents the payment data that will be submitted to the /payments endpoint
 * @group Shared data
 */
export interface PaymentData extends PaymentMethodData {
    riskData?: {
        clientData: string;
    };
    order?: {
        orderData: string;
        pspReference: string;
    };
    clientStateDataIndicator?: boolean;
    sessionData?: string;
    storePaymentMethod?: boolean;
    billingAddress?: AddressData;
    deliveryAddress?: AddressData;
    socialSecurityNumber?: string;
    installments?: { value: number };
    shopperEmail?: string;
    shopperName?: { firstName: string; lastName: string };
    telephoneNumber?: string;
    dateOfBirth?: string;
    bankAccount?: BankDetailsSchema;
    beneficiaryId?: string;
}

/** @group Shared data */
export type ResultCode =
    | 'AuthenticationFinished'
    | 'AuthenticationNotRequired'
    | 'Authorised'
    | 'Cancelled'
    | 'ChallengeShopper'
    | 'Error'
    | 'IdentifyShopper'
    | 'PartiallyAuthorised'
    | 'Pending'
    | 'PresentToShopper'
    | 'Received'
    | 'RedirectShopper'
    | 'Refused';

/** @group Shared data */
export type SessionsResponse = {
    sessionData: string;
    sessionResult: string;
    resultCode: ResultCode;
    askDonation?: boolean;
};

/** @group Shared data */
export interface PaymentMethodsRequestData {
    order?: Order;
    locale?: string;
    countryCode?: string;
}

/** @group Shared data */
export interface CheckoutAdvancedFlowResponse {
    resultCode: ResultCode;
    action?: PaymentAction;
    order?: Order;
    donationToken?: string;
    error?: {
        googlePayError?: google.payments.api.PaymentDataError | string;
        applePayError?: ApplePayJS.ApplePayError[] | ApplePayJS.ApplePayError;
    };
}

/** @group Shared data */
export interface PaymentResponseData {
    resultCode: ResultCode;
    type?: string;
    action?: PaymentAction;
    sessionData?: string;
    sessionResult?: string;
    order?: Order;
    donationToken?: string;
    askDonation?: boolean;
}

/** @group Shared data */
export type RawPaymentResponse = PaymentResponseData &
    CheckoutAdvancedFlowResponse & {
        [key: string]: any;
    };

/** @group Shared data */
export type RawPaymentStatusResponse = Pick<RawPaymentResponse, 'resultCode' | 'type'> & {
    payload?: string | null;
};

/**
 * onActionHandled is called for all actions:
 *  - qrcode
 *  - await
 *  - threeds2
 *  - redirect
 *  - sdk
 *  - voucher
 *  - bankTransfer
 * @group Shared data
 */
export type ActionDescriptionType =
    | 'qr-code-loaded'
    | 'polling-started'
    | '3DS2 fingerprint iframe loaded'
    | '3DS2 challenge iframe loaded'
    | 'performing-redirect'
    | 'voucher-presented'
    | 'sdk-loaded';

/** @group Shared data */
export interface ActionHandledReturnObject {
    componentType: string;
    actionDescription: ActionDescriptionType;
    originalAction?: PaymentAction;
}

/** @group Shared data */
export type ComponentFocusObject = {
    fieldType: string;
    event: Event | CardFocusData;
};

/** @group Shared data */
export type DecodeObject = {
    success: boolean;
    error?: string;
    data?: string;
};

/** @group Shared data */
export type PaymentMethodBrand = {
    icon: string;
    name: string;
};
