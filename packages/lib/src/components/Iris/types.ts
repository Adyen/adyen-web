import { IssuerListConfiguration, QRLoaderConfiguration } from '../types';

/** @group Payment methods @category Iris */
export type IrisConfiguration = IssuerListConfiguration & Pick<QRLoaderConfiguration, 'countdownTime' | 'qrCodeData' | 'paymentData' | 'delay'>;

/**
 * Iris data format for /payment request
 * @internal
 * @group Payment methods
 * @category Iris
 */
export interface IrisData {
    paymentMethod: {
        type: string;
        issuer?: string;
    };
}

/**
 * Iris component display modes
 * @internal
 * @group Payment methods
 * @category Iris
 */
export enum IrisMode {
    QR_CODE = 'qrCode',
    BANK_LIST = 'bankList'
}

/**
 * Iris component state
 * @internal
 * @group Payment methods
 * @category Iris
 */
export type IrisState = {
    isValid: boolean;
    mode: IrisMode;
    data: {
        issuer?: string;
    };
};
