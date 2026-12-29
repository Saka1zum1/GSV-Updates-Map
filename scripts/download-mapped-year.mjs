// Local input only. Never distribute raw data with the public report.
import fs from 'node:fs';
const dir = 'src/content/year-in-review/2026/raw';
const start = (year, month = 0) => Date.UTC(year, month, 1) / 1000;
const end = Math.min(start(2027), Math.floor(Date.now() / 86400000) * 86400);
async function load(table, range = '') {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`https://vs-update-map.netlify.app/.netlify/functions/getData?table=${table}${range}`,
        {signal: AbortSignal.timeout(60000)});
      if (!res.ok) throw new Error(`${table} ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length >= 12000 || !rows.length) throw new Error(`Incomplete ${table} ${range}`);
      for (const row of rows) {
        for (const key of ['id','message_id','author_id','pinpoint_id']) {
          if (typeof row[key] === 'number' && !Number.isSafeInteger(row[key])) throw new Error('Unsafe integer');
        }
      }
      return rows;
    } catch (error) {
      if (attempt >= 2) throw error;
    }
  }
}

// since/before filters spot_date (possibly null or years older), not report_time.
const archive = await load('spots');
const spots = archive.filter(r => r.report_time >= start(2026) && r.report_time < end);
const prior = new Set(archive.filter(r => r.report_time >= start(2025) && r.report_time < start(2026)).map(r => r.author_id));
console.log('Sightings:', spots.length);
const updates = [];
for (let month = 0; month < 24; month += 3) {
  const buckets = await Promise.all([month,month+1,month+2].map(async i => {
    const since = start(2025, i);
    const before = Math.min(start(2025, i+1), end) - 1;
    if (since > before) return [];
    const rows = await load('update_reports', `&since=${since}&before=${before}`);
    if (rows.some(r => !(r.report_time >= since && r.report_time <= before))) throw new Error('Date mismatch');
    return rows;
  }));
  console.log('Quarter', month / 3 + 1, buckets.map(a => a.length));
  if (month < 12) buckets.flat().forEach(r => prior.add(r.author_id));
  else updates.push(...buckets.flat());
}
const keep = ({id,message_id,author_id,pinpoint_id,report_time,country,region,location,panoId,types,camera,spot_date}) =>
  ({id,message_id,author_id,pinpoint_id,report_time,country,region,location,panoId,types,camera,spot_date});
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(`${dir}/mapped.json`, JSON.stringify({
  end, prior:[...prior], updates:updates.map(keep), spots:spots.map(keep)
}));
