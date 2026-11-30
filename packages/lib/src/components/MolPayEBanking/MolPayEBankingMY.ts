import IssuerListContainer from '../helpers/IssuerListContainer/IssuerListContainer';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category MolPayEBanking */
class MolPayEBankingMYElement extends IssuerListContainer {
    public static readonly type = TxVariants.molpay_ebanking_fpx_MY;
}

export default MolPayEBankingMYElement;
