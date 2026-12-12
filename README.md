# Vroom Vroom – EV Charging Station Locator and Booking System

Vroom Vroom is a web application for finding EV charging stations, reserving a charger, checking in, charging and paying,
with an admin side for managing stations, chargers, users and reports. It was built by the Vroom Vroom team for
CS1350 Software Engineering 1 (IMSIU) as the first release of the ChargeSpot project.

## How to run

The release is a static website, so no installation is needed.

1. Download or clone the repository.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
   Running it from a local web server also works, for example `python -m http.server` in the project folder, then open http://localhost:8000.
3. An internet connection is needed for the map (Leaflet / OpenStreetMap) and the Arabic font.

All data is stored in the browser's Local Storage, so each browser keeps its own users, reservations and history.
To start again from the sample data, clear the site data in the browser.

## Demo accounts

| Role   | Email           | Password     |
|--------|-----------------|--------------|
| Admin  | admin@gmail.com | DemoAdmin123 |
| Driver | Register a new account from the Register page |

Payment cards are simulated: only fictional card numbers of the form `0000 0000 0000 XXXX` are accepted,
and a card ending in `0000` always fails, to demonstrate a declined payment.

## Main features

- Driver: register, log in and out, reset password, manage profile, save vehicles and payment cards,
  search and filter stations on a map, reserve a charger, modify or cancel a reservation, automatic cancellation of
  no-shows after 10 minutes, check in, follow the charging session, pay, receipt, charging history.
- Admin: dashboard with summary statistics, analytics, flagged chargers, usage / revenue / utilization reports with CSV
  export, station, charger and user management (suspend / restore).
- Simulated IoT sensors that update charger status, English / Arabic interface.

## Project structure

- `*.html` – one page per screen (driver pages and `Admin*.html` pages)
- `css/` – styles
- `js/` – page scripts; `data.js` holds the shared data layer, `admin-guard.js` protects the admin pages
- `assests/` – images and icons
