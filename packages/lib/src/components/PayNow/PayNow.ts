import QRLoaderContainer from '../helpers/QRLoaderContainer/QRLoaderContainer';
import { delay, countdownTime } from './config';
import { TxVariants } from '../tx-variants';
import { PayNowIntroduction } from './components/PayNowIntroduction';
import { PayNowInstructions } from './components/PayNowInstructions';

/** @group Payment methods @category PayNow */
class PayNowElement extends QRLoaderContainer {
    public static readonly type = TxVariants.paynow;

    formatProps(props) {
        return {
            introduction: PayNowIntroduction,
            instructions: PayNowInstructions,
            timeToPay: 'payme.timeToPay',
            delay,
            countdownTime,
            ...super.formatProps(props)
        };
    }
}

export default PayNowElement;
