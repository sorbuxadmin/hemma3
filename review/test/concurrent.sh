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

# Stage 1 has two independent events from the preceding assertions.
# Two more sequential events bring it to four; concurrent distinct events cross the boundary.
for i in 1 2; do
  psql -v ON_ERROR_STOP=1 -c "SELECT hemma_private.edu_geometry('synthetic-active',gen_random_uuid(),'rect:A','{\"outcome\":\"independent\",\"progress_stage\":1}');"
done
test "$(psql -At -v ON_ERROR_STOP=1 -c "SELECT hemma_private.edu_geometry('synthetic-active',NULL,NULL,NULL)->'_progress'->>'levelWins'")" = 4
for id in 101 102; do
  psql -v ON_ERROR_STOP=1 -c "SELECT hemma_private.edu_geometry('synthetic-active','00000000-0000-0000-0000-000000000$id','rect:A','{\"outcome\":\"independent\",\"progress_stage\":1}');" > "/tmp/edu-stage-$id.out" &
  if [ "$id" = 101 ]; then a=$!; else b=$!; fi
done
wait "$a"
wait "$b"
test "$(psql -At -v ON_ERROR_STOP=1 -c "SELECT hemma_private.edu_geometry('synthetic-active',NULL,NULL,NULL)->'_progress'->>'level'")" = 2
test "$(psql -At -v ON_ERROR_STOP=1 -c "SELECT hemma_private.edu_geometry('synthetic-active',NULL,NULL,NULL)->'_progress'->>'levelWins'")" = 0
test "$(psql -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM hemma_private.edu_geometry_events WHERE id IN ('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000102')")" = 2
echo 'PASS concurrent distinct events across stage boundary'
