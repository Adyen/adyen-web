import IssuerListContainer from '../helpers/IssuerListContainer';

/** @group Payment methods @category OnlineBankingFI */
class OnlineBankingFI extends IssuerListContainer {
    public static readonly type = 'ebanking_FI';
}

export default OnlineBankingFI;
