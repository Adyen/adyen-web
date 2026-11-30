import { UIElementProps } from '../internal/UIElement/types';
import { PayIdFormData } from './components/PayIDInput';
import { BSBFormData } from './components/BSBInput';
import { PayToComponentData } from './components/PayToComponent';

/** @group Payment methods @category PayTo */
export type MandateFrequencyType = 'adhoc' | 'daily' | 'weekly' | 'biWeekly' | 'monthly' | 'quarterly' | 'halfYearly' | 'yearly';

/** @group Payment methods @category PayTo */
export interface MandateType {
    amount: string;
    amountRule: string;
    frequency: MandateFrequencyType;
    startsAt?: string;
    endsAt: string;
    remarks: string;
    count?: string;
}

/** @group Payment methods @category PayTo */
export type PayToPlaceholdersType = { [K in keyof PayToData]: string };

/** @group Payment methods @category PayTo */
export interface PayToConfiguration extends UIElementProps {
    /**
     * Data received from the server to handle the action
     * @internal
     */
    paymentData?: string;
    data?: PayToData;
    placeholders?: PayToPlaceholdersType;
    mandate?: MandateType;
    payee?: string;
}

/** @group Payment methods @category PayTo */
export interface PayToData extends PayIdFormData, BSBFormData, PayToComponentData {
    shopperAccountIdentifier: string;
}
