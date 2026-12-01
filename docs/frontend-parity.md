# Front-end parity checklist

What the Jinja pages do today, and what each new page must keep. A page switches to the new front end only when every item of it is ticked.

## Baseline (main at `fe79ce7`, made-up data)

axe-core (WCAG 2.0 to 2.2 A/AA and best practices) ran on 30 page and role combinations, in English and Arabic, light and dark: 120 states.

| Impact | Nodes |
|---|---|
| Critical | 72 |
| Serious | 507 |
| Moderate | 1172 |
| Minor | 16 |

Nodes by rule: region 1052, color-contrast 507, landmark-one-main 80, label 60, page-has-heading-one 28, empty-heading 16, heading-order 12, button-name 12.

Lighthouse 12, mobile, English, light, development server:

| Page | Role | Performance | Accessibility | Best practices |
|---|---|---|---|---|
| `/` | logged out | 71 | 100 | 96 |
| `/login` | logged out | 76 | 95 | 100 |
| `/signup` | logged out | 77 | 95 | 100 |
| `/forgot-password` | logged out | 100 | 92 | 100 |
| `/verify` | logged out | 100 | 91 | 100 |
| `/about` | logged out | 58 | 98 | 96 |
| `/help` | logged out | 100 | 100 | 96 |
| `/accessibility_map_v2` | logged out | 73 | 100 | 93 |
| `/seekerdashboard` | seeker | 100 | 88 | 89 |
| `/searchjob` | seeker | 80 | 93 | 100 |
| `/favorites` | seeker | 72 | 100 | 86 |
| `/notifications` | seeker | 75 | 100 | 96 |
| `/profile` | seeker | 80 | 100 | 100 |
| `/setting` | seeker | 80 | 100 | 100 |
| `/publisherdashboard` | publisher | 76 | 95 | 89 |
| `/postjobs` | publisher | 79 | 95 | 89 |
| `/edit_job/<id>` | publisher | 76 | 95 | 89 |
| `/publisherprofile` | publisher | 76 | 95 | 89 |

Known defects of the old pages that are not carried over: `<html lang>` never changes; the page is wider than the screen at 375 px on `/`, `/forget_password`, `/about`, `/accessibility_map`, both dashboards, `/searchjob`, `/favorites`, `/notifications`, `/profile`, `/postjobs` and `/publisherprofile`; script errors on `/`, `/about`, `/accessibility_map`, `/favorites`, `/notifications`, `/postjobs`, `/editprofile` and `/forget_password`; `/favorites` and `/notifications` show the home page content under the list; most labels on the form pages are not connected to their fields; many strings have no Arabic version.

## Shared behaviour

- [ ] English and Arabic; the choice is kept in `localStorage.abilityHireLang`; `?lang=` overrides it
- [ ] Light and dark; the choice is kept in `localStorage.abilityHireMode`; `?mode=` overrides it
- [ ] Font size of signed-in users from `user_settings.font_size` (16px, 18px, 20px)
- [ ] Unread notification count, refreshed every 30 seconds
- [ ] Help panel with four tips and a link to the about page
- [ ] Voice navigation in English and Arabic: home, login, sign up, forgot password, search job, dashboard (by role), user training, about, help, profile, settings, post job, logout, help me
- [ ] Quote ticker with a different set of quotes per page
- [ ] Messages: success, info, warning, danger
- [ ] Session lasts one hour

## API used by the pages

| Endpoint | Methods | Access | Keep |
|---|---|---|---|
| `/api/cities` | GET | public | city list |
| `/api/get_user_role` | GET | public | role or null |
| `/api/accessible_locations` | GET | public | filters `city`, `category`, `disability`, bounds; 400 on invalid values |
| `/api/accessible_locations` | POST, PUT, DELETE | seeker, publisher | 401, 403, 400 on missing fields |
| `/api/accessible_places` | GET | public | `category`, `lat`, `lng`, `radius` up to 5000, `lang`; 400, 502 |
| `/notifications/count` | GET | public | 0 when signed out |
| `/notifications/mark_all_read` | POST | signed in | 401 |
| `/health` | GET | public | `{"status": "ok"}` |

## Pages

### Home `/`
Everyone. No data.
- [ ] Welcome title and text, image, quotes
- [ ] Links: about, sign in, sign up, forgot password, favorites, map, notifications

