import Pix from './Pix';
import { render, screen, waitFor } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { setupCoreMock, TEST_CHECKOUT_ATTEMPT_ID, TEST_RISK_DATA } from '../../../config/testMocks/setup-core-mock';

test('should return only payment type if personalDetails is not required', () => {
    const core = setupCoreMock();
    const pix = new Pix(core);
    expect(pix.data).toEqual({
        clientStateDataIndicator: true,
        paymentMethod: { type: 'pix', checkoutAttemptId: TEST_CHECKOUT_ATTEMPT_ID, sdkData: expect.any(String) },
        riskData: {
            clientData: TEST_RISK_DATA
        }
    });
});

test('should show personal details form if enabled', async () => {
    const core = setupCoreMock();
    const i18n = core.modules.i18n;

    const pix = new Pix(core, {
        personalDetailsRequired: true,
        i18n,
        loadingContext: 'ggg',
        modules: { resources: core.modules.resources }
    });
    render(pix.render());

    expect(await screen.findByLabelText('First name')).toBeTruthy();
    expect(await screen.findByLabelText('Last name')).toBeTruthy();
    expect(await screen.findByLabelText('CPF/CNPJ')).toBeTruthy();
});

test('should show pay button by default', async () => {
    const core = setupCoreMock();
    const i18n = core.modules.i18n;
    const pix = new Pix(core, { i18n, loadingContext: 'ggg', modules: { resources: core.modules.resources } });
    render(pix.render());

    expect(await screen.findByRole('button', { name: 'Continue to pix' })).toBeTruthy();
});

test('should validate Brazil SSN', async () => {
    const user = userEvent.setup();
    const core = setupCoreMock();
    const i18n = core.modules.i18n;

    const pix = new Pix(core, {
        personalDetailsRequired: true,
        i18n,
        loadingContext: 'ggg',
        modules: { resources: core.modules.resources }
    });
    render(pix.render());

    const firstNameInput = await screen.findByLabelText('First name');
    const lastNameInput = await screen.findByLabelText('Last name');
    const ssnInput = await screen.findByLabelText('CPF/CNPJ');

    await user.type(firstNameInput, 'Jose');
    await user.type(lastNameInput, 'Fernandez');
    await user.type(ssnInput, '18839203');

    pix.submit();

    await waitFor(() => expect(ssnInput).toBeInvalid());

    await user.clear(ssnInput);
    await user.type(ssnInput, '81943004790');

    await waitFor(() => expect(ssnInput).toBeValid());
});

test('should trigger submit when Pay button is pressed', async () => {
    const user = userEvent.setup();
    const core = setupCoreMock();
    const i18n = core.modules.i18n;

    const pix = new Pix(core, { i18n, loadingContext: 'ggg', modules: { resources: core.modules.resources } });
    pix.submit = jest.fn();
    render(pix.render());

    await user.click(await screen.findByRole('button', { name: 'Continue to pix' }));
    expect(pix.submit).toHaveBeenCalledTimes(1);
});

test('should render only the pay button when personalDetailsRequired is explicitly undefined', async () => {
    const core = setupCoreMock();
    const pix = new Pix(core, { personalDetailsRequired: undefined });
    render(pix.render());

    expect(await screen.findByRole('button', { name: 'Continue to pix' })).toBeInTheDocument();
    expect(screen.queryByLabelText('First name')).toBeNull();
    expect(screen.queryByLabelText('Last name')).toBeNull();
    expect(screen.queryByLabelText('CPF/CNPJ')).toBeNull();
    expect(pix.data).toEqual({
        clientStateDataIndicator: true,
        paymentMethod: { type: 'pix', checkoutAttemptId: TEST_CHECKOUT_ATTEMPT_ID, sdkData: expect.any(String) },
        riskData: {
            clientData: TEST_RISK_DATA
        }
    });
});
