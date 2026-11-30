import { UIElementProps } from '../internal/UIElement/types';
import { BankTransferResultProps } from './components/BankTransferResult/BankTransferResult';

/** @group Payment methods @category BankTransfer */
export type BankTransferConfiguration = UIElementProps &
    BankTransferResultProps & {
        /**
         * Show/hide email address field
         * @default true
         */
        showEmailAddress?: boolean;
    };

/** @group Payment methods @category BankTransfer */
export interface BankTransferState extends UIElementProps {
    data: {
        shopperEmail?: string;
    };
    isValid: boolean;
}

/** @group Payment methods @category BankTransfer */
export interface BankTransferSchema {
    shopperEmail?: string;
}
