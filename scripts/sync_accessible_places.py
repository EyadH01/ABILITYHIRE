#!/usr/bin/env python
import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from website import create_app, mysql
from website.accessible_places_sync import (
    CATEGORY_QUERIES,
    CITIES,
    PAUSE_BETWEEN_REQUESTS,
    city_areas,
    city_query,
    find_city_areas,
    governorate_areas,
    governorates_query,
    parse_stored_places,
    request_overpass,
    save_places,
)
from website.jordan_locations import load_locations


def parse_arguments(arguments=None):
    parser = argparse.ArgumentParser(description="Add accessible places from OpenStreetMap to the database")
    places = parser.add_mutually_exclusive_group()
    places.add_argument("--cities", nargs="+", metavar="CITY", default=list(CITIES),
                        help="cities of jordan_locations, or 'capitals' for every governorate capital")
    places.add_argument("--governorates", nargs="+", metavar="GOVERNORATE",
                        help="whole governorates of jordan_locations, or 'all'")
    parser.add_argument("--categories", nargs="+", choices=CATEGORY_QUERIES, default=list(CATEGORY_QUERIES))
    parser.add_argument("--dry-run", action="store_true", help="show what would change without saving")
    return parser.parse_args(arguments)


def choose_areas(locations, cities, governorates):
    if governorates:
        areas = governorate_areas(locations)
        if governorates == ["all"]:
            return areas
        chosen = {city: area for city, area in areas.items() if area["governorate"] in governorates}
        unknown = set(governorates) - {area["governorate"] for area in chosen.values()}
    else:
        areas = city_areas(locations)
        if cities == ["capitals"]:
            return {city: areas[city] for city in governorate_areas(locations)}
        chosen = {city: areas[city] for city in cities if city in areas}
        unknown = set(cities) - set(chosen)
    if unknown:
        raise SystemExit(f"Unknown place: {', '.join(sorted(unknown))}")
    return chosen


def print_summary(counts, cities, categories):
    print(f"{'City':<26}{'Category':<26}{'New':>8}{'Updated':>10}{'Unchanged':>12}")
    for city in cities:
        for category in categories:
            new, updated, unchanged = (counts[city, category, outcome] for outcome in ("new", "updated", "unchanged"))
            print(f"{city:<26}{category:<26}{new:>8}{updated:>10}{unchanged:>12}")


def sync(cities, categories, dry_run):
    areas = find_city_areas(request_overpass(governorates_query()), cities)
    connection = mysql.connection
    cursor = connection.cursor()
    failed_cities = []
    total_counts = None
    for city in cities:
        if city not in areas:
            print(f"{city}: boundary not found, using a radius of {cities[city]['radius']} m around the centre")
        time.sleep(PAUSE_BETWEEN_REQUESTS)
        try:
            elements = request_overpass(city_query(city, categories, areas.get(city), cities))
        except RuntimeError as error:
            print(f"{city}: skipped. {error}")
            failed_cities.append(city)
            continue
        counts = save_places(cursor, parse_stored_places(elements, city, categories), dry_run)
        connection.commit()
        total_counts = counts if total_counts is None else total_counts + counts
        print(f"{city}: {sum(counts.values())} places", flush=True)
    synced_cities = [city for city in cities if city not in failed_cities]
    if total_counts is not None:
        print_summary(total_counts, synced_cities, categories)
    return failed_cities


def main():
    arguments = parse_arguments()
    app = create_app()
    app.config["MYSQL_CHARSET"] = "utf8mb4"
    with app.app_context():
        locations = load_locations(mysql.connection.cursor())
        areas = choose_areas(locations, arguments.cities, arguments.governorates)
        failed_cities = sync(areas, arguments.categories, arguments.dry_run)
    sys.exit(1 if failed_cities else 0)


if __name__ == "__main__":
    main()
