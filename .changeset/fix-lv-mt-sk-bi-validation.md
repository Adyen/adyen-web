---
'@adyen/adyen-web': patch
---

Fixed: Postal code validation now accepts the formats advertised for Latvia (without the `LV-` prefix), Malta (`AA99`, `AAA99`, `AA9999`, `AAA9999`, optionally with a space) and Slovakia (optionally with a space), and IBAN validation uses the 27-character length for Burundi.
