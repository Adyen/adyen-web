import { httpPost } from '../http';
import Session from '../../CheckoutSession';
import { API_VERSION } from './constants';
import { CheckoutSessionEmiPlansResponse } from '../../CheckoutSession/types';

function fetchEmiPlans(session: Session, timeout?: number): Promise<CheckoutSessionEmiPlansResponse> {
    const path = `${API_VERSION}/sessions/${session.id}/emi/plans?clientKey=${session.clientKey}`;
    const data = {
        ...(session.data && { sessionData: session.data })
    };

    return httpPost({ loadingContext: session.loadingContext, path, timeout, errorLevel: 'fatal' }, data);
}

export default fetchEmiPlans;
