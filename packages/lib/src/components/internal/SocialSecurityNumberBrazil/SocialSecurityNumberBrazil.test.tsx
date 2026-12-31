import { h } from 'preact';
import { render, screen } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import SocialSecurityNumberBrazil from './SocialSecurityNumberBrazil';
import { CoreProvider } from '../../../core/Context/CoreProvider';
import { ValidationRuleResult } from '../../../utils/Validator/ValidationRuleResult';
import { setupCoreMock } from '../../../../config/testMocks/setup-core-mock';
import type { ComponentChildren } from 'preact';

describe('SocialSecurityNumberBrazil', () => {
    const core = setupCoreMock();
    const customRender = (ui: ComponentChildren) =>
        render(
            <CoreProvider i18n={core.modules.i18n} loadingContext="test" resources={core.modules.resources}>
                {ui}
            </CoreProvider>
        );
    const errorFor = (errorMessage: string) =>
        new ValidationRuleResult({ validate: () => false, errorMessage, modes: ['blur'] }, 'not-a-cpf', 'blur', undefined, core.modules.i18n);

    test('should render no error message when error is null or undefined', () => {
        const { unmount } = customRender(<SocialSecurityNumberBrazil onBlur={jest.fn()} onInput={jest.fn()} error={null} />);
        expect(screen.getByLabelText('CPF/CNPJ')).toBeValid();
        expect(screen.queryByText('Enter a valid CPF/CNPJ number')).toBeNull();
        unmount();

        customRender(<SocialSecurityNumberBrazil onBlur={jest.fn()} onInput={jest.fn()} />);
        expect(screen.getByLabelText('CPF/CNPJ')).toBeValid();
        expect(screen.queryByText('Enter a valid CPF/CNPJ number')).toBeNull();
    });

    test('should render the translated message when error has a string errorMessage', () => {
        customRender(<SocialSecurityNumberBrazil onBlur={jest.fn()} onInput={jest.fn()} error={errorFor('boleto.socialSecurityNumber.invalid')} />);
        expect(screen.getByLabelText('CPF/CNPJ')).toBeInvalid();
        expect(screen.getByText('Enter a valid CPF/CNPJ number')).toBeInTheDocument();
    });

    test('should mark the field invalid without a message when errorMessage is an empty string', () => {
        customRender(<SocialSecurityNumberBrazil onBlur={jest.fn()} onInput={jest.fn()} error={errorFor('')} />);
        expect(screen.getByLabelText('CPF/CNPJ')).toBeInvalid();
        expect(screen.queryByText('Enter a valid CPF/CNPJ number')).toBeNull();
    });

    test('should not throw on focus and blur when no analytics callbacks are passed', async () => {
        const user = userEvent.setup();
        const onBlur = jest.fn();
        customRender(<SocialSecurityNumberBrazil onBlur={onBlur} onInput={jest.fn()} />);
        await user.click(screen.getByLabelText('CPF/CNPJ'));
        await user.tab();
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    test('should call the analytics callbacks with socialSecurityNumber on focus and blur', async () => {
        const user = userEvent.setup();
        const onFieldFocusAnalytics = jest.fn();
        const onFieldBlurAnalytics = jest.fn();
        customRender(
            <SocialSecurityNumberBrazil
                onBlur={jest.fn()}
                onInput={jest.fn()}
                onFieldFocusAnalytics={onFieldFocusAnalytics}
                onFieldBlurAnalytics={onFieldBlurAnalytics}
            />
        );
        await user.click(screen.getByLabelText('CPF/CNPJ'));
        await user.tab();
        expect(onFieldFocusAnalytics).toHaveBeenCalledTimes(1);
        expect(onFieldFocusAnalytics).toHaveBeenCalledWith('socialSecurityNumber', expect.anything());
        expect(onFieldBlurAnalytics).toHaveBeenCalledTimes(1);
        expect(onFieldBlurAnalytics).toHaveBeenCalledWith('socialSecurityNumber', expect.anything());
    });
});
