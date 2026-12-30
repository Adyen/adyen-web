---
'@adyen/adyen-web': patch
---

Improved: With the sessions flow and `locale` set, the translations are requested in parallel with the session setup, so the checkout is ready one network round trip sooner.
