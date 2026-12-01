from .jordan_locations import load_locations, names_to_search

JOB_TYPES = ("full_time", "part_time", "remote", "hybrid", "internship", "contract")
ACCOMMODATION_TAGS = (
    "wheelchair_access",
    "screen_reader_friendly_tools",
    "sign_language_support",
    "flexible_hours",
    "remote_option",
    "accessible_transport",
    "quiet_workspace",
    "assistive_technology_provided",
    "accessible_restroom",
)
JOB_COLUMNS = (
    "JobID",
    "jobtitle",
    "jobdescription",
    "City",
    "Salary",
    "PostingDate",
    "Status",
    "disability_type",
    "job_type",
    "accommodation_tags",
    "currency",
)
SELECT_JOB_COLUMNS = ", ".join(f"j.{column}" for column in JOB_COLUMNS)
PAGE_SIZE = 12


def encode_tags(tags):
    return f",{','.join(tags)}," if tags else None


def decode_tags(stored):
    return [tag for tag in (stored or "").split(",") if tag]


def job_from_row(row, saved_ids=frozenset(), applied_ids=frozenset()):
    values = dict(zip(JOB_COLUMNS, row))
    return {
        "id": values["JobID"],
        "title": values["jobtitle"],
        "description": values["jobdescription"],
        "city": values["City"],
        "salary": float(values["Salary"]),
        "currency": values["currency"],
        "posted_on": values["PostingDate"].isoformat(),
        "status": values["Status"],
        "disability_type": values["disability_type"],
        "job_type": values["job_type"],
        "accommodations": decode_tags(values["accommodation_tags"]),
        "is_saved": values["JobID"] in saved_ids,
        "has_applied": values["JobID"] in applied_ids,
    }


def saved_job_ids(cursor, user):
    if user is None:
        return set()
    cursor.execute("SELECT job_id FROM favorites WHERE user_id = %s AND role = %s", (user["id"], user["role"]))
    return {row[0] for row in cursor.fetchall()}


def applied_job_ids(cursor, user):
    if user is None or user["role"] != "seeker":
        return set()
    cursor.execute("SELECT jobid FROM applyto WHERE seekerid = %s", (user["id"],))
    return {row[0] for row in cursor.fetchall()}


def parse_whole_number(value):
    try:
        return int(value)
    except ValueError:
        return None


def search_conditions(args, locations):
    conditions, parameters, ignored = ["j.Status = 'Open'"], [], []
    keywords, city = args.get("keywords", "").strip(), args.get("city", "").strip()
    if keywords:
        conditions.append("(j.jobtitle LIKE %s OR j.jobdescription LIKE %s)")
        parameters += [f"%{keywords}%"] * 2
    governorate = args.get("governorate", "").strip()
    if city or governorate:
        names = names_to_search(locations, city, governorate)
        conditions.append(f"({' OR '.join(['j.City LIKE %s'] * len(names)) or '1 = 0'})")
        parameters += [f"%{name}%" for name in names]
    if args.get("disability_type"):
        conditions.append("j.disability_type = %s")
        parameters.append(args["disability_type"])
    if args.get("min_salary"):
        minimum = parse_whole_number(args["min_salary"])
        if minimum is None:
            ignored.append("min_salary")
        else:
            conditions.append("j.Salary >= %s")
            parameters.append(minimum)
    job_types = [job_type for job_type in args.getlist("job_type") if job_type in JOB_TYPES]
    if job_types:
        conditions.append(f"j.job_type IN ({', '.join(['%s'] * len(job_types))})")
        parameters += job_types
    for tag in args.getlist("accommodation"):
        if tag in ACCOMMODATION_TAGS:
            conditions.append("j.accommodation_tags LIKE %s")
            parameters.append(f"%,{tag},%")
    return " AND ".join(conditions), parameters, ignored


def search_jobs(cursor, args, user):
    where, parameters, ignored = search_conditions(args, load_locations(cursor))
    cursor.execute(f"SELECT COUNT(*) FROM job j WHERE {where}", parameters)
    total = cursor.fetchone()[0]
    page = max(parse_whole_number(args.get("page", "1")) or 1, 1)
    cursor.execute(
        f"SELECT {SELECT_JOB_COLUMNS} FROM job j WHERE {where}"
        " ORDER BY j.PostingDate DESC, j.JobID DESC LIMIT %s OFFSET %s",
        [*parameters, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    )
    rows = cursor.fetchall()
    saved, applied = saved_job_ids(cursor, user), applied_job_ids(cursor, user)
    return {
        "jobs": [job_from_row(row, saved, applied) for row in rows],
        "total": total,
        "page": page,
        "has_more": page * PAGE_SIZE < total,
        "ignored": ignored,
    }


def featured_jobs(cursor, limit):
    cursor.execute(
        f"SELECT {SELECT_JOB_COLUMNS} FROM job j JOIN jobpublisher p ON p.PublisherID = j.PublisherID"
        " WHERE j.Status = 'Open' ORDER BY j.PostingDate DESC, j.JobID DESC LIMIT %s",
        (limit,),
    )
    return [job_from_row(row) for row in cursor.fetchall()]
