import { test, expect } from '../../../../fixtures/dropin.fixture';
import { TAGS } from '../../../utils/constants';
import { URL_MAP } from '../../../../fixtures/URL_MAP';
import { toHaveScreenshot } from '../../../utils/assertions';
import { Iris } from '../../../../models/iris';
import { paymentsNeverResolvesMock } from '../../../../mocks/payments/payments.mock';

test.describe('Dropin - Sessions - IRIS', () => {
    test.describe('QR Code Flow', () => {
        test(
            'Bank List Flow - should select issuer from the list, click pay button',
            { tag: [TAGS.SCREENSHOT] },
            async ({ dropinWithSession, browserName, page }) => {
                await paymentsNeverResolvesMock(page);
                await dropinWithSession.goto(URL_MAP.dropinSessionsGreece);

                const upiPaymentMethod = dropinWithSession.getPaymentMethodHeader('IRIS');
                await upiPaymentMethod.rootElement.click();

                const iris = new Iris(page);

                await iris.switchToBankListMode();
                expect(await iris.isBankListModeSelected()).toBe(true);

                await iris.selectIssuerOnSelectorDropdown('Piraeus Bank');

                await iris.pay();
                await expect(iris.payButtonStatus).toHaveText(/Loading/i);

                await toHaveScreenshot(upiPaymentMethod.rootElement, browserName, 'iris-bank-list-pay-button-clicked.png', { skipWaitForImages: true });
            }
        );
    });
});
