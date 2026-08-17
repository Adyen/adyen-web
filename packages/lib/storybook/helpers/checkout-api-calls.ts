import paymentMethodsConfig from '../config/paymentMethodsConfig';
import paymentsConfig from '../config/paymentsConfig';
import { httpPost } from '../utils/http-post';
import type {
    AdditionalDetailsData,
    Order,
    OrderStatus,
    PaymentAction,
    PaymentAmount,
    PaymentMethodsResponse,
    RawPaymentResponse,
    ResultCode
} from '../../src/types';
import type { CheckoutSessionSetupResponse } from '../../src/core/CheckoutSession/types';
import type { EmiPlansResponse } from '../../src/components/EMI/types';
import type { DonationAmount, DonationComponentProps } from '../../src/components/Donation/components/types';
import type { ShopperDetails } from '../types';

type DonationCampaign = Omit<DonationComponentProps, 'onDonate' | 'onCancel'> & { id: string };

interface DonationResponse {
    donationCampaigns: Array<DonationCampaign>;
}

type DonationRequest = {
    donationCampaignId: string;
    amount: DonationAmount;
    reference: string;
    paymentMethod: { type: 'scheme' | 'sepadirectdebit' };
    donationToken: string;
    donationOriginalPspReference: string;
    donationAccount?: string;
    returnUrl?: string;
    merchantAccount: string;
};

type PatchSessionRequest = {
    sessionData: string;
    amount: { value: number; currency: string };
    payable: boolean;
};

export const getPaymentMethods = async (configuration?: any): Promise<PaymentMethodsResponse> =>
    await httpPost('paymentMethods', { ...paymentMethodsConfig, ...configuration });

/**
 * EMI installment plans. Merchant-authenticated on the Checkout API, so the merchant backend makes the
 * call and hands the response to the component — the SDK never fetches it.
 */
export const getEmiPlans = async (amount: PaymentAmount): Promise<EmiPlansResponse> => await httpPost('paymentMethods/emi/plans', { amount });

export const makePayment = async (stateData: any, paymentData: any, shopperDetails?: ShopperDetails): Promise<RawPaymentResponse> => {
    const paymentRequest = { ...paymentsConfig, ...stateData, ...paymentData, ...shopperDetails };
    if (paymentRequest.order) delete paymentRequest.amount; // why?

    // UPI Autopay (and other mandate-bearing) requests require recurring context at the `/payments` level.
    // Merchants must inject these fields in their own backend; we do it here so storybook flows succeed end-to-end.
    if (paymentRequest.mandate) {
        paymentRequest.storePaymentMethod = paymentRequest.storePaymentMethod ?? true;
        paymentRequest.shopperInteraction = paymentRequest.shopperInteraction ?? 'Ecommerce';
        paymentRequest.recurringProcessingModel = paymentRequest.recurringProcessingModel ?? 'Subscription';
    }

    // Checkout API v70+ requires `recurringProcessingModel` when paying with a stored payment method.
    if (paymentRequest.paymentMethod?.storedPaymentMethodId || paymentRequest.storePaymentMethod) {
        paymentRequest.recurringProcessingModel = paymentRequest.recurringProcessingModel ?? 'CardOnFile';
    }

    return await httpPost('payments', paymentRequest);
};

export const makeDetailsCall = async (
    detailsData: AdditionalDetailsData['data']
): Promise<{
    resultCode: ResultCode;
    action?: PaymentAction;
    order?: Order;
    donationToken?: string;
    pspReference?: string;
    merchantReference?: string;
    paymentMethod?: any;
}> => await httpPost('payments/details', detailsData);

export const createSession = async (data: any): Promise<CheckoutSessionSetupResponse> => {
    const payload = { ...data, lineItems: paymentsConfig.lineItems };
    return await httpPost('sessions', payload);
};

export const patchPaypalOrder = async ({
    sessionId,
    pspReference,
    paymentData,
    amount,
    deliveryMethods
}: {
    sessionId?: string;
    pspReference?: string;
    paymentData: string;
    amount: { value: number; currency: string };
    deliveryMethods?: any;
}): Promise<{ paymentData: string }> => {
    if (!(pspReference || sessionId) || !paymentData || !amount.value || !amount.currency) {
        throw Error('PayPal patching order - Field is missing');
    }

    const response = await httpPost('paypal/updateOrder', {
        ...(sessionId && { sessionId }),
        ...(pspReference && { pspReference }),
        ...(deliveryMethods && { deliveryMethods }),
        paymentData,
        amount
    });

    // @ts-ignore Error from API
    if (response.errorCode) {
        throw Error('Patch failed');
    }

    return response as { paymentData: string };
};

export const checkBalance = async (
    giftcardStateData: any
): Promise<{
    pspReference: string;
    resultCode: string;
    balance: {
        currency: string;
        value: number;
    };
}> => await httpPost('paymentMethods/balance', giftcardStateData);

export const createOrder = async (amount: PaymentAmount): Promise<Order & OrderStatus> =>
    await httpPost('orders', { reference: `order-reference-${Date.now()}`, amount });

export const cancelOrder = async (order: Order): Promise<{ resultCode: string; pspReference: string }> => await httpPost('orders/cancel', order);

export const getDonationCampaigns = async (request: { currency: string }): Promise<DonationResponse> => await httpPost('donationCampaigns', request);

export const createDonation = async (request: DonationRequest): Promise<any> => await httpPost('donations', request);

export const patchCheckoutSession = async (sessionId: string, payload: PatchSessionRequest): Promise<any> => {
    const { host, protocol } = window.location;

    const response = await fetch(`${protocol}//${host}/api/sessions/${sessionId}`, {
        method: 'POST',
        headers: {
            Accept: 'application/json, text/plain, */*',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw Error('Patch failed');
    }

    return response.json();
};
