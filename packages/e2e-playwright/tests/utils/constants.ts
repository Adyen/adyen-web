export const API_VERSION = Number(process.env.API_VERSION.substring(1));
export const EMI_MIN_API_VERSION = 72; // Below v72 the sessions EMI plans endpoint returns no issuers

export const BIN_LOOKUP_VERSION = 'v3';

export const REGULAR_TEST_CARD = '5500000000000004';
export const MASTER_CARD = '5555 5555 5555 4444';
export const VISA_CARD = '4111111111111111';
export const AMEX_CARD = '370000000000002';
export const KOREAN_TEST_CARD = '9490220006611406'; // 9490220006611406 works against Test. For localhost:8080 use: 5067589608564358 + hack in triggerBinLookup
export const BCMC_CARD = '6703444444444449'; // actually dual branded bcmc & maestro
export const DUAL_BRANDED_CARD = '4035501000000008'; // dual branded visa & cartebancaire
export const BCMC_DUAL_BRANDED_VISA = '4871049999999910'; // dual branded visa & bcmc
export const BCMC_DUAL_BRANDED_MC = '5127880999999990'; // dual branded mc & bcmc
export const DUAL_BRANDED_CARD_EXCLUDED = '4001230000000004'; // dual branded visa/star
export const MC_PULSE_DEBIT_CARD = '5413330033003303'; // dual branded mc/pulse debit card. binLookup only returns pulse when it is one of the Card brands
export const CARD_WITH_PAN_LENGTH = '4000620000000007';
export const CARD_WITH_HEALTHCARE = '2292240000000005';
export const DUAL_BRANDED_EFTPOS = '4687380100010006';

export const THREEDS2_FRICTIONLESS_CARD = '5201281505129736';
export const THREEDS2_FULL_FLOW_CARD = '5000550000000029';
export const THREEDS2_CHALLENGE_ONLY_CARD = '4212345678910006';
export const THREEDS2_CHALLENGE_PASSWORD = 'password';
export const MULTI_LUHN_MAESTRO = '6771830999991239343'; // maestro that passes luhn check at 16, 18 & 19 digits
export const THREEDS2_MAESTRO_CARD = '5000550000000029';
export const EMI_TEST_CARD = '5548370000000013'; // HDFC-issued; /payments rejects other test cards with 1086_101 (issuer mismatch)
export const EMI_TEST_CARD_PROVIDER = 'HDFC Bank';
// Placeholders until QA confirms which HDFC plans the test card is (not) eligible for on /emi/validate
export const EMI_INELIGIBLE_PLAN = /6 months/;
export const EMI_ELIGIBLE_PLAN = /3 months/;

export const UNKNOWN_BIN_CARD = '135410014004955'; // card that is not in the test DBs (uatp)
export const UNKNOWN_BIN_CARD_REGEX_VISA = '4354100140049554'; // card that is not in the test DBs but which our regEx will recognise as Visa
export const UNKNOWN_VISA_CARD = '41111111'; // card is now in the test DBs (visa) - so keep it short to stop it firing binLookup

export const PLCC_NO_LUHN_OPTIONAL_DATE = '6044100018023838'; // binLookup gives luhn check and date not required
export const PLCC_WITH_LUHN_NO_DATE = '6044141000018769'; // binLookup gives luhn check required but date not required
export const PLCC_WITH_LUHN_OPTIONAL_DATE_WOULD_FAIL_LUHN = '6044141000018768'; // binLookup gives luhn check required, date not required, BUT that will fail the luhn check
export const PLCC_NO_LUHN_HIDDEN_DATE_WOULD_FAIL_LUHN = '6044100033327222'; // A PAN that identifies as a plcc that doesn't require a luhn check BUT that would fail the luhn check if it was required

// intersolve (plastix)
export const GIFTCARD_NUMBER = '4010100000000000000';
export const GIFTCARD_PIN = '73737';

export const INVALID_TEST_DATE_VALUE = '0390';
export const TEST_DATE_VALUE = '03/30';
export const TEST_CVC_VALUE = '737';
export const TEST_POSTCODE = '60607'; // adyen chicago office postcode

export const BIN_LOOKUP_URL = `https://checkoutshopper-test.adyen.com/checkoutshopper/${BIN_LOOKUP_VERSION}/bin/binLookup?token=${process.env.CLIENT_KEY}`;

export const EMI_PLANS_URL = '**/sessions/*/emi/plans**';
export const EMI_VALIDATE_URL = '**/sessions/*/emi/validate**';

export const USER_TYPE_DELAY = 150;
export const KEYBOARD_DELAY = 300;

export const SESSION_DATA_MOCK = 'AAAADEMOSESSIONDATAAAA';

export const ORDER_DATA_MOCK = 'BBBBORDERDATABBBB';

