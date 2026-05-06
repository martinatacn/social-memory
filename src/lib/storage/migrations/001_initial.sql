-- Birthday & Greetings Assistant — canonical local storage schema
-- SQLite (SQLCipher-encrypted). Schema version: 1.
-- Authoritative reference: data-model.md.

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- ----------------------------------------------------------------------------
-- Schema version
-- ----------------------------------------------------------------------------
CREATE TABLE schema_version (
    version INTEGER NOT NULL PRIMARY KEY CHECK (version > 0)
);
INSERT INTO schema_version (version) VALUES (1);

-- ----------------------------------------------------------------------------
-- Preferences (singleton)
-- ----------------------------------------------------------------------------
CREATE TABLE preferences (
    id                          INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
    primary_language            TEXT    NOT NULL CHECK (primary_language IN ('en','de','fr','it','es')),
    default_tone                TEXT    NOT NULL DEFAULT 'warm'
                                       CHECK (default_tone IN ('warm','neutral','formal','playful')),
    lead_time_days              INTEGER NOT NULL DEFAULT 1 CHECK (lead_time_days BETWEEN 0 AND 30),
    same_day_reminder           INTEGER NOT NULL DEFAULT 1 CHECK (same_day_reminder IN (0,1)),
    time_zone                   TEXT    NOT NULL,
    belated_grace_days          INTEGER NOT NULL DEFAULT 7 CHECK (belated_grace_days BETWEEN 0 AND 30),
    inference_enabled           INTEGER NOT NULL DEFAULT 1 CHECK (inference_enabled IN (0,1)),
    keychain_caching_enabled    INTEGER NOT NULL DEFAULT 1 CHECK (keychain_caching_enabled IN (0,1)),
    updated_at                  TEXT    NOT NULL
);

-- ----------------------------------------------------------------------------
-- Contact
-- ----------------------------------------------------------------------------
CREATE TABLE contact (
    id                  INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    phone_e164          TEXT    NOT NULL UNIQUE
                               CHECK (phone_e164 GLOB '+[1-9]*' AND length(phone_e164) BETWEEN 8 AND 16),
    display_name        TEXT    NOT NULL CHECK (length(trim(display_name)) > 0),
    relationship        TEXT    NULL,
    tone_override       TEXT    NULL CHECK (tone_override IS NULL
                                          OR tone_override IN ('warm','neutral','formal','playful')),
    language_override   TEXT    NULL CHECK (language_override IS NULL
                                          OR language_override IN ('en','de','fr','it','es')),
    created_at          TEXT    NOT NULL,
    updated_at          TEXT    NOT NULL
);
CREATE INDEX idx_contact_display_name ON contact (display_name COLLATE NOCASE);

-- ----------------------------------------------------------------------------
-- Event
-- ----------------------------------------------------------------------------
CREATE TABLE event (
    id                  INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    contact_id          INTEGER NOT NULL REFERENCES contact (id) ON DELETE CASCADE,
    category            TEXT    NOT NULL
                               CHECK (category IN ('birthday','wedding_anniversary','child_birthday','other')),
    origin_date         TEXT    NOT NULL CHECK (origin_date GLOB '____-__-__'),
    origin_year_known   INTEGER NOT NULL DEFAULT 1 CHECK (origin_year_known IN (0,1)),
    recurrence          TEXT    NOT NULL DEFAULT 'annual' CHECK (recurrence IN ('annual','one_off')),
    notes               TEXT    NULL,
    inferred            INTEGER NOT NULL DEFAULT 0 CHECK (inferred IN (0,1)),
    created_at          TEXT    NOT NULL,
    updated_at          TEXT    NOT NULL,
    UNIQUE (contact_id, category, origin_date)
);
CREATE INDEX idx_event_contact ON event (contact_id);
CREATE INDEX idx_event_category_date ON event (category, origin_date);

-- ----------------------------------------------------------------------------
-- EventOccurrence
-- ----------------------------------------------------------------------------
CREATE TABLE event_occurrence (
    id                  INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    event_id            INTEGER NOT NULL REFERENCES event (id) ON DELETE CASCADE,
    occurrence_date     TEXT    NOT NULL CHECK (occurrence_date GLOB '____-__-__'),
    scheduled_fire_at   TEXT    NOT NULL,
    status              TEXT    NOT NULL
                               CHECK (status IN ('pending','fired','sent','sent_late',
                                                 'skipped','failed_after_retries','missed')),
    fired_at            TEXT    NULL,
    created_at          TEXT    NOT NULL,
    updated_at          TEXT    NOT NULL,
    UNIQUE (event_id, occurrence_date)
);
CREATE INDEX idx_occurrence_fire_status ON event_occurrence (scheduled_fire_at, status);

-- ----------------------------------------------------------------------------
-- GreetingDraft
-- ----------------------------------------------------------------------------
CREATE TABLE greeting_draft (
    id                      INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    occurrence_id           INTEGER NOT NULL UNIQUE REFERENCES event_occurrence (id) ON DELETE CASCADE,
    language                TEXT    NOT NULL CHECK (language IN ('en','de','fr','it','es')),
    tone                    TEXT    NOT NULL CHECK (tone IN ('warm','neutral','formal','playful')),
    template_variant_id     TEXT    NOT NULL,
    body                    TEXT    NOT NULL,
    status                  TEXT    NOT NULL
                                   CHECK (status IN ('proposed','edited','approved','sent','skipped')),
    edited_body             TEXT    NULL,
    created_at              TEXT    NOT NULL,
    updated_at              TEXT    NOT NULL
);
CREATE INDEX idx_draft_status ON greeting_draft (status);

-- ----------------------------------------------------------------------------
-- DispatchAttempt
-- ----------------------------------------------------------------------------
CREATE TABLE dispatch_attempt (
    id              INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    draft_id        INTEGER NOT NULL REFERENCES greeting_draft (id) ON DELETE CASCADE,
    attempt_number  INTEGER NOT NULL CHECK (attempt_number > 0),
    started_at      TEXT    NOT NULL,
    completed_at    TEXT    NULL,
    outcome         TEXT    NOT NULL CHECK (outcome IN ('success','transient_error','permanent_error')),
    error_class     TEXT    NULL,
    error_detail    TEXT    NULL,
    UNIQUE (draft_id, attempt_number)
);
CREATE INDEX idx_dispatch_started ON dispatch_attempt (started_at);
