import ApplePayService, { ApplePayServiceOptions } from './ApplePayService';
import { mock } from 'jest-mock-extended';

describe('ApplePaySession', () => {
    beforeEach(() => {
        const applePaySessionMock = jest.fn().mockImplementation((version: number, paymentRequest: ApplePayJS.ApplePayPaymentRequest) => ({
            version,
            paymentRequest,
            begin: jest.fn(),
            abort: jest.fn(),
            completeMerchantValidation: jest.fn(),
            completePayment: jest.fn(),
            completePaymentMethodSelection: jest.fn(),
            completeShippingContactSelection: jest.fn(),
            completeShippingMethodSelection: jest.fn(),
            completeCouponCodeChange: jest.fn(),
            supportsVersion: jest.fn().mockImplementation(v => v <= 5),
            canMakePayments: jest.fn().mockResolvedValue(true),
            onvalidatemerchant: undefined,
            onpaymentauthorized: jest.fn(),
            oncancel: jest.fn(),
            onpaymentmethodselected: jest.fn(),
            onshippingcontactselected: jest.fn(),
            onshippingmethodselected: jest.fn(),
            oncouponcodechanged: jest.fn()
        }));

        // Status codes are static members of the Apple Pay session
        Object.assign(applePaySessionMock, { STATUS_SUCCESS: 0, STATUS_FAILURE: 1 });

        window.ApplePaySession = applePaySessionMock as unknown as ApplePaySession;
    });

    afterEach(() => {
        delete window.ApplePaySession;
        jest.restoreAllMocks();
    });

    test('should create session passing version and payment request', () => {
        const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
        const options = mock<ApplePayServiceOptions>();
        options.version = 14;

        new ApplePayService(paymentRequest, options);

        expect(ApplePaySession).toHaveBeenCalledTimes(1);
        expect(ApplePaySession).toHaveBeenCalledWith(options.version, paymentRequest);
    });

    describe('onvalidatemerchant()', () => {
        test('should call "onValidateMerchant" and once the session is created calls "completeMerchantValidation"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onValidateMerchant: jest.fn().mockImplementation(resolve => {
                    resolve('merchant-session');
                })
            });
            const event = mock<ApplePayJS.ApplePayValidateMerchantEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onvalidatemerchant(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeMerchantValidation).toHaveBeenCalledWith('merchant-session');
        });

        test('should abort the session and report error when session creation fails', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onValidateMerchant: jest.fn().mockImplementation((resolve, reject) => {
                    reject();
                })
            });
            const event = mock<ApplePayJS.ApplePayValidateMerchantEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onvalidatemerchant(event);

            await new Promise(process.nextTick);

            expect(service['session'].abort).toHaveBeenCalledTimes(1);
            expect(options.onError).toHaveBeenCalledTimes(1);
        });

        test('should not throw nor report an error when the session was already canceled', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onValidateMerchant: jest.fn().mockImplementation(resolve => {
                    resolve('merchant-session');
                })
            });
            const event = mock<ApplePayJS.ApplePayValidateMerchantEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeMerchantValidation).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });
            jest.mocked(service['session'].abort).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onvalidatemerchant(event, options.onValidateMerchant)).resolves.toBeUndefined();

            expect(service['session'].abort).toHaveBeenCalledTimes(1);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
            expect(options.onError).not.toHaveBeenCalled();
        });
    });

    describe('onpaymentauthorized()', () => {
        test('should call "onPaymentAuthorized" and once the payment is done it calls "completePayment"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentAuthorized: jest.fn().mockImplementation(resolve => {
                    resolve({ status: 1 });
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onpaymentauthorized(event);

            await new Promise(process.nextTick);

            expect(service['session'].completePayment).toHaveBeenCalledWith({ status: 1 });
        });

        test('should call "onPaymentAuthorized" and if the payment is refused it calls "completePayment"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentAuthorized: jest.fn().mockImplementation((resolve, reject) => {
                    reject({ status: 0 });
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onpaymentauthorized(event);

            await new Promise(process.nextTick);

            expect(service['session'].completePayment).toHaveBeenCalledWith({ status: 0 });
        });

        test('should not complete the payment again with the thrown exception when the session is no longer completable', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentAuthorized: jest.fn().mockImplementation(resolve => {
                    resolve({ status: ApplePaySession.STATUS_SUCCESS });
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completePayment).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onpaymentauthorized(event, options.onPaymentAuthorized)).resolves.toBeUndefined();

            expect(service['session'].completePayment).toHaveBeenCalledTimes(1);
            expect(service['session'].completePayment).toHaveBeenCalledWith({ status: ApplePaySession.STATUS_SUCCESS });
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should not throw when the session can no longer complete a refused payment', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentAuthorized: jest.fn().mockImplementation((resolve, reject) => {
                    reject({ status: ApplePaySession.STATUS_FAILURE });
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completePayment).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onpaymentauthorized(event, options.onPaymentAuthorized)).resolves.toBeUndefined();

            expect(service['session'].completePayment).toHaveBeenCalledTimes(1);
            expect(service['session'].completePayment).toHaveBeenCalledWith({ status: ApplePaySession.STATUS_FAILURE });
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should complete the payment as a failure when the payment is rejected without an authorization result', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentAuthorized: jest.fn().mockImplementation((resolve, reject) => {
                    reject(new Error('Payment failed'));
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentAuthorizedEvent>();

            const service = new ApplePayService(paymentRequest, options);

            await expect(service.onpaymentauthorized(event, options.onPaymentAuthorized)).resolves.toBeUndefined();

            expect(service['session'].completePayment).toHaveBeenCalledWith({ status: ApplePaySession.STATUS_FAILURE });
        });
    });

    describe('oncancel()', () => {
        test('should call "onCancel" callback when the cancel event is triggered', () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>();
            const event = mock<ApplePayJS.Event>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].oncancel(event);

            expect(options.onCancel).toHaveBeenCalledWith(event);
        });
    });

    describe('begin()', () => {
        test('should call Apple Pay begin() event to start the validation process', () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const options = mock<ApplePayServiceOptions>();

            const service = new ApplePayService(paymentRequest, options);
            service.begin();

            expect(service['session'].begin).toHaveBeenCalledTimes(1);
        });
    });

    describe('onpaymentmethodselected()', () => {
        test('should call "onPaymentMethodSelected" and once the payment is resolved it calls "completePaymentMethodSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const paymentMethodSelectResponse = mock<ApplePayJS.ApplePayPaymentMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentMethodSelected: jest.fn().mockImplementation(resolve => {
                    resolve(paymentMethodSelectResponse);
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onpaymentmethodselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledWith(paymentMethodSelectResponse);
        });

        test('should call "onPaymentMethodSelected" and if the change is refused it calls "completePaymentMethodSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const paymentMethodSelectResponse = mock<ApplePayJS.ApplePayPaymentMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentMethodSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(paymentMethodSelectResponse);
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onpaymentmethodselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledWith(paymentMethodSelectResponse);
        });

        test('should not re-call completePaymentMethodSelection with the thrown exception when resolved completion throws', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const paymentMethodSelectResponse = mock<ApplePayJS.ApplePayPaymentMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentMethodSelected: jest.fn().mockImplementation(resolve => {
                    resolve(paymentMethodSelectResponse);
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completePaymentMethodSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onpaymentmethodselected(event, options.onPaymentMethodSelected)).resolves.toBeUndefined();

            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledWith(paymentMethodSelectResponse);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should not throw when rejected payment method selection cannot be completed', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const paymentMethodSelectResponse = mock<ApplePayJS.ApplePayPaymentMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onPaymentMethodSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(paymentMethodSelectResponse);
                })
            });
            const event = mock<ApplePayJS.ApplePayPaymentMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completePaymentMethodSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onpaymentmethodselected(event, options.onPaymentMethodSelected)).resolves.toBeUndefined();

            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completePaymentMethodSelection).toHaveBeenCalledWith(paymentMethodSelectResponse);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe('onshippingcontactselected()', () => {
        test('should call "onShippingContactSelected" and once the change is resolved it calls "completeShippingContactSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingContactUpdateMock = mock<ApplePayJS.ApplePayShippingContactUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingContactSelected: jest.fn().mockImplementation(resolve => {
                    resolve(shippingContactUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingContactSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onshippingcontactselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledWith(shippingContactUpdateMock);
        });

        test('should call "onShippingContactSelected" and if the change is refused it calls "completeShippingContactSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingContactUpdateMock = mock<ApplePayJS.ApplePayShippingContactUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingContactSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(shippingContactUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingContactSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onshippingcontactselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledWith(shippingContactUpdateMock);
        });

        test('should not re-call completeShippingContactSelection with the thrown exception when resolved completion throws', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingContactUpdateMock = mock<ApplePayJS.ApplePayShippingContactUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingContactSelected: jest.fn().mockImplementation(resolve => {
                    resolve(shippingContactUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingContactSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeShippingContactSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onshippingcontactselected(event, options.onShippingContactSelected)).resolves.toBeUndefined();

            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledWith(shippingContactUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should not throw when rejected shipping contact selection cannot be completed', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingContactUpdateMock = mock<ApplePayJS.ApplePayShippingContactUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingContactSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(shippingContactUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingContactSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeShippingContactSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onshippingcontactselected(event, options.onShippingContactSelected)).resolves.toBeUndefined();

            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completeShippingContactSelection).toHaveBeenCalledWith(shippingContactUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe('onshippingmethodselected', () => {
        test('should call "onShippingMethodSelected" and once the change is resolved it calls "completeShippingMethodSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingMethodUpdateMock = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();
            const options = mock<ApplePayServiceOptions>({
                onShippingMethodSelected: jest.fn().mockImplementation(resolve => {
                    resolve(shippingMethodUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onshippingmethodselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledWith(shippingMethodUpdateMock);
        });

        test('should call "onShippingMethodSelected" and if the change is refused it calls "completeShippingMethodSelection"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingMethodUpdateMock = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();
            const options = mock<ApplePayServiceOptions>({
                onShippingMethodSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(shippingMethodUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].onshippingmethodselected(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledWith(shippingMethodUpdateMock);
        });

        test('should not re-call completeShippingMethodSelection with the thrown exception when resolved completion throws', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingMethodUpdateMock = mock<ApplePayJS.ApplePayShippingMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingMethodSelected: jest.fn().mockImplementation(resolve => {
                    resolve(shippingMethodUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeShippingMethodSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onshippingmethodselected(event, options.onShippingMethodSelected)).resolves.toBeUndefined();

            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledWith(shippingMethodUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should not throw when rejected shipping method selection cannot be completed', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const shippingMethodUpdateMock = mock<ApplePayJS.ApplePayShippingMethodUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onShippingMethodSelected: jest.fn().mockImplementation((resolve, reject) => {
                    reject(shippingMethodUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayShippingMethodSelectedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeShippingMethodSelection).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.onshippingmethodselected(event, options.onShippingMethodSelected)).resolves.toBeUndefined();

            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledTimes(1);
            expect(service['session'].completeShippingMethodSelection).toHaveBeenCalledWith(shippingMethodUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe('oncouponcodechanged()', () => {
        test('should call "onCouponCodeChanged" and once the change is resolved it calls "completeCouponCodeChange"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const couponCodeUpdateMock = mock<ApplePayJS.ApplePayCouponCodeUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onCouponCodeChanged: jest.fn().mockImplementation(resolve => {
                    resolve(couponCodeUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayCouponCodeChangedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].oncouponcodechanged(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledWith(couponCodeUpdateMock);
        });

        test('should call "onCouponCodeChanged" and if the change is refused it calls "completeCouponCodeChange"', async () => {
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const couponCodeUpdateMock = mock<ApplePayJS.ApplePayCouponCodeUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onCouponCodeChanged: jest.fn().mockImplementation((resolve, reject) => {
                    reject(couponCodeUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayCouponCodeChangedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            service['session'].oncouponcodechanged(event);

            await new Promise(process.nextTick);

            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledWith(couponCodeUpdateMock);
        });

        test('should not re-call completeCouponCodeChange with the thrown exception when resolved completion throws', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const couponCodeUpdateMock = mock<ApplePayJS.ApplePayCouponCodeUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onCouponCodeChanged: jest.fn().mockImplementation(resolve => {
                    resolve(couponCodeUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayCouponCodeChangedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeCouponCodeChange).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.oncouponcodechanged(event, options.onCouponCodeChanged)).resolves.toBeUndefined();

            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledTimes(1);
            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledWith(couponCodeUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });

        test('should not throw when rejected coupon code change cannot be completed', async () => {
            const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
            const paymentRequest = mock<ApplePayJS.ApplePayPaymentRequest>();
            const couponCodeUpdateMock = mock<ApplePayJS.ApplePayCouponCodeUpdate>();
            const options = mock<ApplePayServiceOptions>({
                onCouponCodeChanged: jest.fn().mockImplementation((resolve, reject) => {
                    reject(couponCodeUpdateMock);
                })
            });
            const event = mock<ApplePayJS.ApplePayCouponCodeChangedEvent>();

            const service = new ApplePayService(paymentRequest, options);
            jest.mocked(service['session'].completeCouponCodeChange).mockImplementation(() => {
                throw new DOMException('The object does not support the operation or argument.', 'InvalidAccessError');
            });

            await expect(service.oncouponcodechanged(event, options.onCouponCodeChanged)).resolves.toBeUndefined();

            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledTimes(1);
            expect(service['session'].completeCouponCodeChange).toHaveBeenCalledWith(couponCodeUpdateMock);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
        });
    });
});
