import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category EPS */
class EPSElement extends IssuerListContainer {
    public static readonly type = TxVariants.eps;

    formatProps(props) {
        return {
            ...super.formatProps(props),
            showImage: false
        };
    }
}

export default EPSElement;
