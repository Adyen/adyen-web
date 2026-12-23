---
'@adyen/adyen-web': patch
---

Fixed: Redirect buttons for issuer list payment methods without issuers, Blik and Pay by Bank US now fall back to the payment method name or type instead of showing "undefined" when no name is configured.
