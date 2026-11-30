import { IbanData } from '../internal/IbanInput/IbanInput';
import { UIElementProps } from '../internal/UIElement/types';

/** @group Payment methods @category SepaDirectDebit */
export interface SepaElementData {
    paymentMethod: {
        type: string;
        iban: string;
        ownerName: string;
    };
}

/** @group Payment methods @category SepaDirectDebit */
export interface SepaConfiguration extends UIElementProps {
    data?: IbanData;
}
