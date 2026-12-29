import { h } from 'preact';
import type { ICore } from '../../../../src/core/types';
import './LocaleSummary.scss';

interface LocaleSummaryProps {
    checkout: ICore;
    useSessions: boolean;
    shopperLocale?: string;
    locale?: string;
}

const SAMPLE_DATE = '2026-12-31T12:00:00';

/**
 * Shows the locale settings next to what the SDK did with them. Results are read from the checkout instance.
 */
export const LocaleSummary = ({ checkout, useSessions, shopperLocale, locale }: Readonly<LocaleSummaryProps>) => {
    const { i18n } = checkout.modules;
    const { amount } = checkout.options;
    const paymentMethodNames = checkout.paymentMethodsResponse.paymentMethods.map(({ name }) => name);

    const rows = [
        [`shopperLocale (${useSessions ? '/sessions' : '/paymentMethods'} request)`, shopperLocale],
        ['locale (AdyenCheckout config)', locale],
        ['Locale used by the SDK', i18n.locale],
        ['Translations', `${i18n.translationsLocale}: "${i18n.get('payButton')}"`],
        ['Date formatting', i18n.date(SAMPLE_DATE)],
        ['Currency formatting', i18n.amount(amount.value, amount.currency)],
        ['Payment method names (API response)', paymentMethodNames.join(', ')]
    ];

    return (
        <table className="locale-summary" data-testid="locale-summary">
            <caption>{useSessions ? 'Sessions flow' : 'Advanced flow'}</caption>
            <tbody>
                {rows.map(([label, value]) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};
