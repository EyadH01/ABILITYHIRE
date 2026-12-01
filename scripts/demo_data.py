DEMO_SEEKERS = [
    {"fname": "Demo", "lname": "Seeker One", "email": "demo.seeker1@example.com", "phoneNumber": "0000000001",
     "city": "Amman", "disability_type": "visual"},
    {"fname": "Demo", "lname": "Seeker Two", "email": "demo.seeker2@example.com", "phoneNumber": "0000000002",
     "city": "Irbid", "disability_type": "mobility"},
]
DEMO_PUBLISHERS = [
    {"fname": "Demo", "lname": "Publisher One", "email": "demo.publisher1@example.com", "phoneNumber": "0000000003",
     "city": "Amman"},
    {"fname": "Demo", "lname": "Publisher Two", "email": "demo.publisher2@example.com", "phoneNumber": "0000000004",
     "city": "Zarqa"},
]
DEMO_JOBS = [
    {"publisher": "demo.publisher1@example.com", "jobtitle": "Demo: Accessibility tester", "Salary": 900,
     "jobdescription": "Test websites with a screen reader and report what you find.", "City": "Amman",
     "Status": "Open", "disability_type": "Visual impairment"},
    {"publisher": "demo.publisher1@example.com", "jobtitle": "Demo: Data entry clerk", "Salary": 750,
     "jobdescription": "Enter and check records in an office with step-free access.", "City": "Amman",
     "Status": "Open", "disability_type": "Mobility impairment"},
    {"publisher": "demo.publisher2@example.com", "jobtitle": "Demo: موظف خدمة عملاء", "Salary": 650,
     "jobdescription": "الرد على العملاء بالمحادثة الكتابية والبريد الإلكتروني.", "City": "Irbid",
     "Status": "Open", "disability_type": "Hearing impairment"},
    {"publisher": "demo.publisher2@example.com", "jobtitle": "Demo: Warehouse planner", "Salary": 800,
     "jobdescription": "Plan stock and deliveries.", "City": "Zarqa", "Status": "Closed", "disability_type": "Other"},
]
DEMO_ACCOUNT_TABLES = {
    "jobseeker": ("seekerID", "seeker", DEMO_SEEKERS),
    "jobpublisher": ("PublisherID", "publisher", DEMO_PUBLISHERS),
}


def find_account_id(cursor, table, email):
    id_column = DEMO_ACCOUNT_TABLES[table][0]
    cursor.execute(f"SELECT {id_column} FROM {table} WHERE email = %s", (email,))
    row = cursor.fetchone()
    return row[0] if row else None
