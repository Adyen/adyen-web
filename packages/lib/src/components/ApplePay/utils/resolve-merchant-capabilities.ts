import { CHINA_UNION_PAY_NETWORK } from './map-adyen-brands-to-applepay-brands';

const THREE_DS_CAPABILITY: ApplePayJS.ApplePayMerchantCapability = 'supports3DS';
const EMV_CAPABILITY: ApplePayJS.ApplePayMerchantCapability = 'supportsEMV';

/**
 * Apple Pay requires 'supports3DS' to always be part of the merchant capabilities, and 'supportsEMV' to be included when China UnionPay is supported.
 *
 * @see {@link https://developer.apple.com/documentation/applepayontheweb/applepaymerchantcapability ApplePayMerchantCapability docs}
 * @param merchantCapabilities - The merchant capabilities
 * @param supportedNetworks - The final list of Apple Pay networks
 */
export function resolveMerchantCapabilities(
    merchantCapabilities: ApplePayJS.ApplePayMerchantCapability[] = [],
    supportedNetworks: string[] = []
): ApplePayJS.ApplePayMerchantCapability[] {
    const capabilities = merchantCapabilities.includes(THREE_DS_CAPABILITY)
        ? [...merchantCapabilities]
        : [THREE_DS_CAPABILITY, ...merchantCapabilities];

    if (supportedNetworks.includes(CHINA_UNION_PAY_NETWORK) && !capabilities.includes(EMV_CAPABILITY)) {
        capabilities.push(EMV_CAPABILITY);
    }

    return capabilities;
}
