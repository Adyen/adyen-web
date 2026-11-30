import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category MolPayEBanking */
class MolPayEBankingTHElement extends IssuerListContainer {
    public static readonly type = TxVariants.molpay_ebanking_TH;
}

export default MolPayEBankingTHElement;
