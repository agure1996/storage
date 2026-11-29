-- Make the app multi-language: every piece of progress now belongs to a language pair
-- (source = language you speak, target = language you learn). Everything stored so far
-- was Dutch learned from English, so existing rows become en-GB → nl-NL.
-- Written to run on both H2 (PostgreSQL mode) and PostgreSQL.

-- ---------------------------------------------------------------- words
-- The primary key changes to (source, target, id), and dutch/english become text/translation.
-- Rebuilt as a new table because the two databases name the old primary key differently.
create table word_progress_v2 (
    source_language varchar(16)   not null,
    target_language varchar(16)   not null,
    id              varchar(120)  not null,          -- stable key, e.g. "de-boterham"
    target_text     varchar(200)  not null,          -- the word in the target language
    translation     varchar(300),                    -- the word in the source language
    score           double precision not null,
    last_used_at    timestamp with time zone not null,
    correct_count   integer       not null default 0,
    wrong_count     integer       not null default 0,
    note            varchar(500),
    constraint pk_word_progress primary key (source_language, target_language, id)
);
insert into word_progress_v2 (source_language, target_language, id, target_text, translation,
                              score, last_used_at, correct_count, wrong_count, note)
select 'en-GB', 'nl-NL', id, dutch, english, score, last_used_at, correct_count, wrong_count, note
from word_progress;
drop table word_progress;
alter table word_progress_v2 rename to word_progress;

-- ---------------------------------------------------------------- practice answers
alter table practice_attempt add column source_language varchar(16) not null default 'en-GB';
alter table practice_attempt add column target_language varchar(16) not null default 'nl-NL';
alter table practice_attempt alter column source_language drop default;
alter table practice_attempt alter column target_language drop default;

-- Exercise names were Dutch; now they are language-neutral.
update practice_attempt set practice_mode = 'DICTATION'     where practice_mode = 'DICTEE';
update practice_attempt set practice_mode = 'COMPREHENSION' where practice_mode = 'BEGRIP';
update practice_attempt set practice_mode = 'SPEAKING'      where practice_mode = 'SPREKEN';
update practice_attempt set practice_mode = 'LISTENING'     where practice_mode = 'LUISTER';

alter table practice_attempt drop constraint uk_practice_attempt;
alter table practice_attempt add constraint uk_practice_attempt
    unique (source_language, target_language, attempted_at, practice_mode, content_level);
drop index ix_practice_attempt_time;
create index ix_practice_attempt_pair_time on practice_attempt (source_language, target_language, attempted_at);

-- ---------------------------------------------------------------- conversations
-- Conversation ids are unique on their own (the page generates them), so the key stays "id".
alter table conversation add column source_language varchar(16) not null default 'en-GB';
alter table conversation add column target_language varchar(16) not null default 'nl-NL';
alter table conversation alter column source_language drop default;
alter table conversation alter column target_language drop default;
drop index ix_conversation_started;
create index ix_conversation_pair_started on conversation (source_language, target_language, started_at);

-- client_setting and api_usage stay global: page preferences and the Claude budget are not per language.
