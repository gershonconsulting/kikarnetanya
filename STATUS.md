# Status (2026-12-31)
Done: home page from the HomeExchange listing, inquiry form, friends booking area, admin. Tested locally with Wrangler.
Open:
- Photos: 3 bedrooms, bathrooms; a larger kitchen photo (current one is 600 px). Never commit unedited originals: they carry GPS data and family portraits
- Airbnb: button added at Olivier's request (airbnb.com/h/kikarnetanyabeach); it works for guests only while the listing is listed
- Airbnb calendar: code ready both ways. Set the AIRBNB_ICS_URL secret, then add the address shown on /friends/admin in Airbnb
- Hosting: live at https://kikarnetanya.com and www (Pages project `kikarnetanya`, D1). The Cloudflare GitHub app still needs access to this repo, or pushes do not deploy
- Email: contact@, olivier@, concierge@, support@ (receives the inquiry form) forward through Purelymail; Resend domain verified. RESEND_API_KEY secret set in Cloudflare; test an inquiry and a booking email
- Calendar: set CALENDAR_ICS_URL once a Netanya Google calendar exists; tag stays #AirBNB or #HX as for Pelican Bay
- Guest guide (/guide) and arrival page (/address): need arrival details
Gaps on the page are marked with the `ph` and `tbc` classes.
