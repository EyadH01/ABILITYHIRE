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
- [ ] Seeker table first, then publisher table
- [ ] Seeker goes to `/seekerdashboard`, publisher to `/publisherdashboard`
- [ ] "Invalid email or password." without saying which one is wrong
- [ ] Plain text passwords are replaced with a hash
- [ ] `/logout` clears the session and returns to sign in

### Sign up `/signup`, `/seekerinfo`, `/publisherinfo`
Logged out, two steps.
- [ ] First name, last name, email, password, repeated password, role (seeker or publisher)
- [ ] Password: 8 characters or more, upper case, lower case, number, special character
- [ ] Passwords must match; email must be unused in both tables
- [ ] Step two: phone, address, city, country, gender; seekers add disability type (visual, hearing, mobility, cognitive, other) and a document (jpg, jpeg, png, pdf), both required
- [ ] Phone number must be unused in both tables; the message is in English and Arabic and the form stays filled
- [ ] Step one expires after one hour or 10 rejected attempts
- [ ] Signed in and sent to the dashboard afterwards

### Reset password `/forgot-password`, `/verify`, `/reset-password-otp`
- [ ] Email or phone number; message when it is not found
- [ ] Six digit code, 5 minutes, 5 attempts, 5 requests an hour
- [ ] New password twice with the same rules
- [ ] Verified code works for 15 minutes, only in the same session, and once

### Reset by link `/forget_password`, `/reset_password/<token>`
- [ ] Email link valid for one hour; invalid and expired messages

### Seeker dashboard `/seekerdashboard`
Signed in.
- [ ] Greeting with the first name, number of applications
- [ ] Up to three open jobs in the seeker's city, newest first
- [ ] Apply, add to and remove from favorites
- [ ] Applied jobs, newest first: title, city, salary, date, status, disability type
- [ ] Empty messages for both lists

### Publisher dashboard `/publisherdashboard`
Publishers.
- [ ] Number of jobs, open jobs and applications, each opening its details
- [ ] Jobs table, open jobs list, applications table, five most recent applicants
- [ ] Favorites

### Search jobs `/searchjob`
Signed in.
- [ ] Keywords in title or description, city, disability type (35 values), minimum salary; filters in the URL
- [ ] Open jobs only
- [ ] "Please enter a valid salary number" and the filter is ignored
- [ ] Apply; "You have already applied to this job"
- [ ] Empty message

### Job details (new)
- [ ] Every field of a job, apply, favorite

### Post jobs `/postjobs`, edit `/edit_job/<id>`, delete `/delete_job`
Publishers, own jobs only.
- [ ] Title, description, city, salary (whole number, 0 to 1,000,000), status (Open, Closed), disability type; all required
- [ ] Posted jobs with edit, delete and favorite
- [ ] Edit shows the posting date read-only; a salary of 500.00 is shown as 500
- [ ] "Job not found or you don't have permission" for the jobs of others

### Favorites `/favorites`
Signed in, per role.
- [ ] Newest first; title, city, salary, date, status, disability type; remove; empty message

### Notifications `/notifications`
Signed in, by user and role.
- [ ] Latest 50: message, job, date, sender; mark all as read; empty message
- [ ] Publishers are notified of applications unless they turned notifications off

### Profile `/profile`, `/editprofile`, `/publisherprofile`, `/editpublisherprofile`
- [ ] Seeker: name, email, phone, gender, city, document, completion percentage; edit all of them
- [ ] Publisher: name, email, phone, address, city, country, gender, disability type; completion percentage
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
