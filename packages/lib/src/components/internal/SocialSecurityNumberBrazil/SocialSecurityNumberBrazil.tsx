import { h } from 'preact';
import Field from '../../internal/FormFields/Field';
import { useCoreContext } from '../../../core/Context/CoreProvider';
import InputText from '../FormFields/InputText';
import type { GenericEventHandler } from 'preact';
import type { ValidationRuleResult } from '../../../utils/Validator/ValidationRuleResult';

interface SocialSecurityNumberBrazilProps {
    onBlur: GenericEventHandler<HTMLInputElement>;
    onInput: GenericEventHandler<HTMLInputElement>;
    valid?: boolean;
    error?: ValidationRuleResult | null;
    data?: string;
    required?: boolean;
    disabled?: boolean;
    onFieldFocusAnalytics?: ((who: string, event: Event) => void) | null;
    onFieldBlurAnalytics?: ((who: string, event: Event) => void) | null;
}

const SocialSecurityNumberBrazil = ({
    onBlur,
    onInput,
    valid = false,
    error = null,
    data = '',
    required = false,
    disabled = false,
    onFieldFocusAnalytics = null,
    onFieldBlurAnalytics = null
}: Readonly<SocialSecurityNumberBrazilProps>) => {
    const { i18n } = useCoreContext();

    return (
        <Field
            label={`${i18n.get('boleto.socialSecurityNumber')}`}
            classNameModifiers={['socialSecurityNumber']}
            errorMessage={typeof error?.errorMessage === 'string' && error.errorMessage ? i18n.get(error.errorMessage) : !!error}
            isValid={Boolean(valid)}
            name={'socialSecurityNumber'}
            onFocus={e => onFieldFocusAnalytics?.('socialSecurityNumber', e)}
            onBlur={e => onFieldBlurAnalytics?.('socialSecurityNumber', e)}
        >
            <InputText
                name={'socialSecurityNumber'}
                autocorrect={'off'}
                spellcheck={false}
                value={data}
                maxlength={18}
                onInput={onInput}
                onBlur={onBlur}
                required={required}
                disabled={disabled}
                autocomplete={undefined}
            />
        </Field>
    );
};

export default SocialSecurityNumberBrazil;
