from math import ceil

from .applications import APPLICATION_STATUSES, FINAL_STATUSES
from .job_records import (
    PAGE_SIZE,
    SELECT_JOB_COLUMNS,
    applied_job_ids,
    job_from_row,
    parse_whole_number,
    saved_job_ids,
)
from .jordan_locations import cities_in_the_same_place, load_locations

APPLICATIONS_PER_PAGE = 10
IN_PROGRESS = "in_progress"
IN_PROGRESS_STATUSES = tuple(status for status in APPLICATION_STATUSES if status not in FINAL_STATUSES)


def marks(values):
    return ", ".join(["%s"] * len(values))


def count(cursor, query, parameters):
    cursor.execute(f"SELECT COUNT(*) FROM {query}", parameters)
    return cursor.fetchone()[0]


def page_position(requested_page, total, page_size):
    pages = max(ceil(total / page_size), 1)
    page = min(max(parse_whole_number(requested_page) or 1, 1), pages)
    return {"total": total, "page": page, "pages": pages}


def application_from_row(row):
    job_id, applied_on, status, publisher_id, title, city, salary, currency, job_status = row
    job = None
    if publisher_id is not None:
        job = {"title": title, "city": city, "salary": float(salary), "currency": currency, "status": job_status}
    return {"job_id": job_id, "applied_on": applied_on.isoformat(), "status": status, "job": job}


def application_rows(cursor, where, parameters, limit, offset=0):
    cursor.execute(
        "SELECT a.jobid, a.applytoDate, a.status, p.PublisherID, j.jobtitle, j.City, j.Salary, j.currency, j.Status"
        " FROM applyto a LEFT JOIN job j ON j.JobID = a.jobid"
        f" LEFT JOIN jobpublisher p ON p.PublisherID = j.PublisherID WHERE {where}"
        " ORDER BY a.applytoDate DESC, a.jobid DESC LIMIT %s OFFSET %s",
        [*parameters, limit, offset],
    )
    return [application_from_row(row) for row in cursor.fetchall()]


def application_conditions(seeker_id, status):
    if status == IN_PROGRESS:
        statuses = IN_PROGRESS_STATUSES
    elif status in APPLICATION_STATUSES:
        statuses = (status,)
    else:
        return "a.seekerid = %s", [seeker_id]
    return f"a.seekerid = %s AND a.status IN ({marks(statuses)})", [seeker_id, *statuses]


def count_applications(cursor, seeker_id, status=None):
    where, parameters = application_conditions(seeker_id, status)
    return count(cursor, f"applyto a WHERE {where}", parameters)


def list_applications(cursor, seeker_id, status, requested_page):
    total = count_applications(cursor, seeker_id, status)
    position = page_position(requested_page, total, APPLICATIONS_PER_PAGE)
    where, parameters = application_conditions(seeker_id, status)
    offset = (position["page"] - 1) * APPLICATIONS_PER_PAGE
    applications = application_rows(cursor, where, parameters, APPLICATIONS_PER_PAGE, offset)
    return {"applications": applications, **position}


def latest_applications(cursor, seeker_id, limit):
    where, parameters = application_conditions(seeker_id, None)
    return application_rows(cursor, where, parameters, limit)


def count_saved_jobs(cursor, user):
    return count(
        cursor,
        "favorites f JOIN job j ON j.JobID = f.job_id WHERE f.user_id = %s AND f.role = %s",
        (user["id"], user["role"]),
    )


def list_saved_jobs(cursor, user, requested_page):
    position = page_position(requested_page, count_saved_jobs(cursor, user), PAGE_SIZE)
    cursor.execute(
        f"SELECT {SELECT_JOB_COLUMNS} FROM favorites f JOIN job j ON j.JobID = f.job_id"
        " WHERE f.user_id = %s AND f.role = %s ORDER BY f.created_at DESC, f.id DESC LIMIT %s OFFSET %s",
        (user["id"], user["role"], PAGE_SIZE, (position["page"] - 1) * PAGE_SIZE),
    )
    rows = cursor.fetchall()
    saved, applied = saved_job_ids(cursor, user), applied_job_ids(cursor, user)
    return {"jobs": [job_from_row(row, saved, applied) for row in rows], **position}


def count_unread_notifications(cursor, user):
    return count(
        cursor,
        "notifications WHERE receiver_id = %s AND receiver_role = %s AND status = 'unread'",
        (user["id"], user["role"]),
    )


def city_of_seeker(cursor, seeker_id):
    cursor.execute("SELECT city FROM jobseeker WHERE seekerID = %s", (seeker_id,))
    row = cursor.fetchone()
    return ((row and row[0]) or "").strip() or None


def recommended_jobs(cursor, user, limit):
    city = city_of_seeker(cursor, user["id"])
    if city is None:
        return {"jobs": [], "city": None}
    locations = load_locations(cursor)
    cursor.execute("SELECT DISTINCT City FROM job WHERE Status = 'Open'")
    cities = cities_in_the_same_place(locations, city, [row[0] for row in cursor.fetchall()])
    if not cities:
        return {"jobs": [], "city": city}
    cursor.execute(
        f"SELECT {SELECT_JOB_COLUMNS} FROM job j WHERE j.Status = 'Open' AND j.City IN ({marks(cities)})"
        " ORDER BY j.PostingDate DESC, j.JobID DESC LIMIT %s",
        [*cities, limit],
    )
    rows = cursor.fetchall()
    saved, applied = saved_job_ids(cursor, user), applied_job_ids(cursor, user)
    return {"jobs": [job_from_row(row, saved, applied) for row in rows], "city": city}
