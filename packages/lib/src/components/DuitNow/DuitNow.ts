import QRLoaderContainer from '../helpers/QRLoaderContainer/QRLoaderContainer';
import { delay, countdownTime } from './config';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category DuitNow */
class DuitNowElement extends QRLoaderContainer {
    public static readonly type = TxVariants.duitnow;

    formatProps(props) {
        return {
            delay,
            countdownTime,
            ...super.formatProps(props)
        };
    }
}

export default DuitNowElement;
