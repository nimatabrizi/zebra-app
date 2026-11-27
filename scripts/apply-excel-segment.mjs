/**
 * Excel LUXURY/TİCARİ → profiles.segment
 * Önkoşul: 20261127_profiles_segment.sql uygulanmış olmalı.
 *
 *   node scripts/apply-excel-segment.mjs "/path/to/zeb.xlsx"
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';

function loadEnv(filePath) {
  return Object.fromEntries(
    fs
      .readFileSync(filePath, 'utf8')
      .split(/\n/)
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=');
        let k = l.slice(0, i).trim();
        let v = l.slice(i + 1).trim();
        if (
          (v.startsWith('"') && v.endsWith('"')) ||
          (v.startsWith("'") && v.endsWith("'"))
        ) {
          v = v.slice(1, -1);
        }
        return [k, v];
      })
  );
}

function normalizeTurkish(value) {
  return String(value ?? '')
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function profileNameKey(value) {
  return normalizeTurkish(value)
    .split(' ')
    .filter((token) => !['dr', 'prof', 'doc'].includes(token))
    .join(' ');
}

function normalizeSegment(value) {
  const key = normalizeTurkish(value).replace(/\s+/g, '');
  if (key === 'luxury') return 'LUXURY';
  if (key === 'ticari') return 'TİCARİ';
  return null;
}

const excelPath = process.argv[2];
if (!excelPath || !fs.existsSync(excelPath)) {
  console.error('Kullanım: node scripts/apply-excel-segment.mjs <excel.xlsx>');
  process.exit(1);
}

const env = loadEnv(path.resolve(process.cwd(), '.env.local'));
const sb = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const probe = await sb.from('profiles').select('id,segment').limit(1);
if (probe.error) {
  console.error(
    'segment kolonu yok veya okunamadı. Önce migration çalıştırın:',
    probe.error.message
  );
  process.exit(1);
}

const { data: profiles, error: profilesError } = await sb
  .from('profiles')
  .select('id,tam_isim')
  .limit(5000);
if (profilesError) {
  console.error(profilesError.message);
  process.exit(1);
}

const byKey = new Map();
for (const p of profiles || []) {
  byKey.set(profileNameKey(p.tam_isim), p);
}

const wb = XLSX.readFile(excelPath);
const rows = [];
for (const sheetName of ['360', '360 PLUS']) {
  if (!wb.Sheets[sheetName]) continue;
  for (const row of XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
    defval: null,
    raw: false,
  })) {
    if (!row['AD SOYAD']) continue;
    const segment = normalizeSegment(row['LUXURY/TİCARİ']);
    if (!segment) continue;
    rows.push({ name: row['AD SOYAD'], segment });
  }
}

let updated = 0;
const missing = [];
for (const row of rows) {
  let profile = byKey.get(profileNameKey(row.name));
  if (!profile) {
    const tokens = profileNameKey(row.name).split(' ').filter(Boolean);
    if (tokens.length >= 2) {
      const soft = [...byKey.values()].filter((p) => {
        const pt = profileNameKey(p.tam_isim).split(' ').filter(Boolean);
        return (
          pt[0] === tokens[0] && pt[pt.length - 1] === tokens[tokens.length - 1]
        );
      });
      if (soft.length === 1) profile = soft[0];
    }
  }
  if (!profile) {
    missing.push(row.name);
    continue;
  }
  const { error } = await sb
    .from('profiles')
    .update({ segment: row.segment })
    .eq('id', profile.id);
  if (error) {
    console.error(profile.tam_isim, error.message);
    continue;
  }
  updated += 1;
  console.log(`${profile.tam_isim} → ${row.segment}`);
}

console.log(
  JSON.stringify({ total: rows.length, updated, missing }, null, 2)
);
