import Bancontact from './Bancontact';
import { setupCoreMock } from '../../../config/testMocks/setup-core-mock';
import type { CardConfiguration } from './types';

jest.mock('../internal/SecuredFields/lib/CSF');

const storedBancontactCard: CardConfiguration = {
    brand: 'bcmc',
    lastFour: '4449',
    supportedShopperInteractions: ['Ecommerce']
};

describe('Bancontact', () => {
    let container: HTMLElement;

    const createBancontact = (props?: CardConfiguration) => new Bancontact(setupCoreMock(), props).mount(container);

    const getCvcField = () => container.querySelector('[data-cse="encryptedSecurityCode"]');

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(() => {
        container.remove();
    });

    test('should keep the CVC field after every update, since a card dual branded with Visa needs it', () => {
        const bancontact = createBancontact();
        expect(getCvcField()).toBeInTheDocument();

        bancontact.update({ amount: { value: 2000, currency: 'EUR' } });
        expect(getCvcField()).toBeInTheDocument();

        bancontact.update({ showPayButton: false });
        expect(getCvcField()).toBeInTheDocument();
    });

    test('should not show the CVC field when hideCVC is set, before and after an update', () => {
        const bancontact = createBancontact({ hideCVC: true });
        expect(getCvcField()).not.toBeInTheDocument();

        bancontact.update({ amount: { value: 2000, currency: 'EUR' } });
        expect(getCvcField()).not.toBeInTheDocument();
    });

    test.each([
        ['storedPaymentMethodId', { ...storedBancontactCard, storedPaymentMethodId: 'stored-id' }],
        ['id', { ...storedBancontactCard, id: 'stored-id' }]
    ])('should not show the CVC field for a stored card created with %s, before and after an update', (_, props) => {
        const bancontact = createBancontact(props);
        expect(bancontact.props.storedPaymentMethodId).toBe('stored-id');
        expect(getCvcField()).not.toBeInTheDocument();

        bancontact.update({ amount: { value: 2000, currency: 'EUR' } });
        expect(getCvcField()).not.toBeInTheDocument();
    });
});
