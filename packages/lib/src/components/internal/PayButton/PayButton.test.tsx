import { createRef, h } from 'preact';
import { render, screen } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import PayButton, { PayButtonProps } from './PayButton';
import { PAY_BTN_DIVIDER } from './utils';
import { CoreProvider } from '../../../core/Context/CoreProvider';
import Language from '../../../language';
import { AmountProvider, AmountProviderProps } from '../../../core/Context/AmountProvider';
import { ButtonProps } from '../Button/types';
import { ILanguageService } from '../../../language/LanguageService';
import { mock } from 'jest-mock-extended';
import { setupCoreMock } from '../../../../config/testMocks/setup-core-mock';

const core = setupCoreMock();

const renderPayButton = ({
    payButtonProps = {},
    amountProviderProps = {},
    i18n = core.modules.i18n,
    showReview = false
}: {
    payButtonProps?: Partial<PayButtonProps>;
    amountProviderProps?: Partial<AmountProviderProps>;
    i18n?: Language;
    showReview?: boolean;
} = {}) => {
    return render(
        <CoreProvider i18n={i18n} loadingContext="test" resources={core.modules.resources as any}>
            <AmountProvider amount={amountProviderProps.amount} secondaryAmount={amountProviderProps.secondaryAmount} providerRef={createRef()}>
                <PayButton {...payButtonProps} showReview={showReview} />
            </AmountProvider>
        </CoreProvider>
    );
};

