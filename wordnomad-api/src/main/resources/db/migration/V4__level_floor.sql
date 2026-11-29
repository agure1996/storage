-- The highest full CEFR tier (A1, A2 …) reached per language pair. Your level is worked out from what you know now,
-- and words fade, but once a whole tier is reached your level never drops below it (sub-levels like A1.2 can still
-- go up and down above it). Written to run on both H2 (PostgreSQL mode) and PostgreSQL.
create table level_floor (
    pair        varchar(40) not null,              -- "en-GB>nl-NL": source>target
    tier        varchar(8)  not null,              -- e.g. "A1"
    reached_at  timestamp with time zone not null,
    constraint pk_level_floor primary key (pair)
);
