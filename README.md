# TripSift phone dashboard

One shared static dashboard; each driver connects their own private Google Apps Script web app URL and read-only View token. Credentials and saved figures stay in that browser or installed web app. No shared driver database, no GitHub account for testers. Change dashboard connection removes the previous credentials and cache.

Older installations using a token alone migrate to their original endpoint. New installations start with a blank URL and never default to the original driver's sheet. The dashboard does not write to a driver's sheet.

Source lives in the private Dashledger repo (app/).
