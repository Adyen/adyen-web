import Boleto from './Boleto';
import { render, screen, waitFor } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import getDataset from '../../core/Services/get-dataset';
import { setupCoreMock, TEST_CHECKOUT_ATTEMPT_ID, TEST_RISK_DATA } from '../../../config/testMocks/setup-core-mock';

const DATASETS: Record<string, { id: string; name: string }[]> = {
    countries: [{ id: 'BR', name: 'Brazil' }],
    'states/BR': [
        { id: 'MG', name: 'Minas Gerais' },
        { id: 'SP', name: 'Sao Paulo' }
    ]
};

jest.mock('../../core/Services/get-dataset');
(getDataset as jest.Mock).mockImplementation((dataset: string) => Promise.resolve(DATASETS[dataset] ?? []));

describe('Boleto', () => {
    test('should make a Boleto payment', async () => {
        const user = userEvent.setup();
        const core = setupCoreMock();

        const onChangeMock = jest.fn();
        const onSubmitMock = jest.fn();

        const boleto = new Boleto(core, {
            modules: { resources: core.modules.resources },
            i18n: core.modules.i18n,
            onChange: onChangeMock,
            onSubmit: onSubmitMock,
            loadingContext: 'https://checkoutshopper-live.adyen.com/checkoutshopper/'
        });

        render(boleto.render());

        const firstNameInput = await screen.findByLabelText('First name');
        const lastNameInput = await screen.findByLabelText('Last name');
        const ssnInput = await screen.findByLabelText('CPF/CNPJ');
        const street = await screen.findByLabelText('Street');
        const houseNumber = await screen.findByLabelText('House number');
        const postalCode = await screen.findByLabelText('Postal code');
        const city = await screen.findByLabelText('City');
        const state = await screen.findByLabelText('State');

        await user.type(firstNameInput, 'Jose');
        await user.type(lastNameInput, 'Fernandez');
        await user.type(ssnInput, '364.977.983-82');
        await user.type(street, 'Avenida Paulista');
        await user.type(houseNumber, '182');
        await user.type(postalCode, '01311-920');
        await user.type(city, 'Sao Paulo');

        await user.click(state);
        await user.keyboard('[ArrowDown][Enter]');

        // Avoid race condition that asserting the onSubmit too early,
        // before the component's state has been fully updated
        await waitFor(() => {
            expect(onChangeMock).toHaveBeenLastCalledWith(expect.objectContaining({ isValid: true }), expect.anything());
        });

        const button = await screen.findByRole('button', { name: 'Generate Boleto' });
        await user.click(button);

        expect(onSubmitMock).toHaveBeenCalledTimes(1);
        expect(onSubmitMock).toHaveBeenCalledWith(
            expect.objectContaining({
                data: {
                    paymentMethod: {
                        type: 'boletobancario',
                        checkoutAttemptId: TEST_CHECKOUT_ATTEMPT_ID,
                        sdkData: expect.any(String)
                    },
                    riskData: {
                        clientData: TEST_RISK_DATA
                    },
                    billingAddress: {
                        city: 'Sao Paulo',
                        country: 'BR',
                        houseNumberOrName: '182',
                        postalCode: '01311-920',
                        stateOrProvince: 'MG',
                        street: 'Avenida Paulista'
                    },
                    shopperName: {
                        firstName: 'Jose',
                        lastName: 'Fernandez'
                    },
                    socialSecurityNumber: '36497798382',
                    clientStateDataIndicator: true
                }
            }),
            expect.anything(),
            expect.anything()
        );
    });

    test('should not submit a Boleto payment if the form in not valid', async () => {
        const user = userEvent.setup();
        const core = setupCoreMock();

        const onSubmitMock = jest.fn();

        const boleto = new Boleto(core, {
            modules: { resources: core.modules.resources },
            i18n: core.modules.i18n,
            onSubmit: onSubmitMock,
            loadingContext: 'https://checkoutshopper-live.adyen.com/checkoutshopper/'
        });

        render(boleto.render());

        const button = await screen.findByRole('button', { name: 'Generate Boleto' });
        await user.click(button);

        expect(onSubmitMock).toHaveBeenCalledTimes(0);

        expect(await screen.findByText('Enter your first name')).toBeInTheDocument();
        expect(await screen.findByText('Enter your last name')).toBeInTheDocument();
        expect(await screen.findByText('Enter a valid CPF/CNPJ number')).toBeInTheDocument();
        expect(await screen.findByText('Enter the street')).toBeInTheDocument();
        expect(await screen.findByText('Enter the house number')).toBeInTheDocument();
        expect(await screen.findByText('Enter the postal code')).toBeInTheDocument();
        expect(await screen.findByText('Enter the city')).toBeInTheDocument();
        expect(await screen.findByText('Enter the state')).toBeInTheDocument();
    });

    test('should allow shoppers to send a copy to their email and make a Boleto payment', async () => {
        const user = userEvent.setup();
        const core = setupCoreMock();

        const onChangeMock = jest.fn();
        const onSubmitMock = jest.fn();

        const boleto = new Boleto(core, {
            modules: { resources: core.modules.resources },
            i18n: core.modules.i18n,
            onChange: onChangeMock,
            onSubmit: onSubmitMock,
            loadingContext: 'https://checkoutshopper-live.adyen.com/checkoutshopper/'
        });

        render(boleto.render());

        const firstNameInput = await screen.findByLabelText('First name');
        const lastNameInput = await screen.findByLabelText('Last name');
        const ssnInput = await screen.findByLabelText('CPF/CNPJ');
        const street = await screen.findByLabelText('Street');
        const houseNumber = await screen.findByLabelText('House number');
        const postalCode = await screen.findByLabelText('Postal code');
        const city = await screen.findByLabelText('City');
        const state = await screen.findByLabelText('State');

        await user.type(firstNameInput, 'Jose');
        await user.type(lastNameInput, 'Fernandez');
        await user.type(ssnInput, '364.977.983-82');
        await user.type(street, 'Avenida Paulista');
        await user.type(houseNumber, '182');
        await user.type(postalCode, '01311-920');
        await user.type(city, 'Sao Paulo');

        await user.click(state);
        await user.keyboard('[ArrowDown][Enter]');

        const emailCheckbox = await screen.findByRole('checkbox', { name: 'Send a copy to my email' });
        await user.click(emailCheckbox);

        const email = await screen.findByLabelText('Email address');
        await user.type(email, 'jose@adyen.com');

        await waitFor(() => {
            expect(onChangeMock).toHaveBeenLastCalledWith(expect.objectContaining({ isValid: true }), expect.anything());
        });

        const button = await screen.findByRole('button', { name: 'Generate Boleto' });
        await user.click(button);

        expect(onSubmitMock).toHaveBeenCalledTimes(1);
        expect(onSubmitMock).toHaveBeenCalledWith(
            expect.objectContaining({
                data: {
                    paymentMethod: {
                        type: 'boletobancario',
                        checkoutAttemptId: TEST_CHECKOUT_ATTEMPT_ID,
                        sdkData: expect.any(String)
                    },
                    riskData: {
                        clientData: TEST_RISK_DATA
                    },
                    billingAddress: {
                        city: 'Sao Paulo',
                        country: 'BR',
                        houseNumberOrName: '182',
                        postalCode: '01311-920',
                        stateOrProvince: 'MG',
                        street: 'Avenida Paulista'
                    },
                    shopperName: {
                        firstName: 'Jose',
                        lastName: 'Fernandez'
                    },
                    shopperEmail: 'jose@adyen.com',
                    socialSecurityNumber: '36497798382',
                    clientStateDataIndicator: true
                }
            }),
            expect.anything(),
            expect.anything()
        );
    });

    test('should show reference when reference is provided', () => {
        const core = setupCoreMock();

        const boleto = new Boleto(core, {
            modules: { resources: core.modules.resources },
            i18n: core.modules.i18n,
            loadingContext: 'https://checkoutshopper-live.adyen.com/checkoutshopper/',
            reference: 'test-reference'
        });

        render(boleto.render());

        expect(screen.getByText('test-reference')).toBeInTheDocument();
    });
});

describe('Boleto validity before validation', () => {
    const setupBoleto = () => {
        const core = setupCoreMock();
        const boleto = new Boleto(core, { loadingContext: 'https://checkoutshopper-live.adyen.com/checkoutshopper/', billingAddressRequired: false });
        const { unmount } = render(boleto.render());
        return { boleto, unmount };
    };

    test('should not be valid before the form fields are validated', async () => {
        const user = userEvent.setup();

        const untouched = setupBoleto();
        await screen.findByLabelText('First name');
        expect(untouched.boleto.isValid).toBe(false);
        untouched.unmount();

        // first schema field invalid, later ones unvalidated
        const firstInvalid = setupBoleto();
        await user.click(await screen.findByLabelText('First name'));
        await user.tab();
        expect(await screen.findByText('Enter your first name')).toBeInTheDocument();
        expect(firstInvalid.boleto.isValid).toBe(false);
        firstInvalid.unmount();

        // first schema field unvalidated, a later one invalid
        const laterInvalid = setupBoleto();
        await user.click(await screen.findByLabelText('Last name'));
        await user.tab();
        expect(await screen.findByText('Enter your last name')).toBeInTheDocument();
        expect(laterInvalid.boleto.isValid).toBe(false);
    });
});
