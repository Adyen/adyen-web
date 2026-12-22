import { h } from 'preact';
import classNames from 'classnames';
import Button from '../Button';
import { useCoreContext } from '../../../core/Context/CoreProvider';
import { VoucherProps } from './types';
import useImage from '../../../core/Context/useImage';
import { PREFIX } from '../Icon/constants';
import DetailsTable from '../DetailsTable';
import { CopyButton } from '../Button/CopyButton';
import { isValidHttpUrl } from '../../../utils/isValidURL';
import './Voucher.scss';

export default function Voucher(props: Readonly<VoucherProps>) {
    const { voucherDetails = [], className = '', showReferenceValue = true } = props;
    const { i18n } = useCoreContext();
    const getImage = useImage();
    const instructionsUrl = isValidHttpUrl(props.instructionsUrl, true) ? props.instructionsUrl : undefined;
    const downloadUrl = isValidHttpUrl(props.downloadUrl, true) ? props.downloadUrl : undefined;

    props.onActionHandled?.({ componentType: props.paymentMethodType, actionDescription: 'voucher-presented' });

    return (
        <div className={classNames('adyen-checkout__voucher-result', `adyen-checkout__voucher-result--${props.paymentMethodType}`, className)}>
            <div className="adyen-checkout__voucher-result__top">
                <div className="adyen-checkout__voucher-result__image">
                    {Boolean(props.imageUrl) && (
                        <span className="adyen-checkout__voucher-result__image__wrapper">
                            <img alt={props.paymentMethodType} className="adyen-checkout__voucher-result__image__brand" src={props.imageUrl} />
                        </span>
                    )}

                    {Boolean(props.issuerImageUrl) && (
                        <span className="adyen-checkout__voucher-result__image__wrapper">
                            <img alt={props.paymentMethodType} className="adyen-checkout__voucher-result__image__issuer" src={props.issuerImageUrl} />
                        </span>
                    )}
                </div>

                <div className="adyen-checkout__voucher-result__introduction">
                    {props.introduction}{' '}
                    {instructionsUrl && (
                        <a
                            className="adyen-checkout-link adyen-checkout-link--voucher-result-instructions"
                            href={instructionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {i18n.get('voucher.readInstructions')} ›
                        </a>
                    )}
                </div>

                {props.amount && (
                    <div className="adyen-checkout__voucher-result__amount">
                        {props.amount}

                        {props.surcharge && (
                            <span className="adyen-checkout__voucher-result__surcharge">
                                ({i18n.get('voucher.surcharge').replace('%@', props.surcharge)})
                            </span>
                        )}
                    </div>
                )}
            </div>

            {props.reference && (
                <div className="adyen-checkout__voucher-result__separator">
                    <div className="adyen-checkout__voucher-result__separator__inner" />
                    <div className="adyen-checkout__voucher-result__code__label">
                        <span className="adyen-checkout__voucher-result__code__label__text">
                            {props.paymentReferenceLabel ?? i18n.get('voucher.paymentReferenceLabel')}
                        </span>
                    </div>
                </div>
            )}

            <div className="adyen-checkout__voucher-result__bottom">
                {props.reference && (
                    <div className="adyen-checkout__voucher-result__code">
                        {props.barcode && (
                            <img
                                alt={i18n.get('voucher.paymentReferenceLabel')}
                                className="adyen-checkout__voucher-result__code__barcode"
                                src={props.barcode}
                            />
                        )}
                        {showReferenceValue && <span>{props.reference}</span>}
                    </div>
                )}

                {(Boolean(downloadUrl) || Boolean(props.copyBtn)) && (
                    <ul className="adyen-checkout__voucher-result__actions">
                        {Boolean(props.copyBtn) && (
                            <li className="adyen-checkout__voucher-result__actions__item">
                                <CopyButton inline text={props.reference} />
                            </li>
                        )}

                        {Boolean(downloadUrl) && (
                            <li className="adyen-checkout__voucher-result__actions__item">
                                <Button
                                    inline
                                    variant="action"
                                    href={downloadUrl}
                                    icon={getImage({ imageFolder: 'components/' })(`${PREFIX}download`)}
                                    label={props.downloadButtonText || i18n.get('button.download')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                />
                            </li>
                        )}
                    </ul>
                )}

                <DetailsTable tableFields={voucherDetails} />
            </div>
        </div>
    );
}
