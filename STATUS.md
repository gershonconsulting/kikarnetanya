# Status (2026-12-30)
Done: home page from the HomeExchange listing, inquiry form, friends booking area, admin. Tested locally with Wrangler.
Open:
- Photos: 3 bedrooms, bathrooms; a larger kitchen photo (current one is 600 px). Never commit unedited originals: they carry GPS data and family portraits
- Airbnb link: add the button (see the comment in the CTA section of public/index.html)
- Hosting: Pages project `kikarnetanya` runs at kikarnetanya.pages.dev with D1. The Cloudflare GitHub app still needs access to this repo, or pushes do not deploy
- Domain: Cloudflare zone and email DNS records are ready. Waiting for the nameserver change at Tierra.net, then attach kikarnetanya.com and www to Pages (they replace the two parked A records)
- Email: add the domain in Purelymail with 3 forwarders (contact@, olivier@, concierge@), verify it in Resend, set the RESEND_API_KEY secret
- Calendar: set CALENDAR_ICS_URL once a Netanya Google calendar exists; tag stays #AirBNB or #HX as for Pelican Bay
- Map embed not checked (Google Maps was unreachable from the build machine)
- Guest guide (/guide) and arrival page (/address): need arrival details
Gaps on the page are marked with the `ph` and `tbc` classes.
