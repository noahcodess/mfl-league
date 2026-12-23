# run.sh name seasons
P="psql -h /tmp/pg -U postgres"
$P postgres -q -c "drop database if exists $1 with (force)" -c "create database $1 template ${3:-base}" 2>/dev/null
$P $1 -q -c analyze
for i in $(seq $2); do $P $1 -q -c "set lab.team='$4'" -c "select lab_year()" 2>&1 | grep ERROR; done
