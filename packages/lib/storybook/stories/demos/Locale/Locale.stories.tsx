import { h } from 'preact';
import { LocaleDemo } from './LocaleDemo';
import { NOT_SET } from './constants';
import { STORYBOOK_SHOPPERLOCALES } from '../../../config/commonConfig';
import type { MetaConfiguration, StoryConfiguration } from '../../../types';
import type { DropinConfiguration } from '../../../../src/components/Dropin/types';

type LocaleStory = StoryConfiguration<DropinConfiguration>;

const localeOptions = [NOT_SET, ...STORYBOOK_SHOPPERLOCALES];

/**
 * Shows how 'shopperLocale' (API request) and 'locale' (AdyenCheckout config) work together:
 * - 'locale' sets the SDK translations and the date and currency formatting
 * - 'shopperLocale' sets the payment method names, which come from the API. 'locale' does not change them
 * - Without a 'locale', the SDK uses the 'shopperLocale' of the session. The advanced flow has no session, so it uses en-US
 */
const meta: MetaConfiguration<DropinConfiguration> = {
    title: 'Demos/Locale',
    tags: ['no-automated-visual-test'],
    argTypes: {
        shopperLocale: { control: 'select', options: localeOptions },
        locale: { control: 'select', options: localeOptions }
    },
    args: {
        countryCode: 'NL',
        shopperLocale: 'nl-NL',
        locale: NOT_SET
    },
    parameters: {
        controls: { exclude: ['useSessions', 'srConfig.showPanel'] }
    },
    render: ({ useSessions, amount, countryCode, shopperLocale, locale, showPayButton }) => (
        <LocaleDemo
            useSessions={useSessions}
            amount={amount}
            countryCode={countryCode}
            shopperLocale={shopperLocale}
            locale={locale}
            showPayButton={showPayButton}
        />
    )
};

/** Everything is in nl-NL: the SDK uses the shopperLocale of the session. */
export const SessionsShopperLocaleOnly: LocaleStory = {
    args: { useSessions: true }
};

/** The SDK uses es-ES, but the payment method names stay in nl-NL. */
export const SessionsLocaleOverride: LocaleStory = {
    args: { useSessions: true, locale: 'es-ES' }
};

/** The SDK uses es-ES, but the payment method names use the API default. */
export const SessionsLocaleOnly: LocaleStory = {
    args: { useSessions: true, shopperLocale: NOT_SET, locale: 'es-ES' }
};

/** The payment method names are in nl-NL, but the SDK uses en-US: it does not read the shopperLocale of /paymentMethods. */
export const AdvancedShopperLocaleOnly: LocaleStory = {
    args: { useSessions: false }
};

/** The SDK uses es-ES, but the payment method names stay in nl-NL. */
export const AdvancedDifferentLocales: LocaleStory = {
    args: { useSessions: false, locale: 'es-ES' }
};

/** Everything is in nl-NL: both values are set to the same locale. */
export const AdvancedSameLocale: LocaleStory = {
    args: { useSessions: false, locale: 'nl-NL' }
};

export default meta;
