---
'@adyen/adyen-web': patch
---

Fixed: When the gift card balance does not cover the amount and neither `onOrderRequest` nor a session is set, the Giftcard component now reports an `IMPLEMENTATION_ERROR` instead of a `TypeError`.
