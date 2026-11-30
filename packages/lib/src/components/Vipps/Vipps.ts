import RedirectElement from '../Redirect';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category Vipps */
class VippsElement extends RedirectElement {
    public static override readonly type: TxVariants = TxVariants.vipps;

    public static readonly defaultProps = {
        type: VippsElement.type,
        name: 'Vipps'
    };
}

export default VippsElement;
