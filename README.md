# Receipt Scanner

A web app that turns a photo or PDF of a receipt into structured, editable data. A React frontend talks to a Laravel 12 REST API, and a background job sends each receipt to Google's Gemini API, which returns JSON. The user reviews, corrects and confirms the result, then can search receipts and see spending charts.

## Features

- Sign up and log in, with e-mail verification required before use
- Upload a JPG, PNG or PDF (max 5 MB), or take a photo on a phone
- AI extraction of store, date and time, items (quantity, price, discount), subtotal, discounts, tax, service charge, tip, fees, total, payment method and change
- Review screen showing the original image next to the extracted data, with a warning when amounts do not add up
- Receipt grid with images, search by store, item and total range, and monthly and per-store spending charts
- Seed data with demo receipts

## Stack

| Layer | Technology |
| --- | --- |
| Backend | PHP 8.4, Laravel 12, Sanctum |
| Frontend | React 19, Vite 7, React Router |
| Database | MySQL 8.4 |
| Queue | Laravel database queue |
| AI | Gemini API (free tier) |
| PDF conversion | poppler-utils and ImageMagick |
| Dev mail | Mailpit |
| DB admin (dev) | phpMyAdmin |

## Repository layout

```
api/       Laravel API
web/       React frontend
nix/       Nix dev shell (PHP, Composer, Node, MySQL, Mailpit, poppler, ImageMagick)
dev-db.sh  starts a local MySQL on port 3307
dev-pma.sh downloads and runs phpMyAdmin
```

## Getting started

You need a [Gemini API key](https://aistudio.google.com/apikey) (free, no billing account).

### With Nix

Everything below runs inside the dev shell:

```bash
nix develop ./nix
```

### Without Nix

Install PHP 8.2 or newer with Composer, Node.js 20 or newer, MySQL, poppler-utils, ImageMagick and Mailpit, then adjust the database settings in `api/.env`.

### Setup

```bash
./dev-db.sh                     # terminal 1: database (leave running)

cd api                          # terminal 2
composer install
cp .env.example .env
php artisan key:generate
# edit .env and set GEMINI_API_KEY
php artisan migrate --seed
php artisan serve               # API on http://127.0.0.1:8000
```

Start the remaining three in their own terminals, each inside `nix develop ./nix`:

```bash
cd api && php artisan queue:work   # processes the scans
mailpit                            # catches e-mails at http://localhost:8025
./dev-pma.sh                       # optional: phpMyAdmin on http://localhost:8080 (receipts / secret)
cd web && npm install && npm run dev   # app on http://localhost:5173
```

Open http://localhost:5173. The seeded demo account is `demo@example.com` / `password`. New accounts must click the verification link, which appears in Mailpit.

To test on a phone on the same network, run `npm run dev -- --host` and open `http://<your-computer-ip>:5173`.

## Configuration

Set in `api/.env`:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Your Gemini key. Never commit it. |
| `GEMINI_MODEL` | Model name. Change it if a model is overloaded or retired. |
| `DB_*` | Database connection (defaults match `dev-db.sh`) |
| `MAIL_*` | SMTP server (defaults match Mailpit) |
| `FRONTEND_URL` | Where the e-mail verification link redirects |

## How a scan works

1. The client uploads the file. A PDF is converted to one image (first 3 pages).
2. The API stores the image privately and creates a receipt with status `pending`.
3. A queued job sends the image and a JSON schema to Gemini, validates the answer and saves it (`ready`), or marks the receipt `failed` after 3 attempts.
4. The frontend polls until the scan finishes. The user corrects the data and confirms it (`confirmed`).

## API

All routes are under `/api` and need a Sanctum bearer token, except register, login and the e-mail verification link. Receipt routes also need a verified e-mail.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/register`, `/login`, `/logout` | Authentication |
| GET | `/user` | Account and verification state |
| POST | `/email/resend` | Resend the verification e-mail |
| GET | `/receipts` | List, with `q`, `item`, `min`, `max` filters |
| POST | `/receipts` | Upload (field `image`) |
| GET | `/receipts/{id}` | One receipt with items |
| GET | `/receipts/{id}/image` | Original image |
| PUT | `/receipts/{id}` | Save corrections and confirm |
| POST | `/receipts/{id}/retry` | Retry a failed scan |
| DELETE | `/receipts/{id}` | Delete receipt and image |
| GET | `/stats` | Spending per month and per store |

## Notes and limitations

- The Gemini free tier has quotas and can be slow or return 503 errors. Google may use data sent on the free tier to improve its products, so do not upload receipts with personal information.
- The auth token is stored in `localStorage`.
- There are no automated tests yet.
- The setup targets local development, not production.
