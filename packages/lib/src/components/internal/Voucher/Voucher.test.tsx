import { h } from 'preact';
import { render, screen } from '@testing-library/preact';
import Voucher from './Voucher';
import { CoreProvider } from '../../../core/Context/CoreProvider';
import { VoucherProps } from './types';
import { setupCoreMock } from '../../../../config/testMocks/setup-core-mock';

const onActionHandled = jest.fn();

const core = setupCoreMock();

const baseProps: Omit<VoucherProps, 'paymentMethodType'> = {
    introduction: 'Introduction Text',
    amount: '€100.00',
    instructionsUrl: 'https://www.adyen.com',
    reference: '123456',
    onActionHandled
};

const unsafeUrls = [
    'javascript:alert(document.domain)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'www.adyen.com'
];

const renderVoucher = (props: Partial<VoucherProps> = {}) => {
    const mergedProps: VoucherProps = {
        paymentMethodType: 'pix',
        ...baseProps,
        ...props
    };

    return render(
        <CoreProvider i18n={core.modules.i18n} loadingContext="test" resources={core.modules.resources}>
            <Voucher {...mergedProps} />
        </CoreProvider>
    );
};

describe('Voucher', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('should render all the basic voucher information', () => {
        renderVoucher();

        expect(screen.getByText('Introduction Text')).toBeInTheDocument();
        expect(screen.getByText('€100.00')).toBeInTheDocument();
        expect(screen.getByText('123456')).toBeInTheDocument();

        const instructionsLink = screen.getByRole('link', { name: /instructions/i });
        expect(instructionsLink).toBeInTheDocument();
        expect(instructionsLink).toHaveAttribute('href', baseProps.instructionsUrl);
    });

    test('should call onActionHandled when the component is mounted', () => {
        renderVoucher();

        expect(onActionHandled).toHaveBeenCalledTimes(1);
        expect(onActionHandled).toHaveBeenCalledWith({
            componentType: 'pix',
            actionDescription: 'voucher-presented'
        });
    });

    test('should render additional voucher details when provided', () => {
        const voucherDetails = [
            { label: 'Item 1', value: 'Value 1' },
            { label: 'Item 2', value: 'Value 2' }
        ];
        renderVoucher({ voucherDetails });

        expect(screen.getByText('Item 1')).toBeInTheDocument();
        expect(screen.getByText('Value 1')).toBeInTheDocument();
        expect(screen.getByText('Item 2')).toBeInTheDocument();
        expect(screen.getByText('Value 2')).toBeInTheDocument();
    });

    test('should render the payment method image when "issuerImageUrl" is provided', () => {
        const issuerImageUrl = 'https://example.com/image.png';
        renderVoucher({ issuerImageUrl, paymentMethodType: 'Pix' });

        const issuerImage = screen.getByRole('img', { name: 'Pix' });
        expect(issuerImage).toBeInTheDocument();
        expect(issuerImage).toHaveAttribute('src', issuerImageUrl);
    });

    test('should not render an payment method image if "issuerImageUrl" is not provided', () => {
        renderVoucher({ issuerImageUrl: null });

        // queryByRole returns null if the element is not found, which is what we want
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    describe('instructionsUrl', () => {
        test.each(['https://www.adyen.com/instructions', 'http://www.adyen.com/instructions'])(
            'should render the instructions link when instructionsUrl is %p',
            instructionsUrl => {
                renderVoucher({ instructionsUrl });
                expect(screen.getByRole('link', { name: /instructions/i })).toHaveAttribute('href', instructionsUrl);
            }
        );

        test.each(unsafeUrls)('should not render the instructions link when instructionsUrl is %p', instructionsUrl => {
            renderVoucher({ instructionsUrl });
            expect(screen.queryByRole('link', { name: /instructions/i })).not.toBeInTheDocument();
            expect(screen.getByText('Introduction Text')).toBeInTheDocument();
        });
    });

    describe('downloadUrl', () => {
        test.each(['https://www.adyen.com/voucher.pdf', 'http://www.adyen.com/voucher.pdf'])(
            'should render the download link when downloadUrl is %p',
            downloadUrl => {
                renderVoucher({ downloadUrl, instructionsUrl: undefined });
                expect(screen.getByRole('link', { name: /download/i })).toHaveAttribute('href', downloadUrl);
            }
        );

        test.each(unsafeUrls)('should not render the download link when downloadUrl is %p', downloadUrl => {
            renderVoucher({ downloadUrl, instructionsUrl: undefined });
            expect(screen.queryByRole('link', { name: /download/i })).not.toBeInTheDocument();
            expect(screen.queryByRole('list')).not.toBeInTheDocument();
        });

        test('should keep the copy button when downloadUrl is rejected', () => {
            renderVoucher({ downloadUrl: 'javascript:alert(1)', copyBtn: true, instructionsUrl: undefined });
            expect(screen.queryByRole('link', { name: /download/i })).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
        });
    });
});
