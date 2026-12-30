export const URL_MAP = {
    /* Drop-in */
    dropinWithSession: '/iframe.html?args=&globals=&id=drop-in-drop-in-component--default&viewMode=story',
    dropinWithSession_executeThreeD:
        '/iframe.html?args=sessionData.additionalData.executeThreeD:true&globals=&id=drop-in-drop-in-component--default&viewMode=story',
    dropinWithAdvanced: '/iframe.html?globals=&args=useSessions:!false&id=drop-in-drop-in-component--default&viewMode=story',
    dropinSessions_zeroAuthCard_success:
        '/iframe.html?globals=&args=amount:0;sessionData.recurringProcessingModel:CardOnFile;sessionData.storePaymentMethodMode:askForConsent&id=drop-in-drop-in-component--default&viewMode=story',
    dropinSessions_zeroAuthCard_fail:
        '/iframe.html?globals=&args=amount:0;sessionData.recurringProcessingModel:CardOnFile;sessionData.storePaymentMethodMode:askForConsent;sessionData.enableOneClick:!true&id=drop-in-drop-in-component--default&viewMode=story',
    dropinWithSession_BCMC_noStoredPms: '/iframe.html?args=countryCode:BE&globals=&id=drop-in-drop-in-component--default&viewMode=story',
    dropinSessionsIndia: '/iframe.html?id=drop-in-drop-in-component--default&viewMode=story&args=countryCode%3AIN%3Bamount%3A1005',
    // EMI needs an INR amount inside the plan limits of the test merchant
    dropinSessionsIndiaEmi: '/iframe.html?id=drop-in-drop-in-component--default&viewMode=story&args=countryCode%3AIN%3Bamount%3A15499900',
    dropinSessionsGreece: '/iframe.html?id=drop-in-drop-in-component--default&viewMode=story&args=countryCode%3AGR%3Bamount%3A1001',
    dropinWithSession_donations: '/iframe.html?args=&globals=&id=drop-in-drop-in-component--sessions-donation&viewMode=story',
    dropinWithSession_donations_noDelay: '/iframe.html?args=donation.delay:0&globals=&id=drop-in-drop-in-component--sessions-donation&viewMode=story',
    dropinWithSession_donations_autoMountFalse:
        '/iframe.html?args=donation.autoMount:!false;donation.delay:0&globals=&id=drop-in-drop-in-component--sessions-donation&viewMode=story',
    dropinWithSession_donations_reparented:
        '/iframe.html?args=donation.autoMount:!false;donation.delay:0&globals=&id=drop-in-drop-in-component--sessions-donation-reparented&viewMode=story',
    dropinWithSession_donations_reparented_autoMountTrue:
        '/iframe.html?args=donation.autoMount:!true;donation.delay:0&globals=&id=drop-in-drop-in-component--sessions-donation-reparented&viewMode=story',
    dropinReviewPage: '/iframe.html?args=&globals=&id=demos-reviewpage--with-dropin&viewMode=story',
    dropin_twoInstances_executeThreeD:
        '/iframe.html?args=sessionData.additionalData.executeThreeD:true&globals=&id=drop-in-drop-in-component--two-instances&viewMode=story',

    /**
     * Card
     */
    card: '/iframe.html?args=&id=components-cards--default&viewMode=story',
    card_executeThreeD: '/iframe.html?args=sessionData.additionalData.executeThreeD:true&globals=&id=components-cards--default&viewMode=story',
    cardWithVisibleSrPanel: '/iframe.html?args=srConfig.showPanel:!true&globals=&id=components-cards--default&viewMode=story',
    cardWithSsn: '/iframe.html?globals=&id=components-cards--with-ssn&viewMode=story',
    cardWithAdvancedFlow: '/iframe.html?args=useSessions:!false&globals=&id=components-cards--default&viewMode=story',
    cardWithOwnOnAdditionalDetailsCallback:
        '/iframe.html?args=useSessions:!false&globals=&id=components-cards--card-with-3-ds-2-own-on-additional-details&viewMode=story',
    cardWithAvs: '/iframe.html?args=&globals=&id=components-cards--with-avs&viewMode=story',
    cardWithPartialAvs: '/iframe.html?args=&globals=&id=components-cards--with-partial-avs&viewMode=story',
    cardWithInstallments: '/iframe.html?args=&id=components-cards--with-installments&viewMode=story',
    cardWithKcp: '/iframe.html?args=&globals=&id=components-cards--with-kcp&viewMode=story',
    cardWithClickToPay: '/iframe.html?args=&id=components-cards--with-click-to-pay&viewMode=story',
    cardWithFastlane: '/iframe.html?args=&globals=&id=components-cards--with-mocked-fastlane&viewMode=story',
    cardWithClickToPaySignup: '/iframe.html?args=&globals=&id=components-cards--with-click-to-pay-signup&viewMode=story',
    fullAvsWithoutPrefilledDataUrl: '/iframe.html?args=componentConfiguration.data:!undefined&globals=&id=components-cards--with-avs&viewMode=story',
    fullAvsWithPrefilledDataUrl: '/iframe.html?globals=&args=&id=components-cards--with-avs&viewMode=story',
    addressLookupUrl: '/iframe.html?id=components-cards--with-avs-address-lookup&viewMode=story',
    bcmc: '/iframe.html?args=&globals=&id=components-cards-bancontact--default&viewMode=story',
    /* Custom card */
    customCard: '/iframe.html?globals=&args=&id=components-cards-custom-card--default&viewMode=story',
    customCardSeparateExpiryDate: '/iframe.html?globals=&args=&id=components-cards-custom-card--variant&viewMode=story',
    /* Await */
    ancv: '/iframe.html?args=useSessions:!true&globals=&id=components-ancv--default&viewMode=story',
    /* Issuer list */
    onlineBankingPL: '/iframe.html?args=&globals=&id=components-issuerlist-onlinebankingpl--default&viewMode=story',
    iris: '/iframe.html?args=&globals=&id=components-issuerlist-iris--default&viewMode=story',
    /* Open invoice */
    riverty: '/iframe.html?globals=&args=&id=components-riverty--default&viewMode=story',
    /* EMI */
    emi: '/iframe.html?args=&globals=&id=components-emi--card-emi&viewMode=story',
    emiWithCustomButton: '/iframe.html?args=&globals=&id=components-emi--card-emi-with-custom-button&viewMode=story',
    /* Redirect */
    ideal: '/iframe.html?globals=&id=components-redirect--ideal&viewMode=story',
    giftcard_with_card: '/iframe.html?args=&globals=&id=components-gift-cards--default&viewMode=story',
    giftcard_with_giftcard: '/iframe.html?args=&globals=&id=components-gift-cards--with-giftcard&viewMode=story',

    /**
     * UPI
     */
    upi: '/iframe.html?globals=&id=components-upi--default&viewMode=story',
    upiAutoPay: '/iframe.html?globals=&id=components-upi--auto-pay-session&viewMode=story',

    /**
     * BECS Direct Debit
     */
    becs: '/iframe.html?globals=&args=&id=components-becs--default&viewMode=story',
    becsSuccess: '/iframe.html?globals=&args=&id=components-becs--success&viewMode=story',
    
    /**
     * Vouchers
     */
    boleto: '/iframe.html?globals=&id=components-vouchers-boleto--default&viewMode=story',
    bacsDirectDebit: '/iframe.html?globals=&args=&id=components-vouchers-bacsdirectdebit--default&viewMode=story',

    /**
     * Econtext
     */
    econtextAtm: '/iframe.html?globals=&args=&id=components-econtext--econtext-atm&viewMode=story',
    econtextSevenEleven: '/iframe.html?globals=&args=&id=components-econtext--econtext-seven-eleven&viewMode=story'
};