describe('PayButton', () => {
    test('should render a pay button', () => {
        renderPayButton();
        expect(screen.getByRole('button', { name: 'Pay' })).toBeInTheDocument();
    });

    test('should render a pay button with an amount', () => {
        const amountProviderProps = { amount: { currency: 'USD', value: 1000 } };
        renderPayButton({ amountProviderProps });

        expect(screen.getByRole('button', { name: 'Pay $10.00' })).toBeInTheDocument();
    });

    test('should render the merchant disclaimer message above the button', () => {
        renderPayButton({
            payButtonProps: {
                disclaimerMessage: {
                    message: 'By continuing you accept the %{terms} of %{store}',
                    linkText: ['terms and conditions', 'MyStore'],
                    link: ['https://www.adyen.com', 'https://www.mystoredemo.io']
                }
            }
        });

        const termsLink = screen.getByRole('link', { name: 'terms and conditions' });
        expect(termsLink).toHaveAttribute('href', 'https://www.adyen.com');
        expect(screen.getByRole('link', { name: 'MyStore' })).toHaveAttribute('href', 'https://www.mystoredemo.io');

        const button = screen.getByRole('button');
        const disclaimer = screen.getByText('By continuing', { exact: false });
        const disclaimerIdPattern = /^pay-button-disclaimer-/;
        expect(disclaimer).toHaveAttribute('id', expect.stringMatching(disclaimerIdPattern));
        expect(button).toHaveAttribute('aria-describedby', expect.stringMatching(disclaimerIdPattern));
    });

    test('should mark the disclaimer as standalone when the pay button is standalone', () => {
        renderPayButton({
            payButtonProps: {
                classNameModifiers: ['standalone'],
                disclaimerMessage: { message: 'Payments are processed securely.' }
            }
        });
        expect(screen.getByText('Payments are processed securely.')).toHaveClass('adyen-checkout-disclaimer__label--standalone');
    });

    test('should not mark the disclaimer as standalone when the pay button is not standalone', () => {
        renderPayButton({
            payButtonProps: {
                disclaimerMessage: { message: 'Payments are processed securely.' }
            }
        });
        expect(screen.getByText('Payments are processed securely.')).not.toHaveClass('adyen-checkout-disclaimer__label--standalone');
    });

    test('should not render a disclaimer message when none is configured', () => {
        renderPayButton();
        expect(screen.queryByRole('link')).toBeNull();
    });

    test('should render the disclaimer without the pay button when showPayButton is false', () => {
        renderPayButton({
            payButtonProps: {
                disclaimerMessage: {
                    message: 'Payments are processed securely.'
                },
                showPayButton: false
            }
        });
        expect(screen.getByText('Payments are processed securely.')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    test('should render a pay button with a secondary amount', () => {
        const amountProviderProps = { amount: { currency: 'EUR', value: 1000 }, secondaryAmount: { currency: 'HRK', value: 7534 } };
        renderPayButton({ amountProviderProps });

        const button = screen.getByRole('button');
        expect(button).toHaveTextContent('Pay €10.00/ HRK 75.34');
    });

    test('should not render a secondary amount if it is undefined', () => {
        const amountProviderProps = { amount: { currency: 'USD', value: 1000 }, secondaryAmount: undefined };
        renderPayButton({ amountProviderProps });

        const button = screen.getByRole('button', { name: 'Pay $10.00' });
        expect(button).not.toHaveTextContent(PAY_BTN_DIVIDER);
    });

    test('should not render a secondary amount if there is no primary amount', () => {
        const amountProviderProps = { secondaryAmount: { currency: 'HRK', value: 7534 } };
        renderPayButton({ amountProviderProps });

        const button = screen.getByRole('button', { name: 'Pay' });
        expect(button).not.toHaveTextContent(PAY_BTN_DIVIDER);
    });

    test('should not render a secondary amount if primary amount is not correct', () => {
        const amountProviderProps = {
            amount: {
                currency: '',
                value: 1000
            },
            secondaryAmount: { currency: 'HRK', value: 7534 }
        };
        renderPayButton({ amountProviderProps });

        const button = screen.getByRole('button', { name: 'Pay' });
        expect(button).not.toHaveTextContent(PAY_BTN_DIVIDER);
    });

    test('should not render any amount if a specific label is provided', () => {
        const amountProviderProps = {
            amount: { currency: 'USD', value: 1000 },
            secondaryAmount: { currency: 'HRK', value: 7534 }
        };

        const payButtonProps = {
            label: 'Redirect to'
        };

        renderPayButton({ payButtonProps, amountProviderProps });

        const button = screen.getByRole('button', { name: 'Redirect to' });
        expect(button).not.toHaveTextContent('$10.00');
        expect(button).not.toHaveTextContent(PAY_BTN_DIVIDER);
    });

    test('should render a pay button with a custom amount', () => {
        const amountProviderProps = {
            amount: { currency: 'USD', value: 1000 }
        };

        const payButtonProps = {
            customAmount: { currency: 'USD', value: 500 }
        };

        renderPayButton({ payButtonProps, amountProviderProps });

        expect(screen.getByRole('button', { name: 'Pay $5.00' })).toBeInTheDocument();
    });

    test('should prefer explicit label over custom amount', () => {
        const amountProviderProps = {
            amount: { currency: 'USD', value: 1000 }
        };

        const payButtonProps = {
            label: 'Redirect to',
            customAmount: { currency: 'USD', value: 500 }
        };

        renderPayButton({ payButtonProps, amountProviderProps });

        const button = screen.getByRole('button', { name: 'Redirect to' });
        expect(button).not.toHaveTextContent('$5.00');
    });

    test('should render a zero-auth pay button', () => {
        const amountProviderProps = {
            amount: { currency: 'USD', value: 0 }
        };
        renderPayButton({ amountProviderProps });

        expect(screen.getByRole('button', { name: 'Confirm preauthorization' })).toBeInTheDocument();
    });

    test('should not render a secondary amount for a zero-auth payment', () => {
        const amountProviderProps = {
            amount: { currency: 'USD', value: 0 },
            secondaryAmount: { currency: 'HRK', value: 7534 }
        };
        renderPayButton({ amountProviderProps });

        const button = screen.getByRole('button', { name: 'Confirm preauthorization' });
        expect(button).not.toHaveTextContent(PAY_BTN_DIVIDER);
    });

    test('should call onClick handler with event and callbacks matching ButtonProps signature', async () => {
        const user = userEvent.setup();
        const handleClick = jest.fn<ReturnType<ButtonProps['onClick']>, Parameters<ButtonProps['onClick']>>();

        const payButtonProps: Partial<PayButtonProps> = {
            onClick: handleClick
        };

        renderPayButton({ payButtonProps });

        const button = screen.getByRole('button', { name: 'Pay' });
        await user.click(button);

        expect(handleClick).toHaveBeenCalledTimes(1);
        expect(handleClick).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click' }),
            expect.objectContaining({ complete: expect.any(Function) })
        );
    });

    test('should render "Continue" when showReview is true', () => {
        renderPayButton({ showReview: true });
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    test('should render "Continue" when showReview is true even when amount is provided', () => {
        renderPayButton({ showReview: true, amountProviderProps: { amount: { currency: 'USD', value: 1000 } } });
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
        expect(screen.queryByText('$10.00')).not.toBeInTheDocument();
    });

    test('should render "Continue" when showReview is true even when a custom label is provided', () => {
        renderPayButton({ showReview: true, payButtonProps: { label: 'Redirect to' } });
        expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    test('should not render icon when showReview is true', () => {
        renderPayButton({ showReview: true, payButtonProps: { icon: 'https://example.com/icon.svg' } });
        expect(screen.queryByRole('presentation', { hidden: true })).not.toBeInTheDocument();
    });

    test('should render icon when showReview is false', () => {
        renderPayButton({ showReview: false, payButtonProps: { icon: 'https://example.com/icon.svg' } });
        expect(screen.getByRole('presentation', { hidden: true })).toHaveAttribute('src', 'https://example.com/icon.svg');
    });

    test('should not call onClick handler when button is disabled', async () => {
        const user = userEvent.setup();
        const handleClick = jest.fn<ReturnType<ButtonProps['onClick']>, Parameters<ButtonProps['onClick']>>();

        const payButtonProps: Partial<PayButtonProps> = {
            onClick: handleClick,
            disabled: true
        };

        renderPayButton({ payButtonProps });

        const button = screen.getByRole('button', { name: 'Pay' });
        await user.click(button);

        expect(handleClick).not.toHaveBeenCalled();
    });
});

describe('PayButton - localized labels', () => {
    const mockedService = mock<ILanguageService>({});

    const deI18n = new Language({
        locale: 'de-DE',
        service: mockedService
    });
    deI18n['_translations'] = {
        payButton: 'Kaufen',
        payAmountFormat: 'Kaufen für %@'
    };

    const nlI18n = new Language({
        locale: 'nl-NL',
        service: mockedService
    });
    nlI18n['_translations'] = {
        payButton: 'Betaal',
        payAmountFormat: '%@ betalen'
    };

    describe('de-DE', () => {
        test('should render formatted amount label using payAmountFormat', () => {
            renderPayButton({ amountProviderProps: { amount: { currency: 'EUR', value: 1000 } }, i18n: deI18n });

            const button = screen.getByRole('button');
            expect(button).toHaveTextContent('Kaufen für');
            expect(button).toHaveTextContent('10,00');
        });

        test('should fall back to payButton label when amount is not provided', () => {
            renderPayButton({ amountProviderProps: { amount: undefined }, i18n: deI18n });

            expect(screen.getByRole('button', { name: 'Kaufen' })).toBeInTheDocument();
        });
        test('should render secondary amount after the label when format is label-first', () => {
            const amountProviderProps = { amount: { currency: 'EUR', value: 1000 }, secondaryAmount: { currency: 'USD', value: 1200 } };
            renderPayButton({ amountProviderProps, i18n: deI18n });

            const button = screen.getByRole('button');
            expect(button).toHaveTextContent(/Kaufen für.*€/);
            expect(screen.getByText(/^\/ /)).toBeInTheDocument();
        });
    });

    describe('nl-NL', () => {
        test('should render formatted amount with reversed token position', () => {
            renderPayButton({ amountProviderProps: { amount: { currency: 'EUR', value: 1000 } }, i18n: nlI18n });

            const button = screen.getByRole('button');
            expect(button).toHaveTextContent(/.*€.*betalen/);
        });

        test('should render secondary amount inline without a separate label when format is amount-first', () => {
            const amountProviderProps = { amount: { currency: 'EUR', value: 1000 }, secondaryAmount: { currency: 'USD', value: 1200 } };
            renderPayButton({ amountProviderProps, i18n: nlI18n });

            const button = screen.getByRole('button');
            expect(button).toHaveTextContent(/€.*\/.*\$.*betalen/);
            expect(screen.queryByText(/^\/ /)).not.toBeInTheDocument();
        });

        test('should fall back to payButton label without amount formatting when amount is null', () => {
            renderPayButton({ amountProviderProps: { amount: undefined }, i18n: nlI18n });

            const button = screen.getByRole('button', { name: 'Betaal' });
            expect(button).toBeInTheDocument();
            expect(button).not.toHaveTextContent('betalen');
        });
    });
});
