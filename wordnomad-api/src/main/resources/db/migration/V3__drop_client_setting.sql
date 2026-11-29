-- The classic study pages kept small preferences (theme, level) here through /api/settings.
-- The web app keeps those in the browser instead, so the endpoint and this table go (contract 0.3.0).
drop table if exists client_setting;
