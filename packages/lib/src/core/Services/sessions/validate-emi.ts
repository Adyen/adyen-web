import { httpPost } from '../http';
import type Session from '../../CheckoutSession';
import { API_VERSION } from './constants';
import type { CheckoutSessionEmiValidateRequestData, CheckoutSessionEmiValidateResponse } from '../../CheckoutSession/types';

function validateEmi(data: CheckoutSessionEmiValidateRequestData, session: Session, timeout?: number): Promise<CheckoutSessionEmiValidateResponse> {
    const path = `${API_VERSION}/sessions/${session.id}/emi/validate?clientKey=${session.clientKey}`;
    const body = {
        ...(session.data && { sessionData: session.data }),
        paymentMethod: data.paymentMethod,
        issuerInstallment: data.issuerInstallment
    };

    return httpPost({ loadingContext: session.loadingContext, path, timeout, errorLevel: 'fatal' }, body);
}

export default validateEmi;
