# @adyen/adyen-web

## 6.52.0

### Minor Changes

- New: Card adds an opt-in Click to Pay sign-up flow for eligible Mastercard shoppers to save their contact details for faster checkout. ([#4293](https://github.com/Adyen/adyen-web/pull/4293))

- New: India payment method Equated Monthly Installment (EMI) ([#3952](https://github.com/Adyen/adyen-web/pull/3952))

### Patch Changes

- Improved: Updated translations for saving a card for future payments along with other minor corrections. ([#4353](https://github.com/Adyen/adyen-web/pull/4353))

- Improved: GiftcardComponent now shows a loading spinner and hides the Redeem button until the secured fields have loaded. ([#4401](https://github.com/Adyen/adyen-web/pull/4401))

- Improved: SecuredField doesn't rewrite value of input unless it has actually changed. Removed legacy IE11 code ([#4377](https://github.com/Adyen/adyen-web/pull/4377))

## 6.51.0

### Minor Changes

- Improved: Support for displaying the disclaimer returned in the payment method configuration ([#4358](https://github.com/Adyen/adyen-web/pull/4358))

### Patch Changes

- Fixed: Long Pay button labels now wrap onto multiple lines. ([#4376](https://github.com/Adyen/adyen-web/pull/4376))

- Improved: Updating stylelint package (17.16.0 to 18.0.0). This also meant stylelint-config-standard-scss needed updating. Fieldset.scss update to fix new linting issues. ([#4366](https://github.com/Adyen/adyen-web/pull/4366))

- Improved: The BECS Direct Debit (AU) mandate text links the Direct Debit Request Service Agreement to the agreement document. ([#4369](https://github.com/Adyen/adyen-web/pull/4369))

## 6.50.0

### Minor Changes

- Improved: Upgraded to Bento design tokens v2, refreshing the default colours, corner radii and font weights, and moving the toggle, alert and icon-only button styles to core tokens. The pay button now uses `--adyen-sdk-color-background-inverse-primary`, `--adyen-sdk-color-background-inverse-primary-hover` and `--adyen-sdk-color-background-inverse-primary-active`; the previous `--adyen-sdk-color-background-always-dark` and `--adyen-sdk-color-background-always-dark-active` overrides are deprecated but still applied to the pay button as fallbacks. ([#4259](https://github.com/Adyen/adyen-web/pull/4259))

- New: Support for BECS Direct Debit (AU). ([#4264](https://github.com/Adyen/adyen-web/pull/4264))

- New: Sending analytics errors when the timeouts fire indicating that securedFields have failed to load (504 error), or failed to configure (505 error) ([#4355](https://github.com/Adyen/adyen-web/pull/4355))

### Patch Changes

- Fixed: Postal code validation for several countries and IBAN validation to only check SEPA countries ([#4349](https://github.com/Adyen/adyen-web/pull/4349))

- Fixed: The Donation and Voucher components now only render the nonprofit, instructions, and download links when their URLs use `http` or `https`. ([#4357](https://github.com/Adyen/adyen-web/pull/4357))

## 6.49.0

### Minor Changes

- New: In the sessions flow, the Donation component now cancels the donation token when the shopper declines, and calls `onDonationSuccess({ didDonate: false })` once that request completes. ([#4325](https://github.com/Adyen/adyen-web/pull/4325))

- Improved: Detecting a new configuration failure from SecuredFields and generating an analytics error events for it (code: 503) ([#4339](https://github.com/Adyen/adyen-web/pull/4339))

### Patch Changes

- Fixed: Google Pay now handles a missing wallet SDK safely and reports missing required configuration as an `IMPLEMENTATION_ERROR`. ([#4310](https://github.com/Adyen/adyen-web/pull/4310))

- Fixed: Calling `actions.reject()` in `beforeSubmit` no longer triggers `onPaymentFailed` for Apple Pay, Google Pay, Amazon Pay and ANCV. (thanks to @24tiy) ([#4331](https://github.com/Adyen/adyen-web/pull/4331))

- Fixed: Missing keyboard focus indicator on the amount radio buttons of the Donation component. ([#4350](https://github.com/Adyen/adyen-web/pull/4350))

- Fixed: Types were made more strict within the Apple Pay component. ([#4314](https://github.com/Adyen/adyen-web/pull/4314))

- Fixed: ANCV no longer makes the payments call when the order could not be created, and its pay button is re-enabled so the shopper can try again. (thanks to @24tiy) ([#4331](https://github.com/Adyen/adyen-web/pull/4331))

- Fixed: Calling `checkout.update({ secondaryAmount }, { shouldReinitializeCheckout: false })` without an `amount` now falls back to the current amount instead of cancelling the update with an "Invalid amount object" warning. ([#4306](https://github.com/Adyen/adyen-web/pull/4306))

- Fixed: Keyboard users can now navigate back to a single stored card (or single regular payment method) in Drop-in after selecting another payment method ([#4343](https://github.com/Adyen/adyen-web/pull/4343))

- Fixed: copying to the clipboard no longer raises an unhandled error when the fallback copy input cannot be created ([#4319](https://github.com/Adyen/adyen-web/pull/4319))

- Improved: Null-safety in Drop-in and hide the deducted balance of a partial payment when its amount is missing. ([#4318](https://github.com/Adyen/adyen-web/pull/4318))

- Fixed: Null-safety in the SDK core, analytics and payment-methods processing, and `onAdditionalDetails` now types `component` as possibly `undefined` since it is not passed when called via `checkout.submitDetails()`. ([#4306](https://github.com/Adyen/adyen-web/pull/4306))

- Fixed: Strict nul checks, and improved unit test coverage in the Securedfields dir ([#4307](https://github.com/Adyen/adyen-web/pull/4307))

- Fixed: iOS keypadFix no longer steals focus from unrelated elements when no SecuredField has focus ([#4296](https://github.com/Adyen/adyen-web/pull/4296))

- Fixed: Setting `risk.onComplete`, `risk.onError` or `srConfig.node` to `undefined` no longer throws. ([#4321](https://github.com/Adyen/adyen-web/pull/4321))

- Improved: UIElement.onComplete is renamed to UIElement.onActionComplete ([#4289](https://github.com/Adyen/adyen-web/pull/4289))

## 6.48.1

### Patch Changes

- Improved: Display only the bank list for IRIS on mobile, without the QR code option. ([#4282](https://github.com/Adyen/adyen-web/pull/4282))

- Fixed: new securedFields url validation also allows checkoutshopper-beta environments ([#4291](https://github.com/Adyen/adyen-web/pull/4291))

- Improved: Update UPI to meet latest regulatory requirements. ([#4279](https://github.com/Adyen/adyen-web/pull/4279))

## 6.48.0

### Minor Changes

- New: `onOrderUpdated` now also returns the latest `sessionData` in Sessions flow. ([#4235](https://github.com/Adyen/adyen-web/pull/4235))

- Improved: securedFields now send messages informing about invalid hosting. This PR picks up these messages and converts them to analytic error events ([#4271](https://github.com/Adyen/adyen-web/pull/4271))

### Patch Changes

- Fixed: Apple Pay no longer throws unhandled promise rejections when the payment sheet can no longer be completed or aborted, while completing the payment or the merchant validation ([#4265](https://github.com/Adyen/adyen-web/pull/4265))

- Improved: Null-safety in ClickToPay and the shared Modal component ([#4254](https://github.com/Adyen/adyen-web/pull/4254))

- Fixed: Preserve the address lookup query when focus leaves the search field. ([#4266](https://github.com/Adyen/adyen-web/pull/4266))

- Fixed: a stale 3DS2 challenge `postMessage` listener no longer resolves after its component is removed from the DOM outside of Preact's lifecycle, preventing a duplicate `onAdditionalDetails`/`/paymentDetails` call. ([#4273](https://github.com/Adyen/adyen-web/pull/4273))

## 6.47.0

### Minor Changes

- New: Gift cards accept brand-specific placeholders through `brandsConfiguration[brand].placeholders`, falling back per key to the top-level `placeholders`. ([#4247](https://github.com/Adyen/adyen-web/pull/4247))

- New: Detect when multiple instances of AdyenCheckout are created on the same page, and generate suppressible console.warning ([#4077](https://github.com/Adyen/adyen-web/pull/4077))

### Patch Changes

- Improved: Null-safety in the shared Address component ([#4228](https://github.com/Adyen/adyen-web/pull/4228))

- Improved: Null-safety in Amazon Pay ([#4222](https://github.com/Adyen/adyen-web/pull/4222))

- Improved: Null-safety in browser info collection, Click to Pay, Google Pay, Dragonpay and 3DS2 challenge and fingerprint types. ([#4226](https://github.com/Adyen/adyen-web/pull/4226))

- Fixed: Gift card balance check failures are now surfaced to the shopper instead of failing silently. ([#4206](https://github.com/Adyen/adyen-web/pull/4206))

- Fixed: SDK buttons now inherit the page font instead of the browser default ([#4238](https://github.com/Adyen/adyen-web/pull/4238))

- Improved: Null-safety in Cash App Pay, PayPal and Fastlane ([#4221](https://github.com/Adyen/adyen-web/pull/4221))

- Improved: Null-safety in shared form fields (Field, InputBase, InputDate, Select) ([#4223](https://github.com/Adyen/adyen-web/pull/4223))

- Fixed: Drop-in page jumping and content overflowing while payment methods expand or collapse ([#4238](https://github.com/Adyen/adyen-web/pull/4238))

- Fixed: amounts and dates are now formatted using the locale requested by the merchant, even when we do not ship translations for it ([#4241](https://github.com/Adyen/adyen-web/pull/4241))

- Improved: Payment components handle missing optional callbacks and unmounted root nodes more safely ([#4217](https://github.com/Adyen/adyen-web/pull/4217))

- Fixed: Gift card pay button staying in the loading state in Drop-in after a failed balance check ([#4253](https://github.com/Adyen/adyen-web/pull/4253))

- Fixed: Drop-in payment method items no longer show a tap highlight on mobile browsers ([#4238](https://github.com/Adyen/adyen-web/pull/4238))

- Fixed: Card installment plans that do not provide installment values. ([#4207](https://github.com/Adyen/adyen-web/pull/4207))

- Improved: Added validation null-safety and fixed untranslated Riverty consent links by falling back to English payment conditions. ([#4225](https://github.com/Adyen/adyen-web/pull/4225))

- Fixed: Link button styling and layout issue by passing the text via the `label` prop instead of children. ([#4236](https://github.com/Adyen/adyen-web/pull/4236))

## 6.46.0

### Minor Changes

- New: Support configurable disclaimer message above Pay button ([#4179](https://github.com/Adyen/adyen-web/pull/4179))

- New: Updated the Address component for Japan with a localized field set including new Prefecture (stateOrProvince) selector. Minor Japanese translations updates. ([#4119](https://github.com/Adyen/adyen-web/pull/4119))

### Patch Changes

- Fixed: Gift card pay button now shows a loading state while the balance check is in progress ([#4197](https://github.com/Adyen/adyen-web/pull/4197))

- Fixed: Prevent inherited class properties from being overwritten during initialization. ([#4204](https://github.com/Adyen/adyen-web/pull/4204))

## 6.45.1

### Patch Changes

- Improved: Update link styles to match the latest design ([#4185](https://github.com/Adyen/adyen-web/pull/4185))

- Fixed: Internal types for useForm hook ([#4150](https://github.com/Adyen/adyen-web/pull/4150))

- Fixed: Internal TS explicit and implicit anys of BaseElement and UIElement ([#4149](https://github.com/Adyen/adyen-web/pull/4149))

## 6.45.0

### Minor Changes

- Improved: Add review page support for sessions via `onReview` callback ([#4044](https://github.com/Adyen/adyen-web/pull/4044))

- New: Support Content Security Policy (CSP) nonce in Google Pay configuration and upgrade `@types/googlepay` to `0.7.12`. ([#4173](https://github.com/Adyen/adyen-web/pull/4173))

### Patch Changes

- Improved: restrictions on some special characters on address validation ([#3769](https://github.com/Adyen/adyen-web/pull/3769))

- Fixed: Select dropdown spacing and secondary text color ([#4162](https://github.com/Adyen/adyen-web/pull/4162))

- Fixed: Drop-in payment methods no longer lose their state when another payment method is selected in the list. ([#4176](https://github.com/Adyen/adyen-web/pull/4176))

## 6.44.0

### Minor Changes

- Improved: replace deprecated keypress event with keydown event ([#4143](https://github.com/Adyen/adyen-web/pull/4143))

- Fixed: Card expiry date and security code fields no longer lose their format guidance when they enter an error state ([#4091](https://github.com/Adyen/adyen-web/pull/4091))

### Patch Changes

- Fixed: Announce loading to screen readers for QR/redirect payment methods and for Card and stop these announcements being cleared from the shared screen reader panel before they can be read ([#4098](https://github.com/Adyen/adyen-web/pull/4098))

- Fixed: Components crashing when `null` data was passed ([#4134](https://github.com/Adyen/adyen-web/pull/4134))

## 6.43.0

### Minor Changes

- Improved: Select options can now carry informative `tags` (a coloured label), rendered both in the open list and on the collapsed button. As part of this, `secondaryText` now renders as supporting text underneath the option name instead of inline beside it, and it is no longer shown on the collapsed button. ([#4112](https://github.com/Adyen/adyen-web/pull/4112))

## 6.42.0

### Minor Changes

- Improved: the 3DS2 iframe to add attributes which enable WebAuthn and SPC challenges. ([#4116](https://github.com/Adyen/adyen-web/pull/4116))

- New: Drop-in emits a new `paymentListDisplayed` analytics event reporting the payment methods it rendered (`availablePaymentMethods`, each with `displayMode`) in display order, plus the `/paymentMethods` items it did not render (`unavailablePaymentMethods`). ([#4081](https://github.com/Adyen/adyen-web/pull/4081))

### Patch Changes

- Fixed: US postal code validation & postal code formatting for partial billing address mode ([#4111](https://github.com/Adyen/adyen-web/pull/4111))

## 6.41.1

### Patch Changes

- Fixed: Internal types for triggerBinLookup and CardElement ([#4089](https://github.com/Adyen/adyen-web/pull/4089))

- Fixed: focus moving to the wrong component when multiple OpenInvoice-based components (e.g. AfterPay, RatePay, FacilyPay, Atome) are rendered on the same page and a validation error occurs ([#4109](https://github.com/Adyen/adyen-web/pull/4109))

- Fixed: Prevent payment submission when press enter inside active element (select, dualBrandSelector) ([#4114](https://github.com/Adyen/adyen-web/pull/4114))

- Fixed: Duplicate characters when typing in address fields using an IME ([#4095](https://github.com/Adyen/adyen-web/pull/4095))

## 6.41.0

### Minor Changes

- Improved: Propagate `healthcare` field to the `onBinLookup` callback ([#4084](https://github.com/Adyen/adyen-web/pull/4084))

- Improved: Detect if 3DS2 challenge token is missing a valid domain for the threeDSNotificationURL. Without a valid domain we will never receive the postMessage telling us the 3DS2 process is complete. ([#4073](https://github.com/Adyen/adyen-web/pull/4073))

- Improved: replace deprecated keypress event with keydown event ([#4066](https://github.com/Adyen/adyen-web/pull/4066))

### Patch Changes

- Fixed: Remove explicit any types from Dropin, ANCV, Giftcard and ThreeDS2 components ([#4080](https://github.com/Adyen/adyen-web/pull/4080))

- Fixed:Stop displaying installments defined at the component level when in a sessions integration, and put a warning message in the console. This installment configuration could end up in being shown in the UI, but was then always ignored by the backend. ([#4079](https://github.com/Adyen/adyen-web/pull/4079))

- Fixed: aria-checked missing in the Dropin payment method list if openFirstPaymentMethod set to false ([#4085](https://github.com/Adyen/adyen-web/pull/4085))

## 6.40.2

### Patch Changes

- Fixed: UPI and Iris brand logo images missing alt text for screen readers ([#4071](https://github.com/Adyen/adyen-web/pull/4071))

- Fixed: improving types & clarifying possible paths in postMessage handling function ([#4071](https://github.com/Adyen/adyen-web/pull/4071))

- Fixed: Removed legacy data types for 3DS2 resolve data ([#4071](https://github.com/Adyen/adyen-web/pull/4071))

- Fixed: Prefer exact locale match rather than two-letter match (thanks to @kevinccbsg) ([#4071](https://github.com/Adyen/adyen-web/pull/4071))

- Fixed: PayTo accessibility enhancements for form instruction and account holder errors ([#4071](https://github.com/Adyen/adyen-web/pull/4071))

## 6.40.1

### Patch Changes

- Fixed: Removes incorrect presentation role on card fields ([#4035](https://github.com/Adyen/adyen-web/pull/4035))

- Fixed: a11y keyboard navigation inside Select list ([#4029](https://github.com/Adyen/adyen-web/pull/4029))

## 6.40.0

### Minor Changes

- Improved: UK support for Affirm ([#4025](https://github.com/Adyen/adyen-web/pull/4025))

### Patch Changes

- Fixed: countryCode & allowedCountries mismatch issue for Affirm ([#4025](https://github.com/Adyen/adyen-web/pull/4025))

- Fixed: Add autocomplete tokens to all personal details and address fields ([#4027](https://github.com/Adyen/adyen-web/pull/4027))

- Fixed: a11y announcements for resend OTP countdown in Click to Pay ([#4026](https://github.com/Adyen/adyen-web/pull/4026))

## 6.39.0

### Minor Changes

- New: Also add translated error message to error object for non-SF errors ([#4013](https://github.com/Adyen/adyen-web/pull/4013))

### Patch Changes

- Fixed: Select component a11y issue ([#3965](https://github.com/Adyen/adyen-web/pull/3965))

- Fixed: Moved paypal js to dependencies from dev dependencies ([#4022](https://github.com/Adyen/adyen-web/pull/4022))

- Fixed: actions.reject onSubmit bug for PayPal ([#4015](https://github.com/Adyen/adyen-web/pull/4015))

- Fixed: Suggestion for invalid email error in click to pay ([#4006](https://github.com/Adyen/adyen-web/pull/4006))

- Fixed: add aria-labelledby to giftcards remove button ([#3993](https://github.com/Adyen/adyen-web/pull/3993))

## 6.38.0

### Minor Changes

- Improved: Minor and Patch Updates plus TS changes required by the update to typescript-eslint ([#3995](https://github.com/Adyen/adyen-web/pull/3995))

- Improved: ClickToPay and PayTo a11y - now move keyboard focus to the first invalid field on submit and improve error announcements ([#3991](https://github.com/Adyen/adyen-web/pull/3991))

- Improved: border contrast for input fields ([#3940](https://github.com/Adyen/adyen-web/pull/3940))

### Patch Changes

- Fixed: Bumped SecuredFields version to one that recognises ionic:// domains ([#4009](https://github.com/Adyen/adyen-web/pull/4009))

- Fixed: Brand icon lists in Card and Drop-in now use correct list semantics ([#4004](https://github.com/Adyen/adyen-web/pull/4004))

- Fixed: Improved contrast ratio on ClickToPay "read more" text ([#4007](https://github.com/Adyen/adyen-web/pull/4007))

- Fixed: visually hidden content leaking to AT ([#3998](https://github.com/Adyen/adyen-web/pull/3998))

- Fixed: Await component now announces its status text to screen readers via the global SRPanel (WCAG 4.1.3) ([#4002](https://github.com/Adyen/adyen-web/pull/4002))

## 6.37.0

### Minor Changes

- Improved: UPI Intent UI improvements for apps list ([#3885](https://github.com/Adyen/adyen-web/pull/3885))

### Patch Changes

- Fixed: SegmentedControl component to follow proper tablist and tabpanel WAI-ARIA semantics ([#3985](https://github.com/Adyen/adyen-web/pull/3985))

- Fixed: Decorative images in Card component are now removed from the accessibility tree ([#3988](https://github.com/Adyen/adyen-web/pull/3988))

- Fixed: 3DS2 Redirect(MD) flow uses new data structures ([#3982](https://github.com/Adyen/adyen-web/pull/3982))

## 6.36.0

### Minor Changes

- New: Adding support for Giving in the /sessions flow. If the /payments response mandates it we will automatically mount and handle a Donation component. ([#3878](https://github.com/Adyen/adyen-web/pull/3878))

### Patch Changes

- Fixed: ClickToPay info modal title and Address section title now use `<h2>` for correct heading hierarchy. ([#3966](https://github.com/Adyen/adyen-web/pull/3966))

- Fixed: PayByBankUS Drop-in row no longer hides issuer brand icons on narrow viewports. ([#3964](https://github.com/Adyen/adyen-web/pull/3964))

- Fixed: Iris segemented control order switch bug on Drop in after pay button click ([#3981](https://github.com/Adyen/adyen-web/pull/3981))

- Fixed: Select not announcing name, and association with listbox ([#3980](https://github.com/Adyen/adyen-web/pull/3980))

- Improved: HTML semantics in some elements ([#3913](https://github.com/Adyen/adyen-web/pull/3913))

## 6.35.0

### Minor Changes

- Improved: Co-badged card selection UI inside card PAN field ([#3883](https://github.com/Adyen/adyen-web/pull/3883))

- New: The payload returned in the `onSubmit` callback has increased in size, because of changes to the included `sdkData` field. ([#3956](https://github.com/Adyen/adyen-web/pull/3956))

## 6.34.1

### Patch Changes

- Fixed: Validating countryCode after library initialization ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

- Fixed: Form label font-weight to bold ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

- Improved: Types for UPI mandate (Autopay) object by making `endsAt` a required property ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

- Fixed: add html inert property to disable focus of payment method item details when the payment method is not selected ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

- Fixed: Remove explicit any from utilities, language and UMD entry ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

- Fixed: overflowing text content for drop-in payment list items ([#3951](https://github.com/Adyen/adyen-web/pull/3951))

## 6.34.0

### Minor Changes

- Improved: responsiveness of payment method list items with brand icons on mobile screens ([#3886](https://github.com/Adyen/adyen-web/pull/3886))

- Improved: Types of amazon pay component ([#3912](https://github.com/Adyen/adyen-web/pull/3912))

- Improved: Add app icons images to UPI dropin payment method item ([#3886](https://github.com/Adyen/adyen-web/pull/3886))

- New: Including English translations in the bundle as fallback ([#3895](https://github.com/Adyen/adyen-web/pull/3895))

- New: Add internal BrandIcon component ([#3886](https://github.com/Adyen/adyen-web/pull/3886))

- New: SDK requests the translations from CDN only if the locale is supported ([#3895](https://github.com/Adyen/adyen-web/pull/3895))

- Improved: Types for PayPal and Cashapppay components ([#3908](https://github.com/Adyen/adyen-web/pull/3908))

### Patch Changes

- Fixed: Attempt ID request blocking the UI rendering ([#3924](https://github.com/Adyen/adyen-web/pull/3924))

- Fixed: Explicit any in Card.tsx and it's subdirectories ([#3906](https://github.com/Adyen/adyen-web/pull/3906))

- Fixed: Explicit any in internal/SecuredFields and it's subdirectories ([#3922](https://github.com/Adyen/adyen-web/pull/3922))

## 6.33.0

### Minor Changes

- New: Add Apple Pay Coupon Code Support ([#3801](https://github.com/Adyen/adyen-web/pull/3801))

## 6.32.1

### Patch Changes

- Fixed: Updated Passkey SDK version to 1.2.0 for PayByBankPix component ([#3879](https://github.com/Adyen/adyen-web/pull/3879))

- Fixed: Display correct amount on PayButton after redeeming giftcard on Dropin with sessions ([#3880](https://github.com/Adyen/adyen-web/pull/3880))

- Fixed: Reported issue with PayButtonProps.onClick type ([#3864](https://github.com/Adyen/adyen-web/pull/3864))

- Fixed: Update german label for compliance reasons zahlen -> kaufen ([#3873](https://github.com/Adyen/adyen-web/pull/3873))

- Fixed: Standardize payment button label with amount across SDKs for consistency ([#3875](https://github.com/Adyen/adyen-web/pull/3875))

## 6.32.0

### Minor Changes

- New: Add support for allowedIssuerCountryCodes and blockedIssuerCountryCodes props on GooglePay ([#3806](https://github.com/Adyen/adyen-web/pull/3806))

- Fixed: Add support for split funding source card components on sessions ([#3828](https://github.com/Adyen/adyen-web/pull/3828))

### Patch Changes

- Fixed: restored the debounce time for analytics error and log events back to 300ms ([#3845](https://github.com/Adyen/adyen-web/pull/3845))

- Fixed: An a11y issue around the title of the securedField's iframe (it was getting read twice) ([#3837](https://github.com/Adyen/adyen-web/pull/3837))

- Fixed: default GooglePay environment to PRODUCTION instead of TEST for unrecognized environment strings ([#3853](https://github.com/Adyen/adyen-web/pull/3853))

- Fixed: removes getProp util in favour of more type-safe direct property access ([#3835](https://github.com/Adyen/adyen-web/pull/3835))

- Fixed: Do not show Installments component if amount is unavailable ([#3858](https://github.com/Adyen/adyen-web/pull/3858))

## 6.31.1

### Patch Changes

- Aligning 3DS2 analytics errors with mobile sdks. Catch and propagate securedField encryption and key generation errors ([#3804](https://github.com/Adyen/adyen-web/pull/3804))

- Fixed: issue in iOS where programmatic focus was not causing the affected field to scroll into view ([#3802](https://github.com/Adyen/adyen-web/pull/3802))

## 6.31.0

### Minor Changes

- Improved: Upgrade Preact version to 10.28.2 ([#3762](https://github.com/Adyen/adyen-web/pull/3762))

- Improved: Added support for Bonus installments (JP) ([#3797](https://github.com/Adyen/adyen-web/pull/3797))

- New: Allowing amount updates without re-initializing Drop-in/Components ([#3741](https://github.com/Adyen/adyen-web/pull/3741))

### Patch Changes

- Fixed: Card installments dropdown does not block the pay button ([#3800](https://github.com/Adyen/adyen-web/pull/3800))

## 6.30.0

### Minor Changes

- Improved: remove usused css classses ([#3776](https://github.com/Adyen/adyen-web/pull/3776))

- Fix: Removed UPI Collect support to comply with NPCI regulations, updating default flows to QR code for desktop and Intent for mobile. ([#3777](https://github.com/Adyen/adyen-web/pull/3777))

### Patch Changes

- Fixed: Detect when the containing element for a component that relies on securedFields, is not in the DOM. This means the iframe can never configure since, in order for the window.postMessage to be sent, the iframe has to be in the DOM ([#3768](https://github.com/Adyen/adyen-web/pull/3768))

- Fix: Getting checkout attempt ID directly from Analytics module ([#3781](https://github.com/Adyen/adyen-web/pull/3781))

## 6.29.0

### Minor Changes

- Improvement: Remove installments and CtP from Brazilian meal vouchers ([#3750](https://github.com/Adyen/adyen-web/pull/3750))

- New: Add IRIS payment method component ([#3708](https://github.com/Adyen/adyen-web/pull/3708))

- New: Added support for alternativeReference field to Econtext voucher result ([#3749](https://github.com/Adyen/adyen-web/pull/3749))

- Feature: add support for sdkData API field ([#3511](https://github.com/Adyen/adyen-web/pull/3511))

## 6.28.0

### Minor Changes

- Improved Select component accessibility by preventing auto-expansion on keyboard focus and adding aria-disabled and aria-expanded attributes ([#3698](https://github.com/Adyen/adyen-web/pull/3698))

### Patch Changes

- Fixed: Partial billing address mode to display regionalized postal code labels (US shows "Zip code", others show "Postal code") ([#3746](https://github.com/Adyen/adyen-web/pull/3746))

- Fixed: Aria-live announcement at Button component to announce loading and redirect states to screen readers for improved accessibility. ([#3703](https://github.com/Adyen/adyen-web/pull/3703))

- Fixed: Stop manually adding props to the 3DS2 component. (This was legacy code, from v5) ([#3719](https://github.com/Adyen/adyen-web/pull/3719))

## 6.27.1

### Patch Changes

- Fixed details object for Klarna Widget refused purchases ([#3690](https://github.com/Adyen/adyen-web/pull/3690))

- Fixed: onKeyDown enter press event for SegmentedControl component ([#3715](https://github.com/Adyen/adyen-web/pull/3715))

## 6.27.0

### Minor Changes

- Improved: Move SRPanelProvider to UIElement to remove multiple imports ([#3694](https://github.com/Adyen/adyen-web/pull/3694))

### Patch Changes

- Improvement: Adds focus border to active item on all select elements ([#3646](https://github.com/Adyen/adyen-web/pull/3646))

- Fixed a runtime error that occurred when an external script finished loading after the component had already been unmounted. ([#3709](https://github.com/Adyen/adyen-web/pull/3709))

## 6.26.0

### Minor Changes

- Analytics - Sending configData for payment methods ([#3647](https://github.com/Adyen/adyen-web/pull/3647))

- Fixed a typo in the `PayByBankUS` component, renaming the `showOtherInsteafOfNumber` prop to `showOtherInsteadOfNumber`. ([#3635](https://github.com/Adyen/adyen-web/pull/3635))

- Improved UIElement extensions by moving CoreProvider to a render function in UIElement ([#3669](https://github.com/Adyen/adyen-web/pull/3669))

- Improvements - Attempt ID is requested once the AdyenCheckout is created and flavor is reported once the component is rendered ([#3695](https://github.com/Adyen/adyen-web/pull/3695))

- Improve await and qr loader component by moving timer logic to a shared hook ([#3638](https://github.com/Adyen/adyen-web/pull/3638))

### Patch Changes

- Removed the deprecated and no longer required gender field from the openInvoice component (used by Oney, Riverty, and RatePay) to align with updated payment requirements and improve accessibility. ([#3672](https://github.com/Adyen/adyen-web/pull/3672))

- Fix: Adds missing error messages for CtP OTP and UPI ID fields ([#3649](https://github.com/Adyen/adyen-web/pull/3649))

- Added box shadow to all brand icons and used the black checkmark for the valid fields. ([#3640](https://github.com/Adyen/adyen-web/pull/3640))

- Improved Click to Pay for users with screen readers by fixing labels and removing duplicate text. ([#3663](https://github.com/Adyen/adyen-web/pull/3663))

## 6.25.1

### Patch Changes

- Introduced a shared `CopyButton` component with unified clipboard logic and styling enhancements to the `Voucher` component. ([#3618](https://github.com/Adyen/adyen-web/pull/3618))

- [FIX] Fixes regression introduced in `v6.24.0` which meant that if `onAdditionalDetails` was defined directly on the Card component, and was not defined where it should be, as a Checkout level config prop - it would fail to fire ([#3622](https://github.com/Adyen/adyen-web/pull/3622))

## 6.25.0

### Minor Changes

- Replace hardcoded media queries with mixins and rename media query mixins ([#3602](https://github.com/Adyen/adyen-web/pull/3602))

- Refactor Interal QR loader component from a class component to a functional component ([#3591](https://github.com/Adyen/adyen-web/pull/3591))

### Patch Changes

- Fix button hover and focused states styles for better accessibility ([#3616](https://github.com/Adyen/adyen-web/pull/3616))

- Move StoredCardFields related styles into its own scss file. ([#3606](https://github.com/Adyen/adyen-web/pull/3606))

    Refactor internal styles.

- Fix Gift Card error message display issue ([#3605](https://github.com/Adyen/adyen-web/pull/3605))

## 6.24.0

### Minor Changes

- Add prop to enable blocking paypal button ([#3597](https://github.com/Adyen/adyen-web/pull/3597))

### Patch Changes

- Apple Pay - Fixed issue where Apple Pay was not being set as active payment method when using it as instant payment method ([#3581](https://github.com/Adyen/adyen-web/pull/3581))

- Fixing issue with actions in onAdditionalDetails when initiated from createFromAction ([#3589](https://github.com/Adyen/adyen-web/pull/3589))

- Stacked the expiration date and security code fields on smaller screens to enhance layout and usability. ([#3583](https://github.com/Adyen/adyen-web/pull/3583))

## 6.23.0

### Minor Changes

- Analytics - Adding events when loading third party script SDKs ([#3512](https://github.com/Adyen/adyen-web/pull/3512))

- Fastlane - Added analytics to the shopper recognition flow ([#3464](https://github.com/Adyen/adyen-web/pull/3464))

- Apple Pay - Adding 'domainName' configuration property which can be used to set which domain is performing the merchant validation request (Useful when embedding component within iframe) ([#3561](https://github.com/Adyen/adyen-web/pull/3561))

- Add support for bankTransfer in new countries ([#3543](https://github.com/Adyen/adyen-web/pull/3543))

-   - Update UI to display Pix code ([#3542](https://github.com/Adyen/adyen-web/pull/3542))

    - Adjusted legal text for Fastlane

-   - Update QR code UI for PIX payment to switch between displaying QR code and copying code text ([#3509](https://github.com/Adyen/adyen-web/pull/3509))

    - Display full bank code for PIX so users can also highlight and copy the code directly

-   - Improve responsiveness of Segmented controller component and fix font size ([#3544](https://github.com/Adyen/adyen-web/pull/3544))

    - Improve paypal button unit tests

- Allow leading zeros for payto phone number input ([#3529](https://github.com/Adyen/adyen-web/pull/3529))

- Use v6 SecuredFields: which bumps the JWE version, drops the ACH bundle, and disallows the "compat" version on Live ([#3461](https://github.com/Adyen/adyen-web/pull/3461))

### Patch Changes

- Adding retrial mechanism for third party script load ([#3500](https://github.com/Adyen/adyen-web/pull/3500))

- Fix accessibility issue with opening klarna widget with enter button ([#3560](https://github.com/Adyen/adyen-web/pull/3560))

- GooglePay - Parsing brands from Backoffice if available ([#3539](https://github.com/Adyen/adyen-web/pull/3539))

- Fix checkmark style for UPI app selector ([#3533](https://github.com/Adyen/adyen-web/pull/3533))

## 6.22.0

### Minor Changes

- Adjust the existing UPI component to support UPI Autopay. ([#3465](https://github.com/Adyen/adyen-web/pull/3465))

### Patch Changes

- Analytics - Patching attempt ID when page refreshes ([#3491](https://github.com/Adyen/adyen-web/pull/3491))

- fix: OnAddressSelectedType typing ([#3499](https://github.com/Adyen/adyen-web/pull/3499))

- fix: focus bug when having multiple IssuerLists inside dropin ([#3498](https://github.com/Adyen/adyen-web/pull/3498))

- Fix PayTo aria-controls poiting to wrong IDs ([#3475](https://github.com/Adyen/adyen-web/pull/3475))

## 6.21.0

### Minor Changes

- PIX Open Finance UX improvements. ([#3446](https://github.com/Adyen/adyen-web/pull/3446))

### Patch Changes

- Stop preselecting a card brand in dual branding scenarios outside of Europe. This will allow us to continue doing low cost routing outside of Europe ([#3447](https://github.com/Adyen/adyen-web/pull/3447))

- Fixed alignment and font size for the Pay button's secondary amount label. ([#3451](https://github.com/Adyen/adyen-web/pull/3451))

- ACH - Adding config to pre-fill 'Account holder name' field ([#3434](https://github.com/Adyen/adyen-web/pull/3434))

## 6.20.0

### Minor Changes

- Improved the user experience for the UPI component: ([#3420](https://github.com/Adyen/adyen-web/pull/3420))
    - **On mobile devices,** the QR code flow has been removed. Shoppers will be guided to pay with their installed UPI apps (Intent flow) or by entering their UPI ID.
    - **On desktop devices,** the QR code flow is now the default, with the option to pay via UPI ID also available.
    - Added a validation alert to guide shoppers to select a UPI app before proceeding with the payment.
    - Updated instructional labels for better clarity across all payment modes.

### Patch Changes

- Click to Pay: treat cards with Status Active and Pending as non expired. ([#3392](https://github.com/Adyen/adyen-web/pull/3392))

- adds onAddressSelected callback type to CardConfiguration ([#3379](https://github.com/Adyen/adyen-web/pull/3379))

- Updated icelandic storeDetails translation ([#3432](https://github.com/Adyen/adyen-web/pull/3432))

- Fixed a styling issue where the installments dropdown was missing its border and background color. ([#3425](https://github.com/Adyen/adyen-web/pull/3425))

- fix: add billing address and shopper details to PaymentData interface ([#3431](https://github.com/Adyen/adyen-web/pull/3431))

## 6.19.0

### Minor Changes

- UI improvements for the `BankTransfer` UI element. ([#3359](https://github.com/Adyen/adyen-web/pull/3359))

### Patch Changes

- Change how Dropin story selects a storedCard, and how we set the alt attr on a storedCard image, after changes to the API response. ([#3395](https://github.com/Adyen/adyen-web/pull/3395))

- ACH - Component pay button now displays "Pay {value}" instead of "Continue purchase" ([#3390](https://github.com/Adyen/adyen-web/pull/3390))

## 6.18.1

### Patch Changes

- Only show the new dual brand switching UI if the /binLookup response contains certain brands. ([#3388](https://github.com/Adyen/adyen-web/pull/3388))

## 6.18.0

### Minor Changes

- a11y: improve giftcard screen reader errors ([#3356](https://github.com/Adyen/adyen-web/pull/3356))

- Add support for the following Bank Transfer tx variants: ([#3343](https://github.com/Adyen/adyen-web/pull/3343))
    - bankTransfer_BE
    - bankTransfer_NL
    - bankTransfer_PL
    - bankTransfer_FR
    - bankTransfer_CH
    - bankTransfer_IE
    - bankTransfer_GB
    - bankTransfer_DE

### Patch Changes

- Fastlane - Exposing utility function on UMD bundle ([#3361](https://github.com/Adyen/adyen-web/pull/3361))

## 6.17.0

### Minor Changes

- Export `Core` class. ([#3342](https://github.com/Adyen/adyen-web/pull/3342))

- New PreAuthorizationDebitCanada component ([#3341](https://github.com/Adyen/adyen-web/pull/3341))

## 6.16.0

### Minor Changes

- UPI - Updated label 'Enter UPI ID' to 'UPI ID' ([#3348](https://github.com/Adyen/adyen-web/pull/3348))

- A new UI for switching between dual brands to comply with new guidelines from the schemes ([#3336](https://github.com/Adyen/adyen-web/pull/3336))

### Patch Changes

- A11y: Remove radiogroup on dropin when rending a single payment method ([#3338](https://github.com/Adyen/adyen-web/pull/3338))

- CSS and markup tweaks to new dual branding UI (relates to #3336) ([#3346](https://github.com/Adyen/adyen-web/pull/3346))

## 6.15.0

### Minor Changes

- Added `paybybank_pix` component. ([#3252](https://github.com/Adyen/adyen-web/pull/3252))

- Making the creation of analytics events more declarative ([#3300](https://github.com/Adyen/adyen-web/pull/3300))

- Card: Pay button now loads at the same time as other UI elements ([#3298](https://github.com/Adyen/adyen-web/pull/3298))

## 6.14.0

### Minor Changes

- Riverty - Updated component to be a Redirect component ([#3299](https://github.com/Adyen/adyen-web/pull/3299))

- Added `filterStoredPaymentMethods` callback to the Drop-in. This callback lets you choose which saved payment methods appear in the Drop-in. ([#3183](https://github.com/Adyen/adyen-web/pull/3183))

## 6.13.1

### Patch Changes

- Fixed issue where clipboard copy-paste functionality wasn't working for mobile Safari 18.4 browsers ([#3314](https://github.com/Adyen/adyen-web/pull/3314))

## 6.13.0

### Minor Changes

- [Apple Pay] Add support for shippingContactEditingMode configuration value ([#3289](https://github.com/Adyen/adyen-web/pull/3289))

    This configuration value is used to prevent a user from editing the shipping address. This is useful for store pickup checkout options.

    https://developer.apple.com/documentation/applepayontheweb/applepaypaymentrequest/shippingcontacteditingmode

- Added support for Fastlane payment method ([#3076](https://github.com/Adyen/adyen-web/pull/3076))

### Patch Changes

- GooglePay - isValid flag adjusted to always be true ([#3297](https://github.com/Adyen/adyen-web/pull/3297))

## 6.12.1

### Patch Changes

- Fixed issue where card inputs weren't respecting background color styles if the merchant set a meta tag to describe the color scheme ([#3281](https://github.com/Adyen/adyen-web/pull/3281))

- Upped SF version to fix issue with LastPass & autofilling ([#3279](https://github.com/Adyen/adyen-web/pull/3279))

## 6.12.0

### Minor Changes

- ACH - Added Drop-down to select Account Type and input field to verify the Account Number ([#3241](https://github.com/Adyen/adyen-web/pull/3241))

### Patch Changes

- Add missing callback types to customCard ([#3212](https://github.com/Adyen/adyen-web/pull/3212))

- BrowserInfo no longer calls obsolete `navigator.javaEnabled` function ([#3234](https://github.com/Adyen/adyen-web/pull/3234))

- Apple Pay - Added missing Typescript types for the ApplePayButtonType ([#3218](https://github.com/Adyen/adyen-web/pull/3218))

- Google Pay - Fixed issue where Google Pay standalone component wasn't recognizing 'paywithgoogle' payment method ([#3253](https://github.com/Adyen/adyen-web/pull/3253))

## 6.11.0

### Minor Changes

- Allow typing to continue in cardNumber field after panLength result from binLookup ([#3198](https://github.com/Adyen/adyen-web/pull/3198))

### Patch Changes

- Apple Pay - Fixed issue where its iframe detection code crashes server side rendered apps ([#3204](https://github.com/Adyen/adyen-web/pull/3204))

- Card - Fixed issue where clicking on the input field icons were not causing the respective input field to be focused ([#3197](https://github.com/Adyen/adyen-web/pull/3197))

## 6.10.0

### Minor Changes

- ApplePay - Adding support for third-party browsers ([#3130](https://github.com/Adyen/adyen-web/pull/3130))

### Patch Changes

- GooglePay - Fixed challengeWindowSize property when using Google Pay as Instant payment type inside Drop-in ([#3170](https://github.com/Adyen/adyen-web/pull/3170))

- update error message for single branded card ([#3177](https://github.com/Adyen/adyen-web/pull/3177))

- Translations - Fixed brazilian social security number translation (CPF/CNPJ) for different languages ([#3172](https://github.com/Adyen/adyen-web/pull/3172))

- A11y improvements: contrast, aria-expands and svg alt text ([#3188](https://github.com/Adyen/adyen-web/pull/3188))

- Google Pay - Throwing error in case the merchant id is missing ([#3179](https://github.com/Adyen/adyen-web/pull/3179))

- Typescript - Fixed issue where exposed types for GooglePay/ApplePay were not being found ([#3178](https://github.com/Adyen/adyen-web/pull/3178))

## 6.9.0

### Minor Changes

- Feature: New PayTo payment method ([#3114](https://github.com/Adyen/adyen-web/pull/3114))

### Patch Changes

- GooglePay - Fixed issue where calling reject on onClick event was triggering an unhandled exception ([#3151](https://github.com/Adyen/adyen-web/pull/3151))

- Move `@adyen/bento-design-tokens` into devDependencies. ([#3124](https://github.com/Adyen/adyen-web/pull/3124))

- GooglePay - Added 'challengeWindowSize' typescript type to its interface ([#3120](https://github.com/Adyen/adyen-web/pull/3120))

- Fixes giftcard component unresponsive when requiring confirmation ([#3119](https://github.com/Adyen/adyen-web/pull/3119))

- Use built-in mechanism to disable OpenInvoice (and ACH) components when Pay pressed ([#3142](https://github.com/Adyen/adyen-web/pull/3142))

- Boleto - Added missing properties to its typescript interface ([#3121](https://github.com/Adyen/adyen-web/pull/3121))

- Added missing type (onAutoComplete) in CustomCardConfiguration ([#3144](https://github.com/Adyen/adyen-web/pull/3144))

- Adds stored component logic to PayTo ([#3156](https://github.com/Adyen/adyen-web/pull/3156))

## 6.8.0

### Minor Changes

- Use `rem` for the font size unit, and fixed some style issues due to the font scaling. ([#3067](https://github.com/Adyen/adyen-web/pull/3067))

### Patch Changes

- Set `options` in ICore:createFromAction to be optional ([#3053](https://github.com/Adyen/adyen-web/pull/3053))

- Update securedFields version to 5.5.0 (supports font size set in rem) ([#3091](https://github.com/Adyen/adyen-web/pull/3091))

## 6.7.0

### Minor Changes

- Start tracking API errors for the following endpoints for analytics purposes: ([#3035](https://github.com/Adyen/adyen-web/pull/3035))
    - `/sessions/${session.id}/payments`
    - `/sessions/${session.id}/orders`
    - `/sessions/${session.id}/paymentDetails`
    - `v1/submitThreeDS2Fingerprint`

### Patch Changes

- Resolve the issue where `GooglePayButton` fails to pass `buttonRadius` to the `createButton` function when the value is 0. ([#3039](https://github.com/Adyen/adyen-web/pull/3039))

- Klarna - Fix issue where Klarna as standalone component didn't initialize the Klarna Widget SDK accordingly ([#3064](https://github.com/Adyen/adyen-web/pull/3064))

- Internal improvement to avoid unnecessary second call of sanitizeResponse during the payment response handling process ([#3015](https://github.com/Adyen/adyen-web/pull/3015))

- Fixes Click to Pay link looking buttons into proper buttons ([#3029](https://github.com/Adyen/adyen-web/pull/3029))

- Fix the styles for the remove stored card confirmation to ensure responsiveness on smaller devices. ([#3037](https://github.com/Adyen/adyen-web/pull/3037))

- Improve types for CustomCard ([#3068](https://github.com/Adyen/adyen-web/pull/3068))

- Adding missing Trustly translations ([#3055](https://github.com/Adyen/adyen-web/pull/3055))

## 6.6.0

### Minor Changes

- Updated DonationComponent UI ([#2980](https://github.com/Adyen/adyen-web/pull/2980))

- Feat: enable logos for SK and CZ online banking ([#2939](https://github.com/Adyen/adyen-web/pull/2939))

### Patch Changes

- A new barcode endpoint has been created on the backend. This PR generates barCode URLs against that endpoint. ([#2936](https://github.com/Adyen/adyen-web/pull/2936))

- Fix bug where Country field and State field where not showing the correct required attribute. ([#2944](https://github.com/Adyen/adyen-web/pull/2944))

- Send redirection error events to analytics. ([#2973](https://github.com/Adyen/adyen-web/pull/2973))

- Add fix to reshow card icon if previously it had failed to load ([#2955](https://github.com/Adyen/adyen-web/pull/2955))

- Send `level` field to the analytic `setup` call. If analytics is `enabled`, we send `level` value `all`, otherwise we send `initial`. ([#2933](https://github.com/Adyen/adyen-web/pull/2933))

- Klarna - Fixed issue where PayLater/PayOverTime payments were not authorized accordingly depending on how the shopper interacted with the Drop-in/Component ([#3007](https://github.com/Adyen/adyen-web/pull/3007))

- Change WeChat Pay QR countdown translation. ([#3006](https://github.com/Adyen/adyen-web/pull/3006))

- Hide the default ACH holder name contextual text. ([#3008](https://github.com/Adyen/adyen-web/pull/3008))

## 6.5.1

### Patch Changes

- Fixed issue where onBlur validation didn't fire if year in expiryDate was just one digit ([#2945](https://github.com/Adyen/adyen-web/pull/2945))

## 6.5.0

### Minor Changes

- PayMe - Improved instructions UI ([#2910](https://github.com/Adyen/adyen-web/pull/2910))

- PayNow - Adding instructions to scan QR code on mobile view ([#2910](https://github.com/Adyen/adyen-web/pull/2910))

### Patch Changes

- Fix issue where 'auto' bundle was tree-shaken by bundlers in prod builds ([#2914](https://github.com/Adyen/adyen-web/pull/2914))

- Fix address lookup reseting state field after country change ([#2927](https://github.com/Adyen/adyen-web/pull/2927))

- Revert Icelandic Krona to be treated as a currency with minor units, in order to align with our documentation ([#2924](https://github.com/Adyen/adyen-web/pull/2924))

- Fix `UPIComponent` initial value for `isValid`. It should only be default to `true` for UPI QR. ([#2921](https://github.com/Adyen/adyen-web/pull/2921))

- Lowered ECMAScript version to 2020 in order to support older iOS versions ([#2917](https://github.com/Adyen/adyen-web/pull/2917))

- Payconic - Adjusted QR code message and removed unused button label. ([#2910](https://github.com/Adyen/adyen-web/pull/2910))

## 6.4.0

### Minor Changes

- All actions lead to a call to the onActionHandled callback. With the exception of 3DS2 actions this callback is always passed the original action object. ([#2892](https://github.com/Adyen/adyen-web/pull/2892))

- Adds selector for savings and checking accounts on ACH component ([#2898](https://github.com/Adyen/adyen-web/pull/2898))

- Export CustomTranslations type ([#2905](https://github.com/Adyen/adyen-web/pull/2905))

### Patch Changes

- Calling actions.reject() in the beforeSubmit callback should leave the UI in the current state. Fixes situation where it leads to a call to handleFailedResult which ultimately leads to a call to the onPaymentFailed callback and sets the UI to an error state ([#2901](https://github.com/Adyen/adyen-web/pull/2901))

- Small optimisation to only call document.querySelector once, rather than three times ([#2895](https://github.com/Adyen/adyen-web/pull/2895))

- Added optional chaining operator to postMessage handler function. Fixes issue where 'get-process-message.handler.js' caused exceptions due to stray postMessages without properly formed events ([#2894](https://github.com/Adyen/adyen-web/pull/2894))

## 6.3.0

### Minor Changes

- Pay by Bank US now shows whitelabel branding ([#2861](https://github.com/Adyen/adyen-web/pull/2861))

### Patch Changes

- Reporting custom Click to Pay Visa timeouts to Visa SDK ([#2869](https://github.com/Adyen/adyen-web/pull/2869))

- Click to Pay - Fixed ENTER keypress behavior ([#2874](https://github.com/Adyen/adyen-web/pull/2874))

## 6.2.0

### Minor Changes

- Always make call to analytics setup endpoint ([#2838](https://github.com/Adyen/adyen-web/pull/2838))

### Patch Changes

- Fixes regression and allows Enter key to validate/submit ([#2837](https://github.com/Adyen/adyen-web/pull/2837))

- send browserInfo in setup call ([#2847](https://github.com/Adyen/adyen-web/pull/2847))

- Dropin: Filtering out payment method type before creating the payment method element ([#2852](https://github.com/Adyen/adyen-web/pull/2852))

- Fixing adyen.css file exposure for Webpack 4 projects ([#2855](https://github.com/Adyen/adyen-web/pull/2855))

- Change ApplePaySession type to optional in window interface ([#2836](https://github.com/Adyen/adyen-web/pull/2836))

- Fixing reliability Sonarcloud issues related to ApplePayService ([#2846](https://github.com/Adyen/adyen-web/pull/2846))

## 6.1.1

### Patch Changes

- Fixes Lithuanian postal code to support 4-5 digits and LT prefix ([#2822](https://github.com/Adyen/adyen-web/pull/2822))

- Improves acessibility removing region on payment method item and button loading state ([#2816](https://github.com/Adyen/adyen-web/pull/2816))

## 6.1.0

### Minor Changes

- Display ANCV ID while displaying used payment methods on Dropin ([#2808](https://github.com/Adyen/adyen-web/pull/2808))

### Patch Changes

- Adding missing currency information for Iceland and Bulgaria ([#2811](https://github.com/Adyen/adyen-web/pull/2811))

- Send certain analytic config data for the `Dropin`. Modify some analytic config data for the `Card`. ([#2794](https://github.com/Adyen/adyen-web/pull/2794))

- Fixes `props.holderName` not being used in stored cards as `paymetMethod.holderName`. ([#2813](https://github.com/Adyen/adyen-web/pull/2813))

## 6.0.3

### Patch Changes

- adds privacy link to Riverty ([#2785](https://github.com/Adyen/adyen-web/pull/2785))

## 6.0.2

### Patch Changes

- Fix TS error for UPI `formatProps` ([#2775](https://github.com/Adyen/adyen-web/pull/2775))

## 6.0.1

### Patch Changes

- PayPal - Fixed bug where payment wasnt being finalized once the PayPal lightbox closes ([#2771](https://github.com/Adyen/adyen-web/pull/2771))

## 6.0.0

## Breaking Changes

### General

- Drop-in/Components is no longer supported on Internet Explorer 11.
- If you integrate with npm, we've changed how you import Drop-in/Components to reduce the bundle size.
- If you integrate with embedded scripts, we changed how we expose the AdyenCheckout and Drop-in/Components on the window object.
- We've changed how you create an instance of Drop-in or Component.
- For the `onSubmit()` event handler, you now need to resolve/reject an actions object to continue or halt the payment flow.
- For the `onAdditionalDetails()` event handler, you now need to resolve/reject an actions object to continue or halt the payment flow.
- The `onPaymentCompleted()` event is no longer triggered for failed payments, instead the `onPaymentFailed()` event is triggered.
- The `showPayButton` parameter now defaults to true.
- The `onValid()` event is removed.
- The `setStatusAutomatically` prop is no longer supported. If a payment is successful or if it fails, the component is kept in loading state and merchant must handle it accordingly.
- We've changed how you style Drop-in/Components to give you more fine-grained control by using custom CSS properties. Update your CSS styles accordingly.
- The `countryCode` property is now mandatory. It must be set directly in the `AdyenCheckout` configuration object, or in the /sessions request.
- The `showFormInstruction` property is no longer supported.
- When instantiating `AdyenCheckout`, you can no longer set the configuration property `installmentOptions`. It must be set in the Card Component configuration instead.
- You can no longer set the configuration property `paymentMethodsConfiguration` when initializing `AdyenCheckout. Instead, set it in the Drop-in configuration.
- TypeScript types are now imported directly from the root of the package, for example: `import type { CardConfiguration } from '@adyen/adyen-web';`

### Payment method specific

#### Express payment methods

- For Google Pay express, the event handler `onPaymentDataChanged()` now works only when the Component configuration property `isExpress` is set to true.
- For Apple Pay express, the event handlers `onShippingContactSelected()` and `onShippingMethodSelected()` now work only when the Component configuration property `isExpress` is set to true.
- For Paypal Express, the `onShippingChange()` event handler is no longer supported. Migrate to the `onShippingAddressChange()` and `onShippingOptionsChange()` event handlers.
- The `onShopperDetails()` event for PayPal is renamed to `onAuthorized()` and it must be resolved or rejected to finalize the payment.
- For Google Pay, the `isAvailable()` method does not return a boolean flag anymore. Instead, the promise is resolved when the payment is available and rejected otherwise.

#### Card payment methods

- The Card Component configuration property `showBrandsUnderCardNumber` is no longer supported.
- The `challengeWindowSize` configuration parameter can no longer be set inside a `threeDS2` object within `paymentMethodsConfiguration`.
- The Custom Card Component is renamed from `securedfields` to `CustomCard` and created as: `new CustomCard()`

#### Other payment methods

- For PayPal, the `onCancel()` event handler is no longer supported. To detect when the PayPal lightbox is closed, listen to the `onError()` event with error type `CANCEL`.
- For Klarna, the `token` property is replaced with the `authorization_token` from the `/payments/details` request.
- For Adyen Giving, you now need to integrate with the Giving Campaign Manager Component.
- We no longer support the payment method QiwiWallet.

#### Partial payments

- The `onOrderCreated()` event is renamed to `onOrderUpdated()`.

## New

- `onPaymentMethodsRequest()` is a new event, which is triggered when a partial payment is made and the associated order isn't fully paid. Use the even handler to request payment methods for a new payment.
- `onPaymentFailed()` is a new event, which is triggered when a payment fails. Previously, this event was part of `onPaymentCompleted()`.
- You can now disable the final animation after a successful or failed payment in Drop-in, by setting `disableFinalAnimation` to true.
- Shoppers can now confirm the payment by pressing the Enter key. If the payment has a validation issue, an error is displayed in the Drop-in/Components interface.
- You can customize, or prevent, the Enter keypress behavior by implementing an `onEnterKeyPressed()` event handler on AdyenCheckout.
- We have added support for 6 more locales: Catalan (ca-ES), Icelandic (is-IS), Bulgarian (bg-BG), Estonian (et-EE), Latvian (lv-LV) and Lithuanian (lt-lT).
- We have added support for Apple Pay Order tracking.
- We have added support for tree shaking when integrating through npm.

## Changed

- `onPaymentCompleted()` now works for both Sessions and Advanced flow.
- We have replaced input field placeholder texts with permanently visible contextual elements to enhance the accessibility and UX. You can still apply and customize placeholders.
- For Google Pay and Apple Pay, the `onAuthorized()` event is now triggered before the `onSubmit()` event. The `onAuthorized()` event must be resolved in order to proceed with the payment flow.
- We have improved AVS checks for GooglePay and ApplePay by adding the billing address to `state.data` if available during payment method authorization.
- Drop-in no longer uses radio buttons by default.
- The WeChatPay timer now defaults to 30 minutes.

## Updating to this version

This release requires Checkout API v69 or later. We recommend using the latest Checkout API version.

To update from Drop-in/Components v5.x.x, follow the [migration guide](https://docs.adyen.com/online-payments/upgrade-your-integration/migrate-to-web-v6/).

---

## Previous Changelogs

### 5.x.x

See [5.x.x changelog](https://github.com/Adyen/adyen-web/blob/v5/packages/lib/CHANGELOG.md)
