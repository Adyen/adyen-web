import { SUPPORTED_LOCALES_EU, SUPPORTED_LOCALES_US } from './config';
import { ComponentMethodsRef, UIElementProps } from '../internal/UIElement/types';
import { BrowserInfo, CheckoutAdvancedFlowResponse, PaymentAmount } from '../../types/global-types';
import { AmazonPayElement } from './AmazonPay';
import { h, RefObject } from 'preact';
import { PayButtonProps } from '../internal/PayButton/PayButton';
import { AdyenCheckoutError, SubmitData, UIElement } from '../../types';

type ButtonColor = 'Gold' | 'LightGray' | 'DarkGray';
type Placement = 'Home' | 'Product' | 'Cart' | 'Checkout' | 'Other';
type ProductType = 'PayOnly' | 'PayAndShip';
type ChargePermissionType = 'OneTime' | 'Recurring';
type FrequencyUnit = 'Year' | 'Month' | 'Week' | 'Day' | 'Variable';
/** @group Payment methods @category AmazonPay */
export type Currency = 'EUR' | 'GBP' | 'USD';
/** @group Payment methods @category AmazonPay */
export type Region = 'EU' | 'UK' | 'US';
/** @group Payment methods @category AmazonPay */
export type SupportedLocale = (typeof SUPPORTED_LOCALES_EU)[number] | (typeof SUPPORTED_LOCALES_US)[number];

interface AmazonPayButtonInstance {
    onClick(handler: () => void): void;
}

/** @group Payment methods @category AmazonPay */
export interface AmazonWindowObject {
    Pay: {
        renderButton(selector: string, settings: AmazonPayButtonSettings): AmazonPayButtonInstance;
        initCheckout(options: AmazonPayButtonSettings & { createCheckoutSessionConfig: CheckoutSessionConfig }): void;
        signout(): void;
        bindChangeAction(selector: string, options: ChangeActionOptions): void;
    };
}

/** @group Payment methods @category AmazonPay */
export interface RecurringMetadata {
    frequency: {
        unit: string;
        value: FrequencyUnit;
    };
    amount: {
        amount: string;
        currencyCode: Currency;
    };
}

/** @group Payment methods @category AmazonPay */
export interface AmazonPayBackendConfiguration {
    merchantId?: string;
    publicKeyId?: string;
    region?: Region;
    storeId?: string;
}

/** @group Payment methods @category AmazonPay */
export interface AmazonPayConfiguration extends UIElementProps {
    addressDetails?: AddressDetails;
    amazonPayToken?: string;
    amazonCheckoutSessionId?: string;
    amount?: PaymentAmount;
    buttonColor?: ButtonColor;
    cancelUrl?: string;
    chargePermissionType?: ChargePermissionType;
    checkoutMode?: string;
    clientKey?: string;
    configuration?: AmazonPayBackendConfiguration;
    currency?: Currency;
    deliverySpecifications?: DeliverySpecifications;
    design?: string;
    environment?: string;
    loadingContext?: string;
    locale?: string;
    merchantMetadata?: MerchantMetadata;
    onSubmit?(
        state: SubmitData,
        element: AmazonPayElement,
        actions: {
            resolve: (response: CheckoutAdvancedFlowResponse) => void;
            reject: () => void;
        }
    ): void;
    payButton?: (props: PayButtonProps) => h.JSX.Element;
    placement?: Placement;
    productType?: ProductType;
    recurringMetadata?: RecurringMetadata;
    returnUrl?: string;
    showChangePaymentDetailsButton?: boolean;
    showOrderButton?: boolean;
    showSignOutButton?: boolean;
    signature?: string;
    onClick?: (resolve: (value?: unknown) => void, reject: () => void) => Promise<void>;
    onError?: (error: AdyenCheckoutError, component: UIElement) => void;
    onSignOut?: (resolve: (value?: unknown) => void, reject: () => void) => Promise<void>;

    /**
     * Used for analytics
     */
    expressPage?: 'cart' | 'minicart' | 'pdp' | 'checkout';

    /**
     * Used for analytics
     * @defaultValue false
     */
    isExpress?: boolean;
}

/** @group Payment methods @category AmazonPay */
export type AmazonPayComponentRef = ComponentMethodsRef & { getSubmitFunction?: () => (() => void) | null };

/** @group Payment methods @category AmazonPay */
export interface AmazonPayComponentProps extends AmazonPayConfiguration {
    showSignOutButton?: boolean;
    amazonCheckoutSessionId?: string;
    showOrderButton?: boolean;
    showChangePaymentDetailsButton?: boolean;
    setComponentRef: (ref: AmazonPayComponentRef) => void;
}

/** @group Payment methods @category AmazonPay */
export interface AmazonPayButtonProps {
    amazonRef: AmazonWindowObject;
    buttonColor?: ButtonColor;
    cancelUrl?: string;
    chargePermissionType?: ChargePermissionType;
    clientKey?: string;
    configuration?: AmazonPayBackendConfiguration;
    currency?: Currency;
    deliverySpecifications?: DeliverySpecifications;
    design?: string;
    environment?: string;
    locale?: string;
    onClick?: (resolve: (value?: unknown) => void, reject: () => void) => Promise<void>;
    onError?: (error: AdyenCheckoutError, component: UIElement) => void;
    placement?: Placement;
    productType?: ProductType;
    recurringMetadata?: RecurringMetadata;
    ref: RefObject<{ initCheckout(): void }>;
    returnUrl?: string;
    showPayButton?: boolean;
}

