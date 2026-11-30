import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category PayU */
class PayuNetBankingElement extends IssuerListContainer {
    public static readonly type = TxVariants.payu_IN_nb;

    formatProps(props) {
        return {
            ...super.formatProps(props),
            showImage: false
        };
    }
}

export default PayuNetBankingElement;
