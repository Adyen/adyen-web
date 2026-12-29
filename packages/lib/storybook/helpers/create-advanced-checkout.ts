/* eslint-disable @typescript-eslint/no-misused-promises */
import { AdyenCheckout } from '@adyen/adyen-web';
import { cancelOrder, checkBalance, createOrder, getPaymentMethods, makeDetailsCall, makePayment } from './checkout-api-calls';
import { handleError, handleFinalState } from './checkout-handlers';
import getCurrency from '../utils/get-currency';
import type Checkout from '../../src/core/core';
import { SHOPPER_REFERENCE, STORYBOOK_ENVIRONMENT_URLS } from '../config/commonConfig';

import type { PaymentMethodsResponse } from '../../src/types';
import type { AdyenCheckoutProps, ShopperDetails } from '../types';

async function createAdvancedFlowCheckout(
    checkoutProps: Omit<AdyenCheckoutProps, 'srConfig'> & {
        srConfig?: { showPanel: boolean; moveFocus: boolean };
        'srConfig.showPanel'?: boolean;
    },
    shopperDetails?: ShopperDetails
): Promise<Checkout> {
    const {
        showPayButton,
        countryCode,
        shopperLocale,
        amount,
        shopperReference: shopperReferenceOverride,
        allowedPaymentTypes = [],
        blockedPaymentMethods = [],
        allowedPaymentMethods = [],
        paymentMethodsOverride,
        paymentsOptions,
        srConfig = { showPanel: false, moveFocus: true },
        'srConfig.showPanel': showPanelOverride,
        ...restCheckoutProps
    } = checkoutProps;

    // Merge srConfig with the global control override
    const finalSrConfig = {
        ...srConfig,
        ...(showPanelOverride !== undefined && { showPanel: showPanelOverride })
    };

    const paymentAmount = {
        currency: getCurrency(countryCode),
        value: Number(amount)
    };

    const shopperReference = shopperReferenceOverride || SHOPPER_REFERENCE;
    const blockedTypes = typeof blockedPaymentMethods === 'string' ? [blockedPaymentMethods] : blockedPaymentMethods;
    const allowedTypes = typeof allowedPaymentMethods === 'string' ? [allowedPaymentMethods] : allowedPaymentMethods;

    const _paymentMethodsResponse: PaymentMethodsResponse = await getPaymentMethods({
        amount: paymentAmount,
        shopperLocale,
        countryCode,
        shopperReference,
        ...(blockedTypes.length > 0 && { blockedPaymentMethods: blockedTypes }),
        ...(allowedTypes.length > 0 && { allowedPaymentMethods: allowedTypes })
    });

    const paymentMethodsResponse = !paymentMethodsOverride
        ? _paymentMethodsResponse
        : {
              storedPaymentMethods: paymentMethodsOverride.storedPaymentMethods ? paymentMethodsOverride.storedPaymentMethods : [],
              paymentMethods: paymentMethodsOverride.paymentMethods ? paymentMethodsOverride.paymentMethods : []
          };

    if (allowedPaymentTypes.length > 0) {
        paymentMethodsResponse.paymentMethods = paymentMethodsResponse.paymentMethods.filter(pm => allowedPaymentTypes.includes(pm.type));
    }

    const checkout = await AdyenCheckout({
        clientKey: process.env.CLIENT_KEY,
        // @ts-ignore CLIENT_ENV has valid value
        environment: process.env.CLIENT_ENV,
        amount: paymentAmount,
        countryCode,
        paymentMethodsResponse,
        locale: shopperLocale,
        showPayButton,
        onSubmit: async (state, component, actions) => {
            try {
                const paymentData = {
                    amount: paymentAmount,
                    countryCode,
                    shopperLocale,
                    shopperReference,
                    ...(paymentsOptions && paymentsOptions)
                };

                const { action, order, resultCode, donationToken } = await makePayment(state.data, paymentData, shopperDetails);

                if (!resultCode) actions.reject();

                actions.resolve({
                    resultCode,
                    action,
                    order,
                    donationToken
                });
            } catch (error) {
                console.error('## onSubmit - critical error', error);
                actions.reject();
            }
        },

        onAdditionalDetails: async (state, component, actions) => {
            try {
                const { resultCode, action, order, donationToken } = await makeDetailsCall(state.data);

                if (!resultCode) actions.reject();
                else {
                    actions.resolve({
                        resultCode,
                        action,
                        order,
                        donationToken
                    });
                }
            } catch (error) {
                console.error('## onAdditionalDetails - critical error', error);
                actions.reject();
            }
        },

        onPaymentCompleted(result, element) {
            console.log('onPaymentCompleted', result, element);
            handleFinalState(result, element);
        },

        onPaymentFailed(result, element) {
            console.log('onPaymentFailed', result, element);
            handleFinalState(result, element);
        },

        onBalanceCheck: async (resolve, reject, data) => {
            const payload = {
                amount: paymentAmount,
                ...data
            };
            try {
                const res = await checkBalance(payload);
                resolve(res);
            } catch (e) {
                reject(e as Error);
            }
        },

        onOrderRequest: async (resolve, reject) => {
            try {
                const order = await createOrder(paymentAmount);
                resolve(order);
            } catch (e: unknown) {
                reject(e as Error);
            }
        },

        onOrderCancel: async order => {
            await cancelOrder(order.order);
            await checkout.update({
                paymentMethodsResponse: await getPaymentMethods({ amount: paymentAmount, shopperLocale, countryCode, shopperReference }),
                order: null,
                amount: paymentAmount
            });
        },

        onError: (error, component) => {
            handleError(error, component);
        },

        _environmentUrls: STORYBOOK_ENVIRONMENT_URLS,
        srConfig: finalSrConfig,
        ...restCheckoutProps
    });

    return checkout;
}

export { createAdvancedFlowCheckout };
