import type { InstallmentOptions } from '../../components/Card/components/CardInput/components/Installments/Installments';
import type { BrowserInfo, Order, PaymentAction, PaymentAmount, PaymentMethodsResponse, ResultCode } from '../../types/global-types';
import type { DonationCampaign } from '../../components/Donation/types';
import type { DonationType } from '../../components/Donation/components/types';
import type { EmiIssuerInstallment, EmiPlansResponse, EmiValidatePaymentMethod, EmiValidateResponse } from '../../components/EMI/types';

export type CheckoutSession = {
    id: string;
    sessionData: string;
    shopperLocale?: string;
    shopperEmail?: string;
    telephoneNumber?: string;
};

export type SessionConfiguration = {
    installmentOptions?: InstallmentOptions;
    enableStoreDetails?: boolean;
};

export type CheckoutSessionSetupResponse = {
    id: string;
    sessionData: string;
    countryCode?: string;
    amount: Omit<PaymentAmount, 'currencyDisplay'>;
    expiresAt: string;
    paymentMethods: PaymentMethodsResponse;
    returnUrl: string;
    configuration: SessionConfiguration;
    /**
     * 'shopperLocale' set during session creation.
     * @defaultValue en-US
     */
    shopperLocale: string;
};

export type CheckoutSessionPaymentResponse = {
    sessionData: string;
    sessionResult: string;
    status?: string;
    resultCode: ResultCode;
    action?: PaymentAction;
};

export type CheckoutSessionDetailsResponse = {
    sessionData: string;
    sessionResult: string;
    resultCode: ResultCode;
    status?: string;
    action?: PaymentAction;
};

export type CheckoutSessionBalanceResponse = {
    sessionData: string;
    balance?: PaymentAmount;
    transactionLimit?: PaymentAmount;
};

export type CheckoutSessionOrdersResponse = {
    sessionData: string;
    orderData: string;
    pspReference: string;
};

export type CheckoutSessionDonationCampaignsResponse = {
    sessionData: string;
    donationCampaigns: DonationCampaign[];
};

export type CheckoutSessionEmiPlansResponse = EmiPlansResponse & {
    emiToken: string;
    sessionData?: string;
};

export type CheckoutSessionEmiValidateRequestData = {
    paymentMethod: EmiValidatePaymentMethod;
    issuerInstallment: EmiIssuerInstallment;
};

export type CheckoutSessionEmiValidateResponse = EmiValidateResponse & {
    sessionData?: string;
};

export type CheckoutSessionDonationsResponse = {
    resultCode: ResultCode;
    sessionData: string;
};

export type CheckoutSessionCancelDonationResponse = {
    sessionData: string;
};

export type CheckoutSessionDonationsRequestData = {
    donationCampaignId: string;
    donationType: DonationType;
    amount: PaymentAmount;
};

export type SetupSessionOptions = {
    browserInfo?: BrowserInfo;
    order?: Order;
};
