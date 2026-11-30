import { ActionHandledReturnObject, PaymentAmount } from '../../types/global-types';
import Language from '../../language/Language';
import { ComponentMethodsRef, UIElementProps } from '../internal/UIElement/types';
import { h } from 'preact';
import { PayButtonProps } from '../internal/PayButton/PayButton';

/** @group Payment methods @category Dragonpay */
export interface DragonpayInputIssuerItem {
    id: string;
    name: string;
    icon?: string;
}

/** @group Payment methods @category Dragonpay */
export interface DragonpayConfiguraton extends UIElementProps {
    type?: string;
    issuers?: DragonpayInputIssuerItem[];

    /** @deprecated use issuers */
    details?: { key: string; items: DragonpayInputIssuerItem[] }[];

    loadingContext?: string;
    reference?: string;
    i18n?: Language;
}

/** @group Payment methods @category Dragonpay */
export interface DragonpayInputData {
    issuer?: string;
    shopperEmail?: string;
}

/** @group Payment methods @category Dragonpay */
export interface DragonpayInputProps {
    data: DragonpayInputData;
    issuer?: string;
    items?: DragonpayInputIssuerItem[];
    type?: string;
    onChange: (state) => void;
    onSubmit?: (state, component) => void;
    payButton: (props: PayButtonProps) => h.JSX.Element;
    setComponentRef: (ref: ComponentMethodsRef) => void;
}

/** @group Payment methods @category Dragonpay */
export interface DragonpayVoucherResultProps {
    reference?: string;
    totalAmount?: PaymentAmount;
    expiresAt?: string;
    paymentMethodType?: string;
    instructionsUrl?: string;
    surcharge?: PaymentAmount;
    alternativeReference?: string;
    icon?: string;
    issuer?: string;
    onActionHandled?: (rtnObj: ActionHandledReturnObject) => void;
}
