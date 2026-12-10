-- Seed data for BPL Season 10 (बेलवाडी प्रीमियर लीग)
-- Safe to run repeatedly on Railway MySQL or Local MySQL

INSERT INTO teams (code, name_marathi, name_english, logo, accent_color, status, is_active, display_order)
VALUES
  ('rajgad-rajrani', 'राजगड राजराणी', 'Rajgad Rajrani', 'rajgad-rajrani', '#3B82F6', 'active', TRUE, 1),
  ('sinhgad-rakshak', 'सिंहगड रक्षक', 'Sinhgad Rakshak', 'sinhgad-rakshak', '#F97316', 'active', TRUE, 2),
  ('raigad-ranveer', 'रायगड रणवीर', 'Raigad Ranveer', 'raigad-ranveer', '#EF4444', 'active', TRUE, 3),
  ('pratapgad-shiledar', 'प्रतापगड शिलेदार', 'Pratapgad Shiledar', 'pratapgad-shiledar', '#8B5CF6', 'active', TRUE, 4),
  ('shivneri-yoddha', 'शिवनेरी योद्धा', 'Shivneri Yoddha', 'shivneri-yoddha', '#10B981', 'active', TRUE, 5),
  ('pratapgad-hillrose', 'प्रतापगड हिलरोज', 'Pratapgad Hillrose', 'pratapgad-hillrose', '#EAB308', 'active', TRUE, 6)
ON DUPLICATE KEY UPDATE
  name_marathi = VALUES(name_marathi),
  name_english = VALUES(name_english),
  logo = VALUES(logo),
  accent_color = VALUES(accent_color),
  display_order = VALUES(display_order);

INSERT INTO registration_sequences (seq_year, last_seq)
VALUES (10, 0)
ON DUPLICATE KEY UPDATE seq_year = seq_year;
