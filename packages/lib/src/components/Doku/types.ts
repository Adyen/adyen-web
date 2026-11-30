import { ActionHandledReturnObject, PaymentAmount } from '../../types/global-types';

/** @group Payment methods @category Doku */
export interface DokuVoucherResultProps {
    reference?: string;
    totalAmount?: PaymentAmount;
    expiresAt?: string;
    paymentMethodType?: string;
    maskedTelephoneNumber?: string;
    instructionsUrl?: string;
    shopperName?: string;
    merchantName?: string;
    onActionHandled?: (rtnObj: ActionHandledReturnObject) => void;
}
