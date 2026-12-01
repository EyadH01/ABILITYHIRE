from datetime import datetime, timezone

APPLICATION_STATUSES = ("submitted", "viewed", "shortlisted", "interview", "hired", "not_selected", "withdrawn")
PUBLISHER_STATUSES = ("viewed", "shortlisted", "interview", "hired", "not_selected")
FINAL_STATUSES = ("hired", "not_selected", "withdrawn")


class ApplicationNotFound(Exception):
    pass


class StatusNotAllowed(Exception):
    pass


def current_time():
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)


def read_status(cursor, seeker_id, job_id, publisher_id=None):
    query = (
        "SELECT a.status, j.PublisherID, j.jobtitle FROM applyto a JOIN job j ON j.JobID = a.jobid"
        " WHERE a.seekerid = %s AND a.jobid = %s"
    )
    parameters = [seeker_id, job_id]
    if publisher_id is not None:
        query += " AND j.PublisherID = %s"
        parameters.append(publisher_id)
    cursor.execute(query, parameters)
    row = cursor.fetchone()
    if row is None:
        raise ApplicationNotFound
    return {"status": row[0], "publisher_id": row[1], "job_title": row[2]}


def notify(cursor, sender_id, receiver_id, receiver_role, job_id, notification_type, message):
    cursor.execute(
        "INSERT INTO notifications (sender_id, receiver_id, receiver_role, job_id, message, status, type)"
        " VALUES (%s, %s, %s, %s, %s, 'unread', %s)",
        (sender_id, receiver_id, receiver_role, job_id, message, notification_type),
    )


def wants_notifications(cursor, user_id, role):
    column = {"seeker": "seeker_id", "publisher": "publisher_id"}[role]
    cursor.execute(f"SELECT notifications FROM user_settings WHERE {column} = %s", (user_id,))
    row = cursor.fetchone()
    return row is None or bool(row[0])


def save_status(cursor, seeker_id, job_id, old_status, new_status):
    cursor.execute(
        "UPDATE applyto SET status = %s, status_changed_at = %s WHERE seekerid = %s AND jobid = %s AND status = %s",
        (new_status, current_time(), seeker_id, job_id, old_status),
    )
    if cursor.rowcount < 1:
        raise StatusNotAllowed


def change_status_as_publisher(cursor, publisher_id, seeker_id, job_id, new_status):
    application = read_status(cursor, seeker_id, job_id, publisher_id)
    if new_status not in PUBLISHER_STATUSES or application["status"] in ("withdrawn", new_status):
        raise StatusNotAllowed
    save_status(cursor, seeker_id, job_id, application["status"], new_status)
    if wants_notifications(cursor, seeker_id, "seeker"):
        notify(
            cursor, publisher_id, seeker_id, "seeker", job_id, f"status_{new_status}",
            f"Your application for {application['job_title']}: {new_status.replace('_', ' ')}",
        )


def withdraw_application(cursor, seeker_id, job_id):
    application = read_status(cursor, seeker_id, job_id)
    if application["status"] in FINAL_STATUSES:
        raise StatusNotAllowed
    save_status(cursor, seeker_id, job_id, application["status"], "withdrawn")
    if wants_notifications(cursor, application["publisher_id"], "publisher"):
        notify(
            cursor, seeker_id, application["publisher_id"], "publisher", job_id, "withdrawn",
            f"An application was withdrawn: {application['job_title']}",
        )
