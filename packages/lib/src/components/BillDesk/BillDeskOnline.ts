import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category BillDesk */
class BillDeskOnlineElement extends IssuerListContainer {
    public static readonly type = TxVariants.billdesk_online;

    formatProps(props) {
        return {
            ...super.formatProps(props),
            showImage: false
        };
    }
}

export default BillDeskOnlineElement;
