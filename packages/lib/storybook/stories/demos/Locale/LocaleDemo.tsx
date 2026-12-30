import { h } from 'preact';
import { useMemo } from 'preact/hooks';
import { AdyenCheckout, components, Dropin } from '@adyen/adyen-web';
import { Checkout } from '../../../components/Checkout';
import { ComponentContainer } from '../../../components/ComponentContainer';
import { LocaleSummary } from './LocaleSummary';
import { NOT_SET } from './constants';
import type { GlobalStoryProps } from '../../../types';
import type { NewableComponent } from '../../../../src/core/core.registry';

type LocaleDemoProps = Pick<GlobalStoryProps, 'useSessions' | 'amount' | 'countryCode' | 'shopperLocale' | 'locale' | 'showPayButton'>;

const toValue = (option?: string): string | undefined => (option === NOT_SET ? undefined : option);

export const LocaleDemo = ({ useSessions, amount, countryCode, shopperLocale, locale, showPayButton }: Readonly<LocaleDemoProps>) => {
    const { Dropin: _, ...Components } = components;
    AdyenCheckout.register(...(Object.values(Components) as NewableComponent[]));

    const checkoutConfig = useMemo<GlobalStoryProps>(
        () => ({
            useSessions,
            amount,
            countryCode,
            showPayButton,
            srConfig: { showPanel: false, moveFocus: true },
            // Sent by the server, in /sessions or in /paymentMethods and /payments
            shopperLocale: toValue(shopperLocale),
            // Set in the AdyenCheckout config. The key must always be present, even when undefined: the advanced flow
            // helper uses shopperLocale as the default for locale, which would hide what the SDK does without a locale.
            locale: toValue(locale)
        }),
        [useSessions, amount, countryCode, shopperLocale, locale, showPayButton]
    );

    return (
        // The key discards the previous checkout, so the summary never shows new settings next to old results
        <Checkout key={JSON.stringify(checkoutConfig)} checkoutConfig={checkoutConfig}>
            {checkout => (
                <div>
                    <LocaleSummary checkout={checkout} useSessions={useSessions} shopperLocale={shopperLocale} locale={locale} />
                    <ComponentContainer element={new Dropin(checkout)} />
                </div>
            )}
        </Checkout>
    );
};