/** @group Payment methods @category AmazonPay */
export interface SignOutButtonProps {
    amazonRef: AmazonWindowObject;
    onSignOut?: (resolve: (value?: unknown) => void, reject: () => void) => Promise<void>;
}

/** @group Payment methods @category AmazonPay */
export interface ChangePaymentDetailsButtonProps {
    amazonCheckoutSessionId: string;
    amazonRef: AmazonWindowObject;
}

/** @group Payment methods @category AmazonPay */
export interface ChangeActionOptions {
    amazonCheckoutSessionId: string;
    changeAction: 'changeAddress' | 'changePayment';
}

/** @group Payment methods @category AmazonPay */
export interface OrderButtonProps {
    amazonCheckoutSessionId: string;
    clientKey?: string;
    chargePermissionType?: ChargePermissionType;
    onError?: (error: AdyenCheckoutError, component: UIElement) => void;
    recurringMetadata?: RecurringMetadata;
    ref: RefObject<{ createOrder(): void }>;
    region?: Region;
    returnUrl?: string;
    publicKeyId?: string;
}

/** @group Payment methods @category AmazonPay */
export interface AmazonPayElementData {
    paymentMethod: {
        type: string;
        checkoutSessionId?: string;
    };
    browserInfo: BrowserInfo | undefined;
}

/** @group Payment methods @category AmazonPay */
export interface AmazonPayButtonSettings {
    buttonColor?: ButtonColor;
    design?: string | null;
    /**
     * Amazon Pay merchant account identifier
     */
    merchantId?: string;

    /**
     * Sets button to Sandbox environment
     */
    sandbox: boolean;

    /**
     * Product type selected for checkout
     */
    productType?: ProductType;

    /**
     * Placement of the Amazon Pay button on your website
     */
    placement?: Placement;

    /**
     * Language used to render the button and text on Amazon Pay hosted pages. Please note that supported language(s) is dependent on the region that your Amazon Pay account was registered for
     */
    checkoutLanguage: SupportedLocale;

    /**
     * Ledger currency provided during registration for the given merchant identifier
     */
    ledgerCurrency: Currency;
}

interface MerchantMetadata {
    customInformation?: string;
    merchantReferenceId?: string;
    merchantStoreName?: string;
    noteToBuyer?: string;
}

interface AddressDetails {
    name?: string;
    addressLine1?: string;
    addressLine2?: string;
    addressLine3?: string;
    city?: string;
    districtOrCounty?: string;
    stateOrRegion?: string;
    postalCode?: string;
    countryCode?: string;
    phoneNumber?: string;
}

/** @group Payment methods @category AmazonPay */
export interface ChargeAmount {
    amount: string;
    currencyCode: Currency;
}

/** @group Payment methods @category AmazonPay */
export type LedgerCurrencies = {
    [key in Region]: Currency;
};

/** @group Payment methods @category AmazonPay */
export interface PayloadJSON {
    addressDetails?: AddressDetails;
    chargePermissionType?: ChargePermissionType;
    deliverySpecifications?: DeliverySpecifications;
    merchantMetadata?: MerchantMetadata;
    paymentDetails?: {
        chargeAmount: ChargeAmount;
        paymentIntent: 'Confirm';
        presentmentCurrency: Currency;
        totalOrderAmount: ChargeAmount;
    };
    recurringMetadata?: RecurringMetadata;
    storeId: string;
    webCheckoutDetails: {
        checkoutCancelUrl?: string;
        checkoutMode?: 'ProcessOrder';
        checkoutResultReturnUrl?: string;
        checkoutReviewReturnUrl?: string;
    };
}

/** @group Payment methods @category AmazonPay */
export interface CheckoutDetailsRequest {
    checkoutSessionId: string;
    getDeliveryAddress?: boolean;
    getDeclineFlowUrl?: boolean;
    publicKeyId: string;
    region?: Region;
}

/** @group Payment methods @category AmazonPay */
export interface UpdateAmazonCheckoutSessionRequest {
    amount?: PaymentAmount;
    chargePermissionType?: ChargePermissionType;
    checkoutCancelUrl?: string;
    checkoutResultReturnUrl?: string;
    checkoutSessionId: string;
    publicKeyId?: string;
    recurringMetadata?: RecurringMetadata;
    region?: Region;
}

/** @group Payment methods @category AmazonPay */
export interface CheckoutSessionConfig {
    payloadJSON: string;
    signature: string | null;
    publicKeyId?: string;
}

/** @group Payment methods @category AmazonPay */
export interface DeliverySpecifications {
    specialRestrictions?: string[];
    addressRestrictions?: AddressRestrictions;
}

interface AddressRestrictions {
    type?: 'Allowed' | 'NotAllowed';
    restrictions?: Restrictions;
}

interface Restrictions {
    [key: string]: {
        zipCodes?: string[];
        statesOrRegions?: string[];
    };
}
