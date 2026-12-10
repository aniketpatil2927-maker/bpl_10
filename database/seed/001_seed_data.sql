-- Seed data for BPL Season 10
USE bpl_season_10;

INSERT INTO teams (code, name_marathi, name_english, logo, accent_color, status, display_order)
VALUES
  ('rajgad-rajrani', 'राजगड राजराणी', 'Rajgad Rajrani', 'rajgad-rajrani', '#991B1B', 'active', 1),
  ('sinhgad-rakshak', 'सिंहगड रक्षक', 'Sinhgad Rakshak', 'sinhgad-rakshak', '#1D4ED8', 'active', 2),
  ('raigad-ranveer', 'रायगड रणवीर', 'Raigad Ranveer', 'raigad-ranveer', '#B45309', 'active', 3),
  ('pratapgad-shiledar', 'प्रतापगड शिलेदार', 'Pratapgad Shiledar', 'pratapgad-shiledar', '#047857', 'active', 4),
  ('shivneri-yoddha', 'शिवनेरी योद्धा', 'Shivneri Yoddha', 'shivneri-yoddha', '#6D28D9', 'active', 5),
  ('pratapgad-hillrose', 'प्रतापगड हिलरोज', 'Pratapgad Hillrose', 'pratapgad-hillrose', '#0E7490', 'active', 6)
ON DUPLICATE KEY UPDATE
  name_marathi = VALUES(name_marathi),
  name_english = VALUES(name_english),
  logo = VALUES(logo),
  accent_color = VALUES(accent_color),
  display_order = VALUES(display_order);

INSERT INTO registration_sequences (seq_year, last_seq)
VALUES (2027, 0)
ON DUPLICATE KEY UPDATE seq_year = seq_year;