export const SESSION_RESULT_MOCK = 'CCCCSESIONRESULTCCCC';

export const ENCRYPTED_CARD_NUMBER = 'encryptedCardNumber';
export const ENCRYPTED_EXPIRY_DATE = 'encryptedExpiryDate';
export const ENCRYPTED_EXPIRY_MONTH = 'encryptedExpiryMonth';
export const ENCRYPTED_EXPIRY_YEAR = 'encryptedExpiryYear';
export const ENCRYPTED_SECURITY_CODE = 'encryptedSecurityCode';

export const TEST_MONTH_VALUE = '03';
export const TEST_YEAR_VALUE = '30';
export const TEST_PWD_VALUE = '12';
export const TEST_TAX_NUMBER_VALUE = '123456';
export const TEST_CPF_VALUE = '22936094488';

export const JWE_VERSION = '1';
export const JWE_CONTENT_ALG = 'A256CBC-HS512';
export const JWE_ALG = 'RSA-OAEP';

export const PAYMENT_RESULT = {
    authorised: 'Authorised',
    refused: 'Refused',
    detailsSaved: 'Details saved',
    success: 'Payment Successful',
    fail: 'An unknown error occurred'
};

export const SHOPPER_DATA = {
    firstName: 'Shopper',
    lastName: 'Test',
    email: 'test@adyen.com',
    telephoneNumber: {
        JP: '7012341234'
    }
};

export const BECS_DATA = {
    bsb: '123456',
    formattedBsb: '123-456',
    authorisedRequestUrl: 'https://example.com/direct-debit-agreement.pdf',
    serviceAgreementUrl: 'https://www.adyen.com/en_AU/legal/direct-debit-request-service-agreement'
};

export const CLICK_TO_PAY_DPA_CONFIGURATION = {
    mc: {
        mcDpaId: '6d41d4d6-45b1-42c3-a5d0-a28c0e69d4b1_dpa2',
        mcSrcClientId: '6d41d4d6-45b1-42c3-a5d0-a28c0e69d4b1'
    },
    visa: {
        visaSrciDpaId: '8e6e347c-254e-863f-0e6a-196bf2d9df02',
        visaSrcInitiatorId: 'B9SECVKIQX2SOBQ6J9X721dVBBKHhJJl1nxxVbemHGn5oB6S8'
    }
};

export const CLICK_TO_PAY_SIGNUP_PHONE = {
    // Storybook defaults to countryCode 'US', so a typed number gets the '+1' prefix
    defaultPrefix: '+1',
    typedNumber: '2025550123',
    prefilledTelephoneNumber: '+31612345678',
    prefilledPrefix: '+31',
    prefilledNumber: '612345678'
};

// Issuer List Mocks
export const ONLINE_BANKING_PL_ISSUERS = [
    { id: '154', name: 'BLIK' },
    { id: '141', name: 'e-transfer Pocztowy24' }
];

export const IRIS_ISSUERS = [
    { id: 'PIRBGRAA', name: 'Piraeus Bank' },
    { id: 'ERBKGRAA', name: 'Eurobank' },
    { id: 'ETHNGRAA', name: 'National Bank of Greece' },
    { id: 'CRBAGRAA', name: 'Alpha Bank' },
    { id: 'PRXBGRAA', name: 'Viva' },
    { id: 'ATTIGRAA', name: 'CrediaBank' }
];

// EMI plan labels, derived from mocks/emiPlans/emiPlans.data.ts
export const EMI_PLANS = {
    hdfc: {
        name: 'HDFC Bank',
        firstPlan: /₹46,499.70 x 3 months/,
        secondPlan: /₹28,166.50 x 6 months/,
        secondPlanAnnouncement:
            '₹28,166.50 x 6 months | @15.5% p.a. Amount reserved on card: ₹154,999.00. Total amount to be paid over time: ₹168,999.00',
        instantDiscount: '-₹15,499.90',
        interestDiscount: '-₹4,082.65'
    },
    icici: {
        name: 'ICICI Bank',
        firstPlan: /₹52,366.50 x 3 months/,
        firstPlanAnnouncement:
            '₹52,366.50 x 3 months | @7.5% p.a. Amount reserved on card: ₹150,798.00. Total amount to be paid over time: ₹157,099.50',
        secondPlan: /₹19,333.22 x 9 months/,
        tag: 'Low cost'
    }
};

export const TAGS = {
    SCREENSHOT: '@screenshot'
} as const;

export const CARD_HEADER_LABEL = API_VERSION <= 70 ? 'Credit Card' : 'Cards';

export const SMALL_MOBILE_VIEWPORT = { width: 375, height: 667 };
export const SMALL_A11Y_MOBILE_VIEWPORT = { width: 320, height: 568 };
export const MOBILE_USER_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15';
