# batch.sh prefix count seasons [template]: plays leagues two at a time
one(){ psql -h /tmp/pg -U postgres postgres -q -c "drop database if exists $1 with (force)" >/dev/null 2>&1; while ! psql -h /tmp/pg -U postgres postgres -q -c "create database $1 template ${3:-newbase}" 2>/dev/null; do sleep 0.5; done; psql -h /tmp/pg -U postgres $1 -qc analyze; node /home/claude/mfl-league/tools/lab/play.mjs $1 $2 || echo FAIL $1; }
export -f one; seq $2 | xargs -P2 -I{} bash -c "one $1{} $3 $4"
