import { test, expect } from '../../../../fixtures/dropin.fixture';
import { URL_MAP } from '../../../../fixtures/URL_MAP';
import { EMI } from '../../../../models/emi';
import LANG from '../../../../../server/translations/en-US.json';
import {
    API_VERSION,
    EMI_ELIGIBLE_PLAN,
    EMI_INELIGIBLE_PLAN,
    EMI_MIN_API_VERSION,
    EMI_PLANS_URL,
    EMI_TEST_CARD,
    EMI_TEST_CARD_PROVIDER,
    EMI_VALIDATE_URL,
    PAYMENT_RESULT,
    TEST_CVC_VALUE,
    TEST_DATE_VALUE
} from '../../../utils/constants';

test.skip(API_VERSION < EMI_MIN_API_VERSION, `EMI requires API v${EMI_MIN_API_VERSION} or later`);

test.describe('Dropin - Sessions - EMI', () => {
    test('should load the real plans and complete a payment', async ({ dropinWithSession, page }) => {
        const plansResponsePromise = page.waitForResponse(EMI_PLANS_URL);

        await dropinWithSession.goto(URL_MAP.dropinSessionsIndiaEmi);
        const { paymentMethodDetailsLocator } = await dropinWithSession.selectNonStoredPaymentMethod('emi');

        expect((await plansResponsePromise).status()).toBe(200);

        const emi = new EMI(page, paymentMethodDetailsLocator);
        await emi.isComponentVisible();

        await emi.planSelection.selectProvider(EMI_TEST_CARD_PROVIDER);
        await emi.typeCardNumber(EMI_TEST_CARD);
        await emi.typeExpiryDate(TEST_DATE_VALUE);
        await emi.typeCvc(TEST_CVC_VALUE);
        await emi.pay();

        await expect(dropinWithSession.paymentResult).toContainText(PAYMENT_RESULT.success);
    });

    test('should show the card error for an ineligible plan, clear it on an eligible plan and complete the payment', async ({
        dropinWithSession,
        page
    }) => {
        test.fixme(true, 'validate endpoint not live on test yet');

        await dropinWithSession.goto(URL_MAP.dropinSessionsIndiaEmi);
        const { paymentMethodDetailsLocator } = await dropinWithSession.selectNonStoredPaymentMethod('emi');

        const emi = new EMI(page, paymentMethodDetailsLocator);
        await emi.isComponentVisible();

        await emi.planSelection.selectProvider(EMI_TEST_CARD_PROVIDER);
        await emi.planSelection.selectPlan(EMI_INELIGIBLE_PLAN);

        const ineligibleResponsePromise = page.waitForResponse(EMI_VALIDATE_URL);
        await emi.typeCardNumber(EMI_TEST_CARD);
        await emi.typeExpiryDate(TEST_DATE_VALUE);
        expect((await ineligibleResponsePromise).status()).toBe(200);

        await expect(emi.cardNumberField).toHaveClass(/adyen-checkout__field--error/);
        await expect(emi.card.cardNumberErrorElement).toHaveText(LANG['cc.num.904']);

        const eligibleResponsePromise = page.waitForResponse(EMI_VALIDATE_URL);
        await emi.planSelection.selectPlan(EMI_ELIGIBLE_PLAN);
        expect((await eligibleResponsePromise).status()).toBe(200);

        await expect(emi.card.cardNumberErrorElement).toBeHidden();

        await emi.typeCvc(TEST_CVC_VALUE);
        await emi.pay();

        await expect(dropinWithSession.paymentResult).toContainText(PAYMENT_RESULT.success);
    });
});
