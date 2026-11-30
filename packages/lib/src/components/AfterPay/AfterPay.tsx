import { h } from 'preact';
import OpenInvoiceContainer from '../helpers/OpenInvoiceContainer';
import ConsentCheckboxLabel from '../internal/ConsentCheckboxLabel';
import { ALLOWED_COUNTRIES, rivertyConsentUrlMap } from './config';
import { getConsentUrl } from '../../utils/getConsentUrl';
import { TxVariants } from '../tx-variants';
import type { OpenInvoiceConfiguration } from '../types';

/** @group Payment methods @category AfterPay */
export default class AfterPay extends OpenInvoiceContainer {
    public static readonly type = TxVariants.afterpay_default;
    public static readonly txVariants = [TxVariants.afterpay_default, TxVariants.afterpay];

    formatProps(props: OpenInvoiceConfiguration) {
        return {
            ...super.formatProps(props),
            allowedCountries: props.countryCode ? [props.countryCode] : ALLOWED_COUNTRIES,
            consentCheckboxLabel: <ConsentCheckboxLabel url={getConsentUrl(props.countryCode, props.i18n?.locale, rivertyConsentUrlMap)} />
        };
    }
}