### Sign in `/login`
Logged out. Email and password.
- [x] Seeker table first, then publisher table
- [x] Seeker goes to `/seekerdashboard`, publisher to `/publisherdashboard`
- [x] "Invalid email or password." without saying which one is wrong
- [x] Plain text passwords are replaced with a hash
- [x] `/logout` clears the session and returns to sign in

### Sign up `/signup`, `/seekerinfo`, `/publisherinfo`
Logged out, two steps.
- [x] First name, last name, email, password, repeated password, role (seeker or publisher)
- [x] Password: 8 characters or more, upper case, lower case, number, special character
- [x] Passwords must match; email must be unused in both tables
- [x] Step two: phone, address, city, country, gender; seekers add their accessibility needs (`disability_type`: visual, hearing, mobility, cognitive, other) and a document (jpg, jpeg, png, pdf), both required
- [x] Phone number must be unused in both tables; the message is in English and Arabic and the form stays filled
- [x] Step one expires after one hour or 10 rejected attempts
- [x] Signed in and sent to the dashboard afterwards

### Reset password `/forgot-password`, `/verify`, `/reset-password-otp`
- [x] Email or phone number; message when it is not found
- [x] Six digit code, 5 minutes, 5 attempts, 5 requests an hour
- [x] New password twice with the same rules
- [x] Verified code works for 15 minutes, only in the same session, and once

### Reset by link `/forget_password`, `/reset_password/<token>`
- [x] Email link valid for one hour; invalid and expired messages

### Seeker dashboard `/seekerdashboard`
Signed in.
- [ ] Greeting with the first name, number of applications
- [ ] Up to three open jobs in the seeker's city, newest first
- [ ] Apply, add to and remove from favorites
- [ ] Applied jobs, newest first: title, city, salary, date, status, accessibility needs
- [ ] Empty messages for both lists

### Publisher dashboard `/publisherdashboard`
Publishers.
- [ ] Number of jobs, open jobs and applications, each opening its details
- [ ] Jobs table, open jobs list, applications table, five most recent applicants
- [ ] Favorites

### Search jobs `/searchjob`
Signed in.
- [ ] Keywords in title or description, city, accessibility needs (35 values), minimum salary; filters in the URL
- [ ] Open jobs only
- [ ] "Please enter a valid salary number" and the filter is ignored
- [ ] Apply; "You have already applied to this job"
- [ ] Empty message

### Job details (new)
- [ ] Every field of a job, apply, favorite

### Post jobs `/postjobs`, edit `/edit_job/<id>`, delete `/delete_job`
Publishers, own jobs only.
- [ ] Title, description, city, salary (whole number, 0 to 1,000,000), status (Open, Closed), accessibility needs; all required
- [ ] Posted jobs with edit, delete and favorite
- [ ] Edit shows the posting date read-only; a salary of 500.00 is shown as 500
- [ ] "Job not found or you don't have permission" for the jobs of others

### Favorites `/favorites`
Signed in, per role.
- [ ] Newest first; title, city, salary, date, status, accessibility needs; remove; empty message

### Notifications `/notifications`
Signed in, by user and role.
- [ ] Latest 50: message, job, date, sender; mark all as read; empty message
- [ ] Publishers are notified of applications unless they turned notifications off

### Profile `/profile`, `/editprofile`, `/publisherprofile`, `/editpublisherprofile`
- [ ] Seeker: name, email, phone, gender, city, document, completion percentage; edit all of them
- [ ] Publisher: name, email, phone, address, city, country, gender, accessibility needs; completion percentage
- [ ] Requirements list

### Settings `/setting`
Signed in.
- [ ] Font size, notifications on or off; "Settings saved successfully!"

### About `/about`
- [ ] Five paragraphs, contact phone `0789293061`

### Map `/accessibility_map`, `/accessibility_map_v2`
Everyone.
- [ ] Hand-added centers: name, types, phone, hours, address
- [ ] Filter by disability (mobility, visual, hearing, cognitive)
- [ ] Six cities: Amman, Irbid, Zarqa, Madaba, Ma'an, Jerash
- [ ] Six categories: restaurants, hotels, shops, hospitals and clinics, rehabilitation centers, street features
- [ ] Place details: category, accessibility features, address, phone, directions
- [ ] Number of places shown, nearest center, places near the user, loading errors
- [ ] OpenStreetMap credit
- [ ] v1: route to a place, list of places, places near a point from the live API

### Help `/help`, training `/user_training`
- [ ] Voice navigation, password, training, accessibility and contact sections
- [ ] Training topics; training needs sign-in

### Errors
- [ ] 404 and 500 pages (none today)

## New for every page

