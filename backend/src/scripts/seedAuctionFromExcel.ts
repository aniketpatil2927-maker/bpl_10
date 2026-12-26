import bcrypt from 'bcryptjs';
import { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { env } from '../config/env';

interface ExcelPlayerRow {
  regNo: string;
  name: string;
  mobile: string;
  altMobile: string | null;
  role: 'batsman' | 'bowler' | 'all_rounder' | 'wk';
  jerseyName: string;
  jerseyNumber: string;
  jerseySize: string;
  trackPantSize: string;
  experience: string;
  availability: 'feb_28' | 'mar_1' | 'both';
}

const EXCEL_PLAYERS: ExcelPlayerRow[] = [
  { regNo: 'BPL10-000072', name: 'Divakar patil', mobile: '+919922764683', altMobile: null, role: 'all_rounder', jerseyName: 'D.S', jerseyNumber: '01', jerseySize: '40', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000071', name: 'Pravin Kadam', mobile: '+919930378913', altMobile: null, role: 'all_rounder', jerseyName: 'PRAVIN', jerseyNumber: '02', jerseySize: '42', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000069', name: 'Aryan patil', mobile: '+919049242975', altMobile: '+918956568220', role: 'all_rounder', jerseyName: 'RN_', jerseyNumber: '07', jerseySize: '36', trackPantSize: '28', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000068', name: 'Arjun patil', mobile: '+917499191952', altMobile: '+919167467080', role: 'all_rounder', jerseyName: 'ARJYA _01', jerseyNumber: '11', jerseySize: '38', trackPantSize: '30', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000066', name: 'Sudarshan patil malwadi', mobile: '+919852563998', altMobile: null, role: 'all_rounder', jerseyName: 'SP', jerseyNumber: '26', jerseySize: '38', trackPantSize: '38', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000065', name: 'Ratan desai', mobile: '+918888888889', altMobile: null, role: 'all_rounder', jerseyName: 'HIT', jerseyNumber: '45', jerseySize: '38', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000063', name: 'आदित्य अरुण शिंदे', mobile: '+919112168969', altMobile: null, role: 'wk', jerseyName: 'ADITYA', jerseyNumber: '03', jerseySize: '34', trackPantSize: '34', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000062', name: 'संतोष रावसाहेब पाटील', mobile: '+917066289622', altMobile: null, role: 'bowler', jerseyName: 'SANTOSH', jerseyNumber: '3', jerseySize: '42', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000061', name: 'NITIN Mahadev Patil', mobile: '+917038848482', altMobile: '+917038848482', role: 'all_rounder', jerseyName: 'NI3', jerseyNumber: '09', jerseySize: '40', trackPantSize: '32', experience: 'होय (2025)', availability: 'feb_28' },
  { regNo: 'BPL10-000060', name: 'Janardan Patil', mobile: '+919145022534', altMobile: null, role: 'all_rounder', jerseyName: 'JANA', jerseyNumber: '45', jerseySize: '40', trackPantSize: '38', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000059', name: 'Amol Patil', mobile: '+917875705508', altMobile: '+918485859652', role: 'all_rounder', jerseyName: 'आक्कासाहेब', jerseyNumber: '999', jerseySize: '42', trackPantSize: '34', experience: 'होय (All)', availability: 'both' },
  { regNo: 'BPL10-000058', name: 'दादू मुदाळकर', mobile: '+918806683086', altMobile: null, role: 'all_rounder', jerseyName: 'OVI', jerseyNumber: '24', jerseySize: '42', trackPantSize: '32', experience: 'होय (BPL 1)', availability: 'both' },
  { regNo: 'BPL10-000057', name: 'उदय संजय खोत', mobile: '+919307957591', altMobile: null, role: 'all_rounder', jerseyName: 'UK', jerseyNumber: '777', jerseySize: '36', trackPantSize: '32', experience: 'होय (हंगाम 3 पासून आता पर्यंत)', availability: 'both' },
  { regNo: 'BPL10-000056', name: 'Arjun patil', mobile: '+918698741425', altMobile: '+918698741425', role: 'all_rounder', jerseyName: 'ARJUN', jerseyNumber: '01', jerseySize: '40', trackPantSize: '32', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000055', name: 'Gaurav Patil', mobile: '+917083134273', altMobile: null, role: 'all_rounder', jerseyName: 'QUINTON GP', jerseyNumber: '07', jerseySize: '40', trackPantSize: '34', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000054', name: 'प्रथमेश अशोक कदम', mobile: '+917350662573', altMobile: null, role: 'all_rounder', jerseyName: 'PATYA', jerseyNumber: '25', jerseySize: '34', trackPantSize: '34', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000053', name: 'श्रेयस पांडूरंग पाटील ( खोपडे )', mobile: '+919975849935', altMobile: null, role: 'all_rounder', jerseyName: 'SHREYASH', jerseyNumber: '25', jerseySize: '34', trackPantSize: '34', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000052', name: 'Sujal.patil', mobile: '+919021871193', altMobile: null, role: 'wk', jerseyName: 'SUJAL', jerseyNumber: '33', jerseySize: '40', trackPantSize: '32', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000051', name: 'Dhiraj Patil', mobile: '+918605028727', altMobile: '+917030353449', role: 'all_rounder', jerseyName: 'DHIRAJ', jerseyNumber: '43', jerseySize: '42', trackPantSize: '36', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000050', name: 'निलेश चपणे', mobile: '+918552840174', altMobile: null, role: 'all_rounder', jerseyName: 'NALSY', jerseyNumber: '78', jerseySize: '42', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000049', name: 'Pramod bajirao patil', mobile: '+918698472457', altMobile: '+918698472457', role: 'batsman', jerseyName: 'PRAMOD PATIL', jerseyNumber: '1', jerseySize: '38', trackPantSize: '32', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000048', name: 'Vinayak Mudalkar', mobile: '+919637681718', altMobile: null, role: 'all_rounder', jerseyName: 'VINU', jerseyNumber: '14', jerseySize: '38', trackPantSize: '40', experience: 'होय (1 to 9)', availability: 'both' },
  { regNo: 'BPL10-000047', name: 'Kiran Mudalkar', mobile: '+918398933319', altMobile: null, role: 'bowler', jerseyName: 'KIRYA', jerseyNumber: '10', jerseySize: '38', trackPantSize: '38', experience: 'होय (4 to 9)', availability: 'both' },
  { regNo: 'BPL10-000046', name: 'Akash kadam', mobile: '+917057054015', altMobile: null, role: 'bowler', jerseyName: 'AK', jerseyNumber: '17', jerseySize: '38', trackPantSize: '38', experience: 'होय (5 to 9)', availability: 'both' },
  { regNo: 'BPL10-000045', name: 'Pravin patil', mobile: '+919767206831', altMobile: null, role: 'all_rounder', jerseyName: 'PRAVIN', jerseyNumber: '15', jerseySize: '40', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000043', name: 'MR.AJAY PATIL', mobile: '+918007872086', altMobile: null, role: 'all_rounder', jerseyName: 'HITMAN', jerseyNumber: '45', jerseySize: '40', trackPantSize: '30', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000042', name: 'Aditya Mudalkar', mobile: '+917709950314', altMobile: null, role: 'all_rounder', jerseyName: 'ADIEBOI', jerseyNumber: '3', jerseySize: '40', trackPantSize: '40', experience: 'होय (4 To 9)', availability: 'both' },
  { regNo: 'BPL10-000041', name: 'Vijay patil', mobile: '+918888584209', altMobile: null, role: 'batsman', jerseyName: 'आईसाहेब', jerseyNumber: '28', jerseySize: '40', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000040', name: 'Mohan patil', mobile: '+919819467847', altMobile: null, role: 'all_rounder', jerseyName: 'मोहन', jerseyNumber: '9', jerseySize: '40', trackPantSize: '32', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000039', name: 'Sourabh patil', mobile: '+917262081388', altMobile: null, role: 'bowler', jerseyName: 'S.P', jerseyNumber: '01', jerseySize: '40', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000038', name: 'Rushikesh Arade', mobile: '+917058570159', altMobile: null, role: 'batsman', jerseyName: 'RUSHI', jerseyNumber: '5', jerseySize: '42', trackPantSize: '40', experience: 'होय (3/9)', availability: 'both' },
  { regNo: 'BPL10-000037', name: 'दत्तात्रय बिरंबोळे', mobile: '+919766503836', altMobile: null, role: 'all_rounder', jerseyName: 'DATTA', jerseyNumber: '7', jerseySize: '42', trackPantSize: '34', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000036', name: 'Sarthak patil', mobile: '+919403416013', altMobile: null, role: 'wk', jerseyName: 'SARTHAK', jerseyNumber: '45', jerseySize: '42', trackPantSize: '34', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000035', name: 'Shivraj Sachin Patil', mobile: '+918308228282', altMobile: null, role: 'all_rounder', jerseyName: 'CHIVYA', jerseyNumber: '31', jerseySize: '38', trackPantSize: '38', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000034', name: 'Swapnil Patil', mobile: '+918698894886', altMobile: null, role: 'all_rounder', jerseyName: 'PATIL', jerseyNumber: '21', jerseySize: '42', trackPantSize: '36', experience: 'होय (9)', availability: 'both' },
  { regNo: 'BPL10-000033', name: 'Tejas Pandurang Patil', mobile: '+917745016021', altMobile: null, role: 'batsman', jerseyName: '#TP', jerseyNumber: '64', jerseySize: '40', trackPantSize: '40', experience: 'होय (Yes)', availability: 'both' },
  { regNo: 'BPL10-000032', name: 'Amol Shivaji Patil', mobile: '+918390697396', altMobile: null, role: 'batsman', jerseyName: 'AMOL', jerseyNumber: '45', jerseySize: '42', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000031', name: 'Vinayak Baburao Patil', mobile: '+917820809877', altMobile: null, role: 'all_rounder', jerseyName: 'VINU', jerseyNumber: '15', jerseySize: '42', trackPantSize: '36', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000030', name: 'Aniket Ambaji Mudalkar', mobile: '+918308696474', altMobile: null, role: 'all_rounder', jerseyName: 'ANIKET', jerseyNumber: '13', jerseySize: '38', trackPantSize: '30', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000029', name: 'Sushant Kadam', mobile: '+917057517721', altMobile: null, role: 'wk', jerseyName: 'SUSHANT', jerseyNumber: '14', jerseySize: '38', trackPantSize: '38', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000028', name: 'Sameer Dattatray Patil (buva)', mobile: '+919619986105', altMobile: null, role: 'wk', jerseyName: 'SAM', jerseyNumber: '60', jerseySize: '40', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000027', name: 'Amar Eknath Patil', mobile: '+918007640138', altMobile: null, role: 'all_rounder', jerseyName: 'AMAR', jerseyNumber: '01', jerseySize: '42', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000026', name: 'Rohan Aarde', mobile: '+919689820118', altMobile: null, role: 'all_rounder', jerseyName: 'RONI', jerseyNumber: '7', jerseySize: '42', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000025', name: 'नितीन शेटके', mobile: '+919137904671', altMobile: '+919137904671', role: 'all_rounder', jerseyName: 'AARVI', jerseyNumber: '3', jerseySize: '42', trackPantSize: '36', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000023', name: 'Amol Dattatray Patil', mobile: '+917620145899', altMobile: '+917709365790', role: 'all_rounder', jerseyName: 'AMOL', jerseyNumber: '21', jerseySize: '38', trackPantSize: '30', experience: 'होय (Bpl 1 to 8)', availability: 'both' },
  { regNo: 'BPL10-000021', name: 'Sachin maruti patil', mobile: '+919172102296', altMobile: null, role: 'batsman', jerseyName: 'SACHIN', jerseyNumber: '35', jerseySize: '42', trackPantSize: '34', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000020', name: 'Santosh patil ( lakba )', mobile: '+918830512327', altMobile: null, role: 'batsman', jerseyName: 'SANTOSH', jerseyNumber: '45', jerseySize: '44', trackPantSize: '34', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000019', name: 'ओमकार नेताजी पाटील', mobile: '+919923637810', altMobile: null, role: 'wk', jerseyName: 'OMIII', jerseyNumber: '555', jerseySize: '40', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000016', name: 'संदिप बाबूराव पाटील ( Sandy )', mobile: '+917066176354', altMobile: null, role: 'batsman', jerseyName: 'SANDY', jerseyNumber: '12', jerseySize: '40', trackPantSize: '40', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000015', name: 'Ranjit patil', mobile: '+917083519151', altMobile: null, role: 'all_rounder', jerseyName: 'RANJIT', jerseyNumber: '45', jerseySize: '38', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000014', name: 'Gurunath patil', mobile: '+919970979652', altMobile: '+919970979652', role: 'batsman', jerseyName: 'LEO', jerseyNumber: '45', jerseySize: '40', trackPantSize: '30', experience: 'नाही', availability: 'feb_28' },
  { regNo: 'BPL10-000013', name: 'Ganesh Kadam', mobile: '+918485819652', altMobile: '+919158301720', role: 'batsman', jerseyName: 'GANESH', jerseyNumber: '45', jerseySize: '40', trackPantSize: '30', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000012', name: 'Rohan Patil', mobile: '+918208033434', altMobile: '+918208033434', role: 'all_rounder', jerseyName: 'ROHAN', jerseyNumber: '19', jerseySize: '40', trackPantSize: '32', experience: 'होय', availability: 'mar_1' },
  { regNo: 'BPL10-000011', name: 'महेश बाबासो पाटील', mobile: '+918390515088', altMobile: null, role: 'all_rounder', jerseyName: 'MAHII', jerseyNumber: '12', jerseySize: '40', trackPantSize: '40', experience: 'होय (2 To 9)', availability: 'both' },
  { regNo: 'BPL10-000010', name: 'Mr Akash Patil', mobile: '+918605327423', altMobile: '+918605327423', role: 'batsman', jerseyName: 'YATHARTH', jerseyNumber: '01', jerseySize: '44', trackPantSize: '36', experience: 'होय (1 to 09)', availability: 'both' },
  { regNo: 'BPL10-000009', name: 'Prathmesh Patil', mobile: '+918485044551', altMobile: '+919689249652', role: 'batsman', jerseyName: 'PRATHMESH', jerseyNumber: '22', jerseySize: '40', trackPantSize: '36', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000008', name: 'Vignesh patil', mobile: '+919049067782', altMobile: '+919049067782', role: 'all_rounder', jerseyName: 'V. P.', jerseyNumber: '10', jerseySize: '40', trackPantSize: '34', experience: 'होय (Bpl 3 pasun)', availability: 'both' },
  { regNo: 'BPL10-000007', name: 'Pratik Patil', mobile: '+919881126313', altMobile: null, role: 'batsman', jerseyName: 'PRATIK', jerseyNumber: '00', jerseySize: 'Other', trackPantSize: '36', experience: 'होय (1 -5)', availability: 'both' },
  { regNo: 'BPL10-000006', name: 'Uttam Patil', mobile: '+919172080909', altMobile: null, role: 'batsman', jerseyName: 'BAZZ', jerseyNumber: '42', jerseySize: '44', trackPantSize: '38', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000005', name: 'Rahul Patil', mobile: '+919209310144', altMobile: null, role: 'all_rounder', jerseyName: 'RAHUL', jerseyNumber: '3', jerseySize: '40', trackPantSize: '32', experience: 'होय', availability: 'both' },
  { regNo: 'BPL10-000004', name: 'Arjun S Kadam', mobile: '+917057959374', altMobile: '+918766959870', role: 'all_rounder', jerseyName: 'ARJUN', jerseyNumber: '35', jerseySize: '38', trackPantSize: '32', experience: 'नाही', availability: 'both' },
  { regNo: 'BPL10-000003', name: 'Sarjerao Patil', mobile: '+918806629293', altMobile: null, role: 'all_rounder', jerseyName: 'SARJERAO', jerseyNumber: '12', jerseySize: '40', trackPantSize: '34', experience: 'होय (9)', availability: 'mar_1' },
  { regNo: 'BPL10-000002', name: 'Vaibhav Patil', mobile: '+918390010532', altMobile: null, role: 'all_rounder', jerseyName: 'JUSTII', jerseyNumber: '21', jerseySize: '40', trackPantSize: '40', experience: 'होय (All)', availability: 'both' },
  { regNo: 'BPL10-000001', name: 'Aniket Patil', mobile: '+919763530208', altMobile: null, role: 'batsman', jerseyName: 'ANIKET', jerseyNumber: '18', jerseySize: '40', trackPantSize: '34', experience: 'होय', availability: 'both' },
];

const ICON_ASSIGNMENTS = [
  {
    regNo: 'BPL10-000030', // Aniket Ambaji Mudalkar
    teamCode: 'raigad-ranveer',
    ownerName: 'MR. पाटील',
    ownerEmail: 'raigad@bplseason10.com',
    soldPoints: 2800,
    photoPath: '/images/icons/aniket-mudalkar.jpg',
  },
  {
    regNo: 'BPL10-000002', // Vaibhav Patil
    teamCode: 'pratapgad-hillrose',
    ownerName: 'सिद्धार्थ सचिन पाटील',
    ownerEmail: 'panhala@bplseason10.com',
    soldPoints: 2400,
    photoPath: '/images/icons/vaibhav-patil.jpg',
  },
  {
    regNo: 'BPL10-000023', // Amol Dattatray Patil (Amol Patil Hande)
    teamCode: 'shivneri-yoddha',
    ownerName: 'अन्वित संदीप पाटील',
    ownerEmail: 'shivneri@bplseason10.com',
    soldPoints: 2200,
    photoPath: '/images/icons/amol-patil-hande.jpg',
  },
  {
    regNo: 'BPL10-000011', // Mahesh Babaso Patil
    teamCode: 'sinhgad-rakshak',
    ownerName: 'आरडे फार्मिंग',
    ownerEmail: 'sinhgad@bplseason10.com',
    soldPoints: 2000,
    photoPath: '/images/icons/mahesh-patil.jpg',
  },
  {
    regNo: 'BPL10-000048', // Vinayak Mudalkar
    teamCode: 'pratapgad-shiledar',
    ownerName: 'विनोद हिंदुराव मुदाळकर',
    ownerEmail: 'pratapgad@bplseason10.com',
    soldPoints: 500,
    photoPath: '/images/icons/vinayak-mudalkar.jpg',
  },
  {
    regNo: 'BPL10-000025', // Nitin Shetke
    teamCode: 'rajgad-rajrani',
    ownerName: 'बाजीराव शंकर पाटील',
    ownerEmail: 'rajgad@bplseason10.com',
    soldPoints: 500,
    photoPath: '/images/icons/nitin-shetke.jpg',
  },
];

async function run() {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Upsert all 64 Excel players into registrations
    for (const p of EXCEL_PLAYERS) {
      await conn.query(
        `INSERT INTO registrations (
          registration_no, player_name, mobile, alternate_mobile, player_role,
          jersey_name, jersey_number, jersey_size, track_pant_size,
          bpl_experience, availability, declaration_accepted, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved')
        ON DUPLICATE KEY UPDATE
          player_name = VALUES(player_name),
          player_role = VALUES(player_role),
          jersey_name = VALUES(jersey_name),
          jersey_number = VALUES(jersey_number),
          status = 'approved'`,
        [
          p.regNo,
          p.name,
          p.mobile,
          p.altMobile,
          p.role,
          p.jerseyName,
          p.jerseyNumber,
          p.jerseySize,
          p.trackPantSize,
          p.experience,
          p.availability,
        ]
      );
    }

    // Update sequence to 72
    await conn.query(`UPDATE registration_sequences SET last_seq = GREATEST(last_seq, 72) WHERE seq_year = 10`);

    // 2. Fetch teams and players map
    const [teamRows] = await conn.query<RowDataPacket[]>(`SELECT id, code FROM teams`);
    const teamByCode = new Map<string, number>();
    for (const t of teamRows) teamByCode.set(String(t.code), Number(t.id));

    const [regRows] = await conn.query<RowDataPacket[]>(`SELECT id, registration_no, player_role FROM registrations`);
    const regByNo = new Map<string, { id: number; role: string }>();
    for (const r of regRows) {
      regByNo.set(String(r.registration_no), { id: Number(r.id), role: String(r.player_role) });
    }

    // 3. Create or replace active auction session (5,000 Points Purse, 10 Squad Size)
    await conn.query(`DELETE FROM auction_audit_logs`);
    await conn.query(`DELETE FROM auction_results`);
    await conn.query(`DELETE FROM auction_bids`);
    await conn.query(`DELETE FROM auction_sessions`);

    const categories = [
      { key: 'batsman', label: 'Batsmen', order: 1, basePrice: 100 },
      { key: 'all_rounder', label: 'All-Rounders', order: 2, basePrice: 100 },
      { key: 'bowler', label: 'Bowlers', order: 3, basePrice: 100 },
      { key: 'wk', label: 'Wicket Keepers', order: 4, basePrice: 100 },
    ];
    const basePrices = { batsman: 100, all_rounder: 100, bowler: 100, wk: 100 };

    const [sessionRes] = await conn.query<any>(
      `INSERT INTO auction_sessions (
        season_id, auction_name, auction_date, stage, status,
        initial_purse, max_squad_size, min_squad_size, icon_player_count, icon_locked,
        bid_increment, timer_seconds, allow_unsold_round, auto_sell,
        categories_json, base_prices_json, started_at
      ) VALUES (10, 'BPL Season 10 – Points Player Auction', '2027-02-20', 'MAIN_AUCTION', 'LIVE',
        5000, 10, 10, 6, 1,
        50, 15, 1, 0,
        ?, ?, NOW())`,
      [JSON.stringify(categories), JSON.stringify(basePrices)]
    );
    const sessionId = Number(sessionRes.insertId);

    // 4. Create Rounds: ICON (COMPLETED), then 4 MAIN rounds, then UNSOLD
    const [iconRoundRes] = await conn.query<any>(
      `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status, started_at, completed_at)
       VALUES (?, 'Icon Players Round', 'ICON', 'icon', 0, 'COMPLETED', NOW(), NOW())`,
      [sessionId]
    );
    const iconRoundId = Number(iconRoundRes.insertId);

    const roundIdByCat = new Map<string, number>();
    for (const cat of categories) {
      const [rRes] = await conn.query<any>(
        `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status, started_at)
         VALUES (?, ?, 'MAIN', ?, ?, ?, ?)`,
        [
          sessionId,
          `Round ${cat.order}: ${cat.label}`,
          cat.key,
          cat.order,
          cat.order === 1 ? 'ACTIVE' : 'PENDING',
          cat.order === 1 ? new Date() : null,
        ]
      );
      roundIdByCat.set(cat.key, Number(rRes.insertId));
    }

    // 5. Initialize team_purses with 5,000 initial_purse
    for (const teamId of teamByCode.values()) {
      await conn.query(
        `INSERT INTO team_purses (auction_session_id, team_id, initial_purse, spent_amount, remaining_purse, players_bought)
         VALUES (?, ?, 5000, 0, 5000, 0)`,
        [sessionId, teamId]
      );
    }

    // 6. Insert the 6 SOLD Icon Players & deduct their points from team_purses
    const iconRegSet = new Set<string>();
    let iconPos = 1;
    for (const icon of ICON_ASSIGNMENTS) {
      iconRegSet.add(icon.regNo);
      const reg = regByNo.get(icon.regNo);
      const teamId = teamByCode.get(icon.teamCode);
      if (!reg || !teamId) continue;

      // Update registration photo_data with icon photo path if null
      await conn.query(
        `UPDATE registrations SET photo_data = COALESCE(photo_data, ?) WHERE id = ?`,
        [icon.photoPath, reg.id]
      );

      const [apRes] = await conn.query<any>(
        `INSERT INTO auction_players (
          auction_session_id, player_id, player_type, category, round_id, queue_position,
          base_price, current_bid, highest_bidder_team_id, auction_status,
          sold_team_id, sold_price, started_at, sold_at
        ) VALUES (?, ?, 'ICON', 'icon', ?, ?, ?, ?, ?, 'SOLD', ?, ?, NOW(), NOW())`,
        [sessionId, reg.id, iconRoundId, iconPos++, icon.soldPoints, icon.soldPoints, teamId, teamId, icon.soldPoints]
      );
      const apId = Number(apRes.insertId);

      const [bidRes] = await conn.query<any>(
        `INSERT INTO auction_bids (auction_session_id, auction_player_id, team_id, bid_amount, bidder_label, is_winning_bid)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [sessionId, apId, teamId, icon.soldPoints, `${icon.ownerName} (Icon Assignment)`]
      );

      await conn.query(
        `INSERT INTO auction_results (auction_session_id, player_id, auction_player_id, player_type, status, team_id, base_price, sold_price, final_bid_id, completed_at)
         VALUES (?, ?, ?, 'ICON', 'SOLD', ?, ?, ?, ?, NOW())`,
        [sessionId, reg.id, apId, teamId, icon.soldPoints, icon.soldPoints, Number(bidRes.insertId)]
      );

      await conn.query(
        `UPDATE team_purses SET
          spent_amount = spent_amount + ?,
          remaining_purse = remaining_purse - ?,
          players_bought = players_bought + 1
         WHERE auction_session_id = ? AND team_id = ?`,
        [icon.soldPoints, icon.soldPoints, sessionId, teamId]
      );

      // Upsert Team Owner login account
      const passwordHash = await bcrypt.hash('Team@BPL10', 10);
      await conn.query(
        `INSERT INTO admin_users (name, email, password_hash, role, team_id, status)
         VALUES (?, ?, ?, 'team_owner', ?, 'active')
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           password_hash = VALUES(password_hash),
           role = 'team_owner',
           team_id = VALUES(team_id),
           status = 'active'`,
        [icon.ownerName, icon.ownerEmail, passwordHash, teamId]
      );
    }

    // 7. Queue remaining 58 Excel players into Main Auction rounds (and set first Batsman LIVE)
    let firstLivePlayerId: number | null = null;
    const firstRoundId = roundIdByCat.get('batsman')!;
    let qPos = 1;

    for (const p of EXCEL_PLAYERS) {
      if (iconRegSet.has(p.regNo)) continue;
      const reg = regByNo.get(p.regNo);
      if (!reg) continue;

      const roundId = roundIdByCat.get(p.role) ?? firstRoundId;
      const isFirst: boolean = firstLivePlayerId === null && p.role === 'batsman';

      const [apRes]: any = await conn.query(
        `INSERT INTO auction_players (
          auction_session_id, player_id, player_type, category, round_id, queue_position,
          base_price, auction_status, started_at
        ) VALUES (?, ?, 'REGULAR', ?, ?, ?, 100, ?, ?)`,
        [sessionId, reg.id, p.role, roundId, qPos++, isFirst ? 'LIVE' : 'QUEUED', isFirst ? new Date() : null]
      );

      if (isFirst) {
        firstLivePlayerId = Number(apRes.insertId);
      }
    }

    await conn.query(
      `UPDATE auction_sessions SET current_round_id = ?, current_player_id = ? WHERE id = ?`,
      [firstRoundId, firstLivePlayerId, sessionId]
    );

    await conn.commit();
    console.log(`[SeedAuction] Seeded ${EXCEL_PLAYERS.length} Excel players, 6 SOLD Icon players, 5,000-point purses, and 6 Team Owner logins!`);
    console.log('[SeedAuction] Team Owner logins (password: Team@BPL10):');
    for (const i of ICON_ASSIGNMENTS) {
      console.log(`  - ${i.ownerEmail} (${i.ownerName} - ${i.teamCode})`);
    }
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

run()
  .then(() => {
    console.log('[SeedAuction] Completed successfully on DB:', env.db.name);
    process.exit(0);
  })
  .catch((err) => {
    console.error('[SeedAuction] Failed:', err);
    process.exit(1);
  });
