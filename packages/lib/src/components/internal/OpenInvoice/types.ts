import { AddressData, FieldsetVisibility, PersonalDetailsSchema } from '../../../types/global-types';
import { CompanyDetailsSchema } from '../CompanyDetails/types';
import { AddressSpecifications } from '../Address/types';
import UIElement from '../UIElement/UIElement';
import { GenericError, ValidationRuleErrorObj } from '../../../core/Errors/types';
import { UIElementProps } from '../UIElement/types';
import { h, ComponentChild } from 'preact';
import { PayButtonProps } from '../PayButton/PayButton';

type OpenInvoiceAddressSpecification = AddressSpecifications & { allowedCountries?: string[] };

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceVisibility {
    companyDetails?: FieldsetVisibility;
    personalDetails?: FieldsetVisibility;
    billingAddress?: FieldsetVisibility;
    deliveryAddress?: FieldsetVisibility;
    bankAccount?: FieldsetVisibility;
}

/** @group Payment methods @category Open invoice */
export interface BankDetailsSchema {
    countryCode?: string;
    ibanNumber?: string;
    ownerName?: string;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceProps extends UIElementProps {
    allowedCountries?: string[];
    consentCheckboxLabel?: ComponentChild;
    countryCode?: string;
    data?: {
        companyDetails?: CompanyDetailsSchema;
        personalDetails?: PersonalDetailsSchema | null;
        billingAddress?: AddressData;
        deliveryAddress?: AddressData;
        bankAccount?: BankDetailsSchema;
    };
    onChange: (state: OpenInvoiceState, element?: UIElement) => void;
    payButton: (props: PayButtonProps) => h.JSX.Element;
    visibility?: OpenInvoiceVisibility;
    personalDetailsRequiredFields?: string[];
    billingAddressRequiredFields?: string[];
    billingAddressSpecification?: OpenInvoiceAddressSpecification;
    deliveryAddressRequiredFields?: string[];
    deliveryAddressSpecification?: OpenInvoiceAddressSpecification;
    setComponentRef?: (ref) => void;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceStateData {
    companyDetails?: CompanyDetailsSchema;
    personalDetails?: PersonalDetailsSchema;
    billingAddress?: AddressData;
    deliveryAddress?: AddressData;
    bankAccount?: BankDetailsSchema;
    consentCheckbox?: boolean;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceStateError {
    consentCheckbox?: boolean | GenericError;
    companyDetails?: boolean | ValidationRuleErrorObj;
    billingAddress?: boolean | ValidationRuleErrorObj;
    deliveryAddress?: boolean | ValidationRuleErrorObj;
    personalDetails?: boolean | ValidationRuleErrorObj;
    bankAccount?: boolean | object;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceStateValid {
    consentCheckbox?: boolean;
    companyDetails?: boolean;
    billingAddress?: boolean;
    deliveryAddress?: boolean;
    personalDetails?: boolean;
    bankAccount?: boolean;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceState {
    data: OpenInvoiceStateData;
    errors?: OpenInvoiceStateError;
    valid?: OpenInvoiceStateValid;
    isValid: boolean;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceActiveFieldsets {
    companyDetails: boolean;
    personalDetails: boolean;
    billingAddress: boolean;
    deliveryAddress: boolean;
    bankAccount: boolean;
}

/** @group Payment methods @category Open invoice */
export interface OpenInvoiceFieldsetsRefs {
    companyDetails?;
    personalDetails?;
    billingAddress?;
    deliveryAddress?;
    bankAccount?;
}
