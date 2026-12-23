# Builds the private practice copy: bash tools/lab/setup.sh /tmp/lab/lab.sql  (makes the database "newbase", the template every practice league is copied from)
# A migration you haven't applied to the live site yet: add its path after lab.sql and it's loaded on top.
B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); H="$(cd "$(dirname "$0")" && pwd)"; mkdir -p /tmp/pg /tmp/lab; chown postgres /tmp/pg
[ -d /tmp/pg/d ] || su postgres -c "$B/initdb -D /tmp/pg/d -A trust >/dev/null && echo \"unix_socket_directories = '/tmp/pg'
listen_addresses = ''
fsync = off\" >> /tmp/pg/d/postgresql.conf"
su postgres -c "$B/pg_ctl -D /tmp/pg/d -l /tmp/pg/log status" >/dev/null || su postgres -c "$B/pg_ctl -D /tmp/pg/d -l /tmp/pg/log -w start" | tail -1
P="psql -h /tmp/pg -U postgres"; $P postgres -q -c "drop database if exists newbase with (force)" -c "create database newbase"
$P newbase -q -f "$1" 2>&1 | grep ERROR; $P newbase -q -c "set check_function_bodies=on" -f "$H/season.sql" -f "$H/real.sql" 2>&1 | grep ERROR
shift; for m in "$@"; do $P newbase -q -1 -v ON_ERROR_STOP=1 -f "$m" || exit 1; done; echo "newbase is ready"
