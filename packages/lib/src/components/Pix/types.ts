import { QRLoaderConfiguration } from '../helpers/QRLoaderContainer/types';

/** @group Payment methods @category Pix */
export interface PixConfiguration extends QRLoaderConfiguration {
    personalDetailsRequired?: boolean;
}

/** @group Payment methods @category Pix */
export interface PixElementData {
    paymentMethod: {
        type: 'pix';
    };
    shopperName?: {
        firstName: string;
        lastName: string;
    };
    socialSecurityNumber?: string;
}
