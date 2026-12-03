#!/usr/bin/env bash
set -euo pipefail
# Separate PostgreSQL connections, same synthetic identity and event ID.
q="SELECT hemma_private.edu_geometry('synthetic-active','00000000-0000-0000-0000-000000000099','rect:A','{\"outcome\":\"independent\",\"progress_stage\":1}');"
psql -v ON_ERROR_STOP=1 -c "$q" & a=$!
psql -v ON_ERROR_STOP=1 -c "$q" & b=$!
wait "$a"
wait "$b"
test "$(psql -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM hemma_private.edu_geometry_events WHERE id='00000000-0000-0000-0000-000000000099'")" = 1
echo 'PASS concurrent duplicate event'
