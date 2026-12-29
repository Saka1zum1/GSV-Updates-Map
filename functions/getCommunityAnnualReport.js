const mysql = require('mysql2/promise');
const snapshot = require('../src/content/year-in-review/2026/report.json');

// Only serve the reviewed edition or a newer full export of the same contract.
// Prior versions included editorial overrides and unfiltered source URLs.
function matchesShape(value, sample) {
  if (sample == null) return true;
  if (Array.isArray(sample)) return Array.isArray(value) && value.length > 0;
  if (typeof sample !== 'object') return typeof sample === typeof value;
  return value && Object.keys(sample).every(k => matchesShape(value[k], sample[k]));
}

function ready(report) {
  return report?.meta?.year === 2026 && report.meta.version === '2.0'
    && report.meta.source === 'database' && report.meta.through >= snapshot.meta.through
    && report.meta.through <= '2026-12-31' && matchesShape(report, snapshot)
    && report.time.months.length === 12 && report.time.quarters.length === 4
    && report.time.days.length === (Date.parse(report.meta.through) - Date.UTC(2026, 0, 1)) / 86400000 + 1
    && report.geo.cells.every(cell => Array.isArray(cell) && cell.length === 6)
    && report.events.stops.every(stop => Array.isArray(stop.xy) && stop.xy.length === 2)
    && !/"(?:author_id|message_id|pinpoint_id|author|channel_id)"\s*:/.test(JSON.stringify(report));
}

exports.handler = async event => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300, s-maxage=3600' };
  if ((event.queryStringParameters?.year ?? '2026') !== '2026') {
    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Edition unavailable' }) };
  }
  let report = snapshot;
  let connection;
  try {
    if (process.env.MYSQL_HOST) {
      connection = await mysql.createConnection({
        host: process.env.MYSQL_HOST, port: Number(process.env.MYSQL_PORT || 15700),
        user: process.env.MYSQL_USER || 'mysql', password: process.env.MYSQL_PASSWORD,
        database: process.env.MYSQL_DATABASE || 'default', connectTimeout: 2200
      });
      const [rows] = await connection.execute(
        'SELECT content FROM community_annual_reports WHERE year = ?', [2026]);
      const content = rows[0]?.content;
      const cached = typeof content === 'string' ? JSON.parse(content) : content;
      if (ready(cached)) report = cached;
    }
  } catch (error) {
    console.warn('Using the published map edition:', error.code || 'invalid cache');
  } finally {
    if (connection) await connection.end().catch(() => connection.destroy());
  }
  return { statusCode: 200, headers, body: JSON.stringify(report) };
};
