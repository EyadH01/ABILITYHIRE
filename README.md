# AbilityHire

Bilingual (English/Arabic) job platform that connects job seekers with disabilities to inclusive employers.

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)
![Last commit](https://img.shields.io/github/last-commit/EyadH01/ABILITYHIRE)

<!-- TODO: add screenshot of the home page and seeker dashboard -->

## Overview

Job seekers with disabilities often struggle to find employers that offer the accommodations they need, and most job boards are hard to use with assistive technology. AbilityHire gives seekers and employers (publishers) separate flows to post, search and apply for jobs, with an accessibility map of locations that suit different needs.

## Key features

- Two account types: job seeker and job publisher, each with a profile and dashboard
- Sign up, login, and password reset by OTP or emailed token
- Publishers post, edit and delete jobs; seekers search and apply
- Favorites list and in-app notifications with unread count
- Accessibility map (Google Maps) backed by an `accessible_locations` API
- Accessible places layer: restaurants, hotels, shops, clinics and rehabilitation centers with wheelchair-accessible entrances, restrooms, seating or parking (Google Places), plus ramps, elevators, accessible toilets, lowered kerbs and disabled parking (OpenStreetMap)
- English and Arabic UI with RTL support (Flask-Babel)
- Per-user settings and a training page for new users

## Tech stack

Python 3.11 · Flask 3.1 · Flask-Babel · Flask-MySQLdb · MySQL · Jinja2 · JavaScript · Google Maps · Gunicorn · Playwright (e2e test)

## Architecture

```mermaid
flowchart LR
    Browser -->|HTML forms / fetch| Flask
    subgraph Flask app
        auth[auth blueprint] 
        views[views blueprint]
    end
    Flask --> MySQL[(MySQL)]
    Browser -->|Maps JS| GoogleMaps[Google Maps]
    views -->|/api/accessible_locations| MySQL
```

## Getting started

**Prerequisites:** Python 3.11, MySQL 8 or MariaDB 10.11

```bash
git clone https://github.com/EyadH01/ABILITYHIRE.git
cd ABILITYHIRE
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # set SECRET_KEY and MySQL credentials
./scripts/setup_local_database.sh abilityhire -u root -p
python main.py                    # http://127.0.0.1:5000
```

`scripts/setup_local_database.sh` creates the database and imports every file in `Database/`, then applies `Database/migrations/`. It stops if the database already exists. Options after the database name go to the `mysql` client.

If `python main.py` reports a missing `libmysqlclient`, install `libmariadb-dev` (MariaDB) or `libmysqlclient-dev` (MySQL), then rebuild the driver: `pip install --force-reinstall --no-cache-dir --no-binary mysqlclient mysqlclient==2.2.7`.

| Variable | Description |
|---|---|
| `SECRET_KEY` | Flask session key |
| `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB` | Local MySQL connection |
| `DATABASE_URL` | Optional. Overrides the MySQL settings in production |
| `GOOGLE_MAPS_BROWSER_KEY` | Browser key for the Maps JavaScript API, restricted to your website addresses. Without it, the map pages show a message instead of the map |
| `GOOGLE_PLACES_API_KEY` | Optional. Server key for Places API (New). Without it, all categories come from OpenStreetMap |

**Existing database:** apply new files in `Database/migrations/` in order, once each, before starting the new version:

```bash
mysql -u root -p abilityhire < Database/migrations/001_accessible_locations_sources.sql
```

**Demo data:** the database starts without accounts and jobs. Add fake seekers and publishers (`demo.*@example.com`) and the jobs of those publishers, or remove them again:

```bash
python scripts/seed_demo_data.py      # prints the password of the new accounts
python scripts/remove_demo_data.py
```

**Existing passwords:** passwords are stored as hashes. Accounts created before this change are hashed the next time they log in. To hash all of them now, back up the database and run the script once:

```bash
python scripts/hash_existing_passwords.py --dry-run   # only counts them
python scripts/hash_existing_passwords.py
```

**Accessible places:** load them from OpenStreetMap for Amman, Irbid, Zarqa, Madaba, Ma'an and Jerash. Each run adds new places and updates changed ones. It never deletes places or changes hand-added rows.

```bash
python scripts/sync_accessible_places.py                                   # all cities and categories
python scripts/sync_accessible_places.py --cities Irbid --categories hotels --dry-run
```

To run it every Sunday at 03:00, add this line with `crontab -e` (change the path):

```cron
0 3 * * 0 cd /path/to/ABILITYHIRE && .venv/bin/python scripts/sync_accessible_places.py >> sync_accessible_places.log 2>&1
```

**Password reset codes:** codes are sent by email (`GMAIL_USERNAME`, `GMAIL_PASSWORD`). SMS sending is not set up: people who enter a phone number are asked to use their email address. With `FLASK_DEBUG=1` the server log says `SMS sending is not set up`. Codes are never written to the log.

**Production:** `gunicorn wsgi:app` (see `Procfile`).

**Unit tests:**

```bash
pip install -r requirements-dev.txt
python -m pytest tests/unit
```

## Main routes

| Route | Method | Purpose |
|---|---|---|
| `/signup`, `/login`, `/logout` | GET, POST | Authentication |
| `/forgot-password`, `/verify`, `/reset-password-otp` | GET, POST | Password reset by OTP |
| `/seekerdashboard`, `/publisherdashboard` | GET | Dashboards per role |
| `/searchjob` | GET | Search jobs |
| `/postjobs`, `/edit_job/<id>`, `/delete_job` | GET, POST | Manage job posts |
| `/apply_job` | POST | Apply to a job |
| `/add_favorite`, `/remove_favorite`, `/favorites` | POST, GET | Favorites |
| `/notifications`, `/notifications/count` | GET | Notifications |
| `/api/accessible_locations` | GET, POST, PUT, DELETE | Accessibility map data. Reading is public; changes need sign-in (401, or 403 without a seeker or publisher role). Without filters GET returns the hand-added centers. Filters: `city`, `category`, `disability` (`mobility`, `visual`, `hearing`, `cognitive`), and `north`, `south`, `east`, `west` together |
| `/api/accessible_places?category=&lat=&lng=&radius=&lang=` | GET | Accessible places near a point. `category`: `restaurants`, `hotels`, `shops`, `clinics`, `rehabilitation_centers`, `street_features`. `radius` up to 5000 m |
| `/api/get_user_role` | GET | Role of the signed-in user, or `null` |
| `/help` | GET | Help page |
| `/update_settings` | POST | Save font size and notification settings |
| `/api/cities` | GET | City list |
| `/health` | GET | Health check |

## Project structure

```
website/
  __init__.py     app factory, DB and Babel setup
  auth.py         sign up, login, password reset
  views.py        dashboards, jobs, favorites, notifications, APIs
  templates/      Jinja2 pages
  static/         CSS, JS, images
accessibility_map/  standalone map page
Database/           MySQL table dumps
scripts/            local database setup
tests/              Playwright e2e test, unit tests in tests/unit
```

## Roadmap

<!-- TODO: planned features -->

## License

MIT. See [LICENSE](LICENSE).

## Author

[Eyad Harb](https://github.com/EyadH01)