- [ ] Works at 360 px without sideways scrolling
- [ ] Only uses the JSON API
- [ ] Opens from its own URL
- [ ] Touch targets of 48 × 48 px on mobile

## Accessible places near each job (new)

Back end
- [ ] Migration: nullable `workplace_address`, `workplace_latitude`, `workplace_longitude`, `workplace_location_source` (`pin`, `address`, `city_centre`) on `job`; existing rows are not changed
- [ ] Address search with Nominatim: one request per second, clear User-Agent, cached results
- [ ] `GET /api/jobs/<id>/nearby_accessibility`: `radius` (2000 by default, 5000 at most), `categories`; 400, 404, same visibility as the job
- [ ] Stored places first, live service for missing categories; bounding box in SQL, Haversine distance, sorted by distance
- [ ] Cached per job and refreshed when the location changes
- [ ] Hospitals and clinics can be told apart (they share one stored category today)
- [ ] A place without confirmed wheelchair access says so
- [ ] Tests: distance, sorting, city-centre fallback, empty categories, radius limits, cache refresh

Post and edit job
- [ ] Location from an address, a point on a map, or "use my current location", all usable with keyboard and screen reader
- [ ] City centre when nothing is given, marked as approximate
- [ ] Confirmation shows the accessibility summary and a hint to add details

Job details, search, dashboards
- [ ] Section `#accessibility`: summary, nearest place per category, show more, list first, optional lazy map, approximate note, link to the map with the same filters
- [ ] Search filter: near a rehabilitation center or hospital within X km
- [ ] Summary chip on job cards, seeker dashboard and saved jobs
- [ ] Offline from the last loaded data; English and Arabic; 360 px; 48 px targets

## Color-blind safety (new)

- [x] Categorical palette based on Okabe-Ito in every theme, documented with its values
- [ ] Every category has an icon, a shape and a label in markers, legends and lists
- [ ] Markers have an outline that works on light and dark tiles; selection changes size and outline
- [ ] Charts and progress have patterns or direct labels
- [ ] Links in text are underlined; focus and errors use shape and text
- [x] Test: protanopia, deuteranopia and tritanopia on every pair, with a documented threshold
- [x] Test: every legend and marker has an icon, a shape and a label
- [ ] Categories stay distinct with each color filter of the accessibility panel

## Connections (new)

- [ ] One navigation config for header, tab bar and footer
- [ ] Job to nearby places to map; map place to jobs near it
- [ ] Home to featured jobs, cities, map, help
- [ ] Dashboards to applications, saved jobs, posted jobs, applicants, notifications, settings
- [ ] Notification to its job or application
- [ ] Help guide to its screen, and screen to its guide
- [ ] Breadcrumbs on deep pages; back button works; sign-in returns to the page people came from
- [ ] Every empty, error and 404 state offers a next step
- [ ] Link check as seeker and publisher: every route and internal link, no 4xx, 5xx or console errors

## Signed-in shell (new)

- [ ] One header, sidebar on desktop and bottom tabs on phones for both roles, from one navigation config
- [ ] Seeker: dashboard, find jobs, my applications, saved jobs, map, assistant, notifications, profile and settings
- [ ] Publisher: dashboard, post a job, my jobs, applicants, map, assistant, notifications, profile and settings
- [ ] Old URLs lead to the new pages; old pages stay under `/legacy`
- [ ] Test: no link in either navigation shows the old layout

## Voice navigation (new, before Phase 4)

- [ ] One button on every page and Alt+V; stays on until stopped, 60 seconds of silence stop it
- [ ] Listening state, caption, short reply; captions instead of speech for screen readers
- [ ] Command registry from the navigation config, page commands, common commands, "what can I say?"
- [ ] Guided form filling, spoken numbers, dates, emails and phone numbers, confirmation before every change
- [ ] Passwords and codes are never spoken
- [ ] Jobs, publisher, map and settings actions; questions go to the assistant
- [ ] Text command box without speech recognition; one-time privacy note
- [ ] Tests: ten phrasings per command and language, every route and every field reachable, Playwright flows
- [ ] Help guide and instructions in `CLAUDE.md`

## About page (new)

- [ ] Eleven sections in English and Arabic, only true statements, live place counts
- [ ] `/accessibility-statement`
- [ ] Contact form: `contact_messages` table, rate limit, honeypot, admin list
- [ ] Phone only as call and WhatsApp links, after the form
- [ ] Title, description, Open Graph and JSON-LD
- [ ] Voice: open about, call us, email us, send a message
