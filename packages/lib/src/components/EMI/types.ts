import type { UIElementProps } from '../internal/UIElement/types';
import type CardElement from '../Card';
import type { CardConfiguration, CardElementData } from '../Card/types';
import { TxVariants } from '../tx-variants';

export enum EMISupportedPaymentMethod {
    CARD = TxVariants.card
}

/**
 * Payment elements EMI can delegate to. Each one must expose a public 'formatData()'
 */
export interface EMISupportedPaymentMethodElements {
    [EMISupportedPaymentMethod.CARD]: CardElement;
}

export type EMISupportedPaymentMethodElement = EMISupportedPaymentMethodElements[EMISupportedPaymentMethod];

export type EMIPaymentData = CardElementData;

export interface SupportedPaymentMethod {
    type: string;
    name?: string;
    brands?: string[];
}

type EMICardOverrides = 'showPayButton' | '_disableClickToPay' | 'disclaimerMessage' | 'onEnterKeyPressed' | 'onChange';

export interface EMIConfiguration extends UIElementProps {
    supportedPaymentMethods?: SupportedPaymentMethod[];
    supportedPaymentMethodsConfiguration?: {
        card?: Partial<Omit<CardConfiguration, EMICardOverrides>>;
    };
}
