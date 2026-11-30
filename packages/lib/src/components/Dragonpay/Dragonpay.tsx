import { h } from 'preact';
import UIElement from '../internal/UIElement/UIElement';
import DragonpayInput from './components/DragonpayInput';
import DragonpayVoucherResult from './components/DragonpayVoucherResult';
import { DragonpayConfiguraton } from './types';
import { TxVariants } from '../tx-variants';

/** @group Payment methods @category Dragonpay */
export class DragonpayElement extends UIElement<DragonpayConfiguraton> {
    public static readonly type = TxVariants.dragonpay;

    public static readonly txVariants = [
        TxVariants.dragonpay,
        TxVariants.dragonpay_ebanking,
        TxVariants.dragonpay_otc_banking,
        TxVariants.dragonpay_otc_non_banking,
        TxVariants.dragonpay_otc_philippines
    ];

    get isValid() {
        return !!this.state.isValid;
    }

    /**
     * Formats the component data output
     */
    formatData() {
        const { issuer, shopperEmail } = this.state.data;

        return {
            ...(shopperEmail && { shopperEmail }),
            paymentMethod: {
                ...(issuer && { issuer }),
                type: this.type
            }
        };
    }

    protected formatProps(props: DragonpayConfiguraton) {
        return {
            ...props,
            issuers: props.details?.find(detail => detail.key === 'issuer')?.items ?? props.issuers
        };
    }

    protected override componentToRender(): h.JSX.Element {
        return this.props.reference ? (
            <DragonpayVoucherResult icon={this.icon} {...this.props} onActionHandled={this.onActionHandled} />
        ) : (
            <DragonpayInput
                setComponentRef={this.setComponentRef}
                items={this.props.issuers}
                {...this.props}
                onChange={this.setState}
                onSubmit={this.submit}
                payButton={this.payButton}
            />
        );
    }
}

export default DragonpayElement;
