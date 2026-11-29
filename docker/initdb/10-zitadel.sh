#!/bin/sh
# Runs once, when the postgres volume is new: Zitadel gets its own database beside Postcard's.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c 'CREATE DATABASE zitadel'
