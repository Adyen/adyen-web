import { resolveMerchantCapabilities } from './resolve-merchant-capabilities';

describe('resolveMerchantCapabilities()', () => {
    test('should add supportsEMV when chinaUnionPay is a supported network', () => {
        expect(resolveMerchantCapabilities(['supports3DS'], ['visa', 'chinaUnionPay'])).toStrictEqual(['supports3DS', 'supportsEMV']);
    });

    test('should not add supportsEMV twice', () => {
        expect(resolveMerchantCapabilities(['supports3DS', 'supportsEMV'], ['chinaUnionPay'])).toStrictEqual(['supports3DS', 'supportsEMV']);
    });

    test('should keep the merchant capabilities when adding supportsEMV', () => {
        expect(resolveMerchantCapabilities(['supports3DS', 'supportsDebit'], ['chinaUnionPay'])).toStrictEqual([
            'supports3DS',
            'supportsDebit',
            'supportsEMV'
        ]);
    });

    test('should not add supportsEMV when chinaUnionPay is not a supported network', () => {
        expect(resolveMerchantCapabilities(['supports3DS'], ['visa', 'masterCard'])).toStrictEqual(['supports3DS']);
    });

    test('should add supports3DS when it is missing from the merchant capabilities', () => {
        expect(resolveMerchantCapabilities(['supportsDebit'], ['visa'])).toStrictEqual(['supports3DS', 'supportsDebit']);
        expect(resolveMerchantCapabilities(['supportsDebit'], ['chinaUnionPay'])).toStrictEqual(['supports3DS', 'supportsDebit', 'supportsEMV']);
    });

    test('should not add supports3DS twice', () => {
        expect(resolveMerchantCapabilities(['supportsCredit', 'supports3DS'], ['visa'])).toStrictEqual(['supportsCredit', 'supports3DS']);
    });

    test('should not mutate the merchant capabilities', () => {
        const capabilities: ApplePayJS.ApplePayMerchantCapability[] = ['supports3DS'];
        resolveMerchantCapabilities(capabilities, ['chinaUnionPay']);
        expect(capabilities).toStrictEqual(['supports3DS']);
    });

    test('should always return supports3DS when capabilities and networks are missing', () => {
        expect(resolveMerchantCapabilities(undefined, undefined)).toStrictEqual(['supports3DS']);
        expect(resolveMerchantCapabilities([], undefined)).toStrictEqual(['supports3DS']);
        expect(resolveMerchantCapabilities(undefined, ['chinaUnionPay'])).toStrictEqual(['supports3DS', 'supportsEMV']);
    });
});
