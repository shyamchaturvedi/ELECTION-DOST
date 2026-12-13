-- Shamaspur Bhikhari Pilot — PostgreSQL schema (backend judte hi use hoga)
-- Abhi demo app/index.html localStorage me chal raha hai; ye design server ke liye hai.

CREATE TABLE gram_panchayats (
  id SERIAL PRIMARY KEY,
  gp_name TEXT NOT NULL,
  gp_lgd_code INT UNIQUE NOT NULL,
  block_name TEXT NOT NULL,
  block_lgd_code INT NOT NULL,
  tehsil_name TEXT,
  district_name TEXT NOT NULL,
  district_lgd_code INT,
  census2011_village_code INT,
  is_pilot BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Seed: pilot gaon (asli data, GRAM_PANCHAYAT_DATA.md se)
INSERT INTO gram_panchayats (gp_name, gp_lgd_code, block_name, block_lgd_code, tehsil_name, district_name, district_lgd_code, census2011_village_code, is_pilot) VALUES
 ('Shamaspur Bhikhari', 61937, 'Shamsabad', 1102, 'Kaimganj', 'Farrukhabad', 141, 145936, TRUE),
 ('Roshnabad',          61933, 'Shamsabad', 1102, 'Kaimganj', 'Farrukhabad', 141, 145938, TRUE);

CREATE TABLE karyakartas (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  role TEXT DEFAULT 'worker',       -- worker | supervisor | candidate | it_cell
  active BOOLEAN DEFAULT TRUE
);

CREATE TABLE survey_responses (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  karyakarta_id INT REFERENCES karyakartas(id),
  house_no_mohalla TEXT,
  contact_person_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  has_whatsapp BOOLEAN,
  consent_contact BOOLEAN NOT NULL DEFAULT FALSE,
  consent_at TIMESTAMPTZ,
  main_problem TEXT,
  problem_detail TEXT,
  want_meeting TEXT,
  note TEXT,
  source TEXT DEFAULT 'worker_survey',  -- worker_survey | qr | whatsapp | sabha | camp
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (gp_id, mobile)  -- ek number ek gaon me dobara nahi banega, update hoga
);

CREATE TABLE tickets (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  survey_id INT REFERENCES survey_responses(id),
  title TEXT NOT NULL,
  category TEXT,           -- sadak | paani | naali | bijli | awas | ration | pension | anya
  status TEXT DEFAULT 'open',  -- open | in_progress | done | closed
  assigned_to INT REFERENCES karyakartas(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE whatsapp_messages (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  mobile TEXT NOT NULL,
  direction TEXT,          -- in | out
  template_name TEXT,
  body TEXT,
  wa_message_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  platform TEXT,           -- whatsapp | facebook | instagram | youtube
  content TEXT,
  media_url TEXT,
  status TEXT DEFAULT 'draft',  -- draft | approved | scheduled | posted | failed
  scheduled_at TIMESTAMPTZ,
  external_post_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE daily_reports (
  id SERIAL PRIMARY KEY,
  gp_id INT REFERENCES gram_panchayats(id),
  report_date DATE NOT NULL,
  houses_covered INT DEFAULT 0,
  new_mobiles INT DEFAULT 0,
  optin_count INT DEFAULT 0,
  open_tickets INT DEFAULT 0,
  top_problem TEXT,
  sent_on_whatsapp BOOLEAN DEFAULT FALSE
);
