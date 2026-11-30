import { TxVariants } from '../tx-variants';
import RedirectElement from '../Redirect';

/** @group Payment methods @category Riverty */
class Riverty extends RedirectElement {
    public static override readonly type = TxVariants.riverty;

    public static override readonly defaultProps = {
        type: TxVariants.riverty
    };

    public override formatData() {
        return {
            paymentMethod: {
                type: this.type,
                subtype: 'redirect'
            },
            browserInfo: this.browserInfo
        };
    }
}

export default Riverty;
