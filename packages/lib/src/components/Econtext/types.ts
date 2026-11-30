import { ActionHandledReturnObject, PaymentAmount, PersonalDetailsSchema } from '../../types/global-types';
import { UIElementProps } from '../internal/UIElement/types';

/** @group Payment methods @category Econtext */
export interface EcontextVoucherResultProps {
    reference?: string;
    totalAmount?: PaymentAmount;
    expiresAt?: string;
    paymentMethodType?: string;
    maskedTelephoneNumber?: string;
    instructionsUrl?: string;
    alternativeReference?: string;
    collectionInstitutionNumber?: string;
    onActionHandled?: (rtnObj: ActionHandledReturnObject) => void;
}

/** @group Payment methods @category Econtext */
export interface EcontextInputSchema {
    firstName?: string;
    lastName?: string;
    telephoneNumber?: string;
    shopperEmail?: string;
}

/** @group Payment methods @category Econtext */
export interface EcontextConfiguration extends UIElementProps {
    personalDetailsRequired?: boolean;
    data?: PersonalDetailsSchema;
    /**
     * @internal
     */
    instructionsUrl?: string;
    /**
     * @internal
     */
    reference?: string;
    /**
     * @internal
     */
    totalAmount?: PaymentAmount;
    /**
     * @internal
     */
    expiresAt?: string;
    /**
     * @internal
     */
    paymentMethodType?: string;
    /**
     * @internal
     */
    maskedTelephoneNumber?: string;
    /**
     * @internal
     */
    alternativeReference?: string;
    /**
     * @internal
     */
    collectionInstitutionNumber?: string;
}
