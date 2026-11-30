import OpenInvoiceContainer from '../helpers/OpenInvoiceContainer';
import { ALLOWED_COUNTRIES } from './config';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category RatePay */
export default class RatePayDirectDebit extends OpenInvoiceContainer {
    public static readonly type = TxVariants.ratepay_directdebit;

    formatProps(props) {
        return {
            ...super.formatProps({ ...props, ...{ visibility: { bankAccount: 'editable' } } }),
            allowedCountries: props.countryCode ? [props.countryCode] : ALLOWED_COUNTRIES
        };
    }
}
