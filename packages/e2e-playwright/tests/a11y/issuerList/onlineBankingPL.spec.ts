import { test, expect } from '../../../fixtures/issuer-list.fixture';
import { toHaveScreenshot } from '../../utils/assertions';
import { ONLINE_BANKING_PL_ISSUERS, TAGS } from '../../utils/constants';
import { pressEnter, pressKeyboardToNextItem } from '../../utils/keyboard';

test.describe('Issuer list - onlineBankingPL keyboard navigation', () => {
    test('it should be able to filter and select using the keyboard', { tag: [TAGS.SCREENSHOT] }, async ({ page, onlineBankingPL, browserName }) => {
        await expect(onlineBankingPL.payButton).toHaveText('Continue');

        await onlineBankingPL.clickOnSelector();
        const issuers = await onlineBankingPL.issuers;
        expect(issuers.length).toBeGreaterThan(0);

        const [firstIssuer, secondIssuer] = issuers;
        await onlineBankingPL.typeOnSelectorField(firstIssuer); // filtered content
        await expect(onlineBankingPL.selectorList).not.toContainText(secondIssuer);

        // select one of the filtered option
        await pressKeyboardToNextItem(page); // Arrow down
        await pressEnter(page); // Enter key
        await expect(onlineBankingPL.payButton).toHaveText(`Continue to ${firstIssuer}`);

        // 1st press opens the dropdown
        await pressKeyboardToNextItem(page);
        // 2nd selects next item
        await pressKeyboardToNextItem(page);
        await pressEnter(page);

        await expect(onlineBankingPL.payButton).toHaveText(`Continue to ${secondIssuer}`);

        await toHaveScreenshot(onlineBankingPL.rootElement, browserName, 'online-banking-pl-keyboard-navigation-selected.png');
    });

    test('should keep keyboard filters typed into a closed combobox', async ({ page, onlineBankingPL }) => {
        const [firstIssuer, secondIssuer] = ONLINE_BANKING_PL_ISSUERS;
        const combobox = onlineBankingPL.selectorCombobox;
        const option = (name: string) => onlineBankingPL.selectorList.getByRole('option').getByText(name, { exact: true });

        await combobox.focus();
        await expect(combobox).toHaveAttribute('aria-expanded', 'false');
        await page.keyboard.type(firstIssuer.name);
        await expect(combobox).toHaveValue(firstIssuer.name);
        await expect(combobox).toHaveAttribute('aria-expanded', 'true');
        await expect(option(firstIssuer.name)).toBeVisible();
        await expect(option(secondIssuer.name)).toHaveCount(0);

        await combobox.press('Enter');
        await expect(onlineBankingPL.payButton).toHaveText(`Continue to ${firstIssuer.name}`);
        await expect(combobox).toHaveAttribute('aria-expanded', 'false');
        await page.keyboard.type(secondIssuer.name);
        await expect(combobox).toHaveValue(secondIssuer.name);
        await expect(option(secondIssuer.name)).toBeVisible();
        await expect(option(firstIssuer.name)).toHaveCount(0);

        await combobox.press('Escape');
        await expect(combobox).toHaveAttribute('aria-expanded', 'false');
        await page.keyboard.type(firstIssuer.name);
        await expect(combobox).toHaveValue(firstIssuer.name);
        await expect(option(firstIssuer.name)).toBeVisible();
        await expect(option(secondIssuer.name)).toHaveCount(0);
        await expect(async () => {
            expect(await onlineBankingPL.getA11yErrors()).toHaveLength(0);
        }).toPass({ timeout: 5000 });
    });

    test('it should load a default, from the filtered items, when pressing enter', async ({ page, onlineBankingPL }) => {
        await onlineBankingPL.clickOnSelector();
        const issuers = await onlineBankingPL.issuers;
        const [firstIssuer] = issuers;
        await onlineBankingPL.typeOnSelectorField(firstIssuer); // filtered content
        await pressEnter(page);

        await expect(onlineBankingPL.payButton).toHaveText(`Continue to ${firstIssuer}`);
    });

    test('it should have the expected data in state, ready for the /payments call', async ({ page, onlineBankingPL }) => {
        // Open the drop down and select an item
        await onlineBankingPL.clickOnSelector();
        await pressKeyboardToNextItem(page); // Arrow down
        await pressEnter(page); // Enter key

        let issuerListData = await page.evaluate('window.component.data');

        // @ts-ignore it can be flaky
        expect(issuerListData.paymentMethod).toMatchObject({
            type: 'onlineBanking_PL',
            issuer: '154'
        });
    });
});
