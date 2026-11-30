import { type ComponentMethodsRef, UIElementProps } from '../internal/UIElement/types';
import { PaymentAction, ResultCode } from '../../types/global-types';
import { AdditionalDetailsData } from '../../core/types';
import type { h } from 'preact';
import type { PayButtonProps } from '../internal/PayButton/PayButton';

/**
 * sdkData present in Klarna `action`objects.
 * @group Payment methods
 * @category Klarna
 */
export type KlarnaSdkData = {
    /**
     * Klarna client_token
     * @see https://developers.klarna.com/documentation/klarna-payments/single-call-descriptions/create-session/
     * */
    client_token: string;

    /**
     * `payment_method_category` specifies which of Klarna’s customer offerings (e.g. Pay now, Pay later or Slice it)
     * that is being shown in the widget
     * @see https://developers.klarna.com/documentation/klarna-payments/single-call-descriptions/create-session/
     * */
    payment_method_category: string;
};

interface KlarnaPaymentsShared {
    sdkData?: KlarnaSdkData;
    paymentData?: string;
    paymentMethodType?: string;
}

/** @group Payment methods @category Klarna */
export interface KlarnaWidgetProps extends KlarnaPaymentsShared {
    /** @internal */
    payButton: (props: PayButtonProps) => h.JSX.Element;
    /** @internal */
    onLoaded: () => void;

    widgetInitializationTime: number;

    onComplete: (detailsData: KlarnaAdditionalDetailsData) => void;
    onError: (error) => void;
}

/** @group Payment methods @category Klarna */
export type KlarnaConfiguration = UIElementProps &
    KlarnaPaymentsShared & {
        useKlarnaWidget?: boolean;
    };

/** @group Payment methods @category Klarna */
export interface KlarnaWidgetAuthorizeResponse {
    approved: boolean;
    show_form: boolean;
    authorization_token: string;
    error?: unknown;
}

/** @group Payment methods @category Klarna */
export interface KlarnaComponentRef extends ComponentMethodsRef {
    setAction(action: KlarnaAction): void;
    reinitializeWidget(): void;
}

/** @group Payment methods @category Klarna */
export interface KlarnaAction extends PaymentAction {
    sdkData: {
        client_token: string;
        payment_method_category: string;
    };
}

/** @group Payment methods @category Klarna */
export interface KlarnaAdditionalDetailsData extends AdditionalDetailsData {
    data: {
        paymentData: string;
        details: {
            authorization_token?: string;
            resultCode?: ResultCode;
        };
    };
}
