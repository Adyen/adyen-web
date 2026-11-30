import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category Dotpay */
class DotpayElement extends IssuerListContainer {
    public static readonly type = TxVariants.dotpay;
}

export default DotpayElement;
