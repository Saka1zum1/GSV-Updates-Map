import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { handler } = require('../functions/getCommunityAnnualReport.js');
const report = require('../src/content/year-in-review/2026/report.json');
const { meta, totals, response, time, people, geo, events } = report;
const sum = (arr, fn) => arr.reduce((total, item) => total + fn(item), 0);
assert.equal(meta.year, 2026);
assert.equal(meta.version, '2.0');
assert.equal(time.days.length, (Date.parse(meta.through) - Date.UTC(2026, 0, 1)) / 86400000 + 1);
assert.equal(sum(time.days, day => day[0]), totals.updates);
assert.equal(sum(time.days, day => day[1]), totals.spots);
for (const periods of [time.quarters, time.months]) {
  for (const key of ['updates', 'spots', 'paired', 'small']) {
    assert.equal(sum(periods, p => p[key]), totals[key], key);
  }
}
assert.equal(response.current.total + response.archive.total + response.unknown, totals.spots);
assert.equal(sum(people.bands, n => n), totals.members);
assert.equal(geo.countries.length, totals.countries);
assert.equal(sum(geo.cells, c => c[4] + c[5]), totals.mapped);
assert.equal(sum(geo.countries, c => c.updates + c.spots) + totals.uncoded, totals.updates + totals.spots);
assert.equal(new Set(events.stops.map(stop => stop.pano)).size, 6);
assert.doesNotMatch(JSON.stringify(report), /"(?:author|author_id|pinpoint_id|message_id|channel_id|source_link)"/);
const path = 'src/content/year-in-review/2026/raw/mapped.json';
if (meta.source === 'map' && existsSync(path)) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const all = [...data.updates, ...data.spots];
  assert.ok(all.every(row => row.report_time >= 1767225600 && row.report_time < data.end));
  const authors = new Set(all.map(r => r.author_id).filter(Boolean));
  assert.equal(authors.size, totals.members);
  assert.equal([...authors].filter(id => data.prior.includes(id)).length, totals.returning);
  assert.equal(new Set(data.updates.map(r => r.message_id)).size, totals.posts);
  assert.equal(data.spots.filter(r => r.pinpoint_id && r.pinpoint_id !== r.author_id).length, totals.paired);
  for (const [name, codes] of Object.entries({georgia:['GE'], kosovo:['XK'], uruguay:['UY'], balkans:['RS','MK','ME','AL']})) {
    const event = events[name];
    const selected = data.updates.filter(r => codes.includes(r.country)
      && new Date(r.report_time * 1000).toISOString().startsWith(event.date));
    assert.equal(selected.length, event.count);
    assert.equal(new Set(selected.map(r => r.author_id)).size, event.members);
  }
}
// No connection: check the actual published fallback and reject partial year strings.
delete process.env.MYSQL_HOST;
assert.equal((await handler({queryStringParameters:{year:'2026extra'}})).statusCode, 404);
assert.deepEqual(JSON.parse((await handler({})).body), report);
console.log('Verified', meta.source, meta.through, totals);
