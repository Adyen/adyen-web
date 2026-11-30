import { UIElementProps } from '../internal/UIElement/types';
import { onOrderRequestCallbackType, onOrderUpdatedCallbackType } from '../types';

/** @group Payment methods @category ANCV */
export interface ANCVConfiguration extends UIElementProps {
    paymentData?: string;
    data: ANCVDataState;
    onOrderRequest?: onOrderRequestCallbackType;
    onOrderUpdated?: onOrderUpdatedCallbackType;
}

/** @group Payment methods @category ANCV */
export interface ANCVDataState {
    beneficiaryId: string;
}
