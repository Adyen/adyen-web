import OpenInvoiceContainer from '../helpers/OpenInvoiceContainer';
import { ATOME_SUPPORTED_COUNTRIES, BILLING_ADDRESS_SPECIFICATION } from './config';
import { TxVariants } from '../tx-variants';
import type { OpenInvoiceConfiguration } from '../types';

/** @group Payment methods @category Atome */
export default class Atome extends OpenInvoiceContainer {
    public static readonly type = TxVariants.atome;

    formatProps(props: OpenInvoiceConfiguration) {
        return {
            ...super.formatProps({ ...props, ...{ visibility: { deliveryAddress: 'hidden', companyDetails: 'hidden' } } }),
            allowedCountries: ATOME_SUPPORTED_COUNTRIES,
            personalDetailsRequiredFields: ['firstName', 'lastName', 'telephoneNumber'],
            billingAddressRequiredFields: ['country', 'street', 'postalCode'],
            billingAddressSpecification: BILLING_ADDRESS_SPECIFICATION
        };
    }
}
