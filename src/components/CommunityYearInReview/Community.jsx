import { useState } from 'react';
import { Choices, Count, countryName, dateLabel, format, percent, Sources } from './Elements';

const dayIndex = date => Math.round((Date.parse(date) - Date.UTC(2026, 0, 1)) / 86400000);
const dateAt = i => dateLabel(Date.UTC(2026, 0, i + 1));
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const monthName = i => new Date(Date.UTC(2026, i, 1)).toLocaleString('en-US', {month:'long', timeZone:'UTC'});

export function Pulse({ report: { time, events, meta } }) {
  const [index, setIndex] = useState(dayIndex(events.december.date));
  const [quarterly, setQuarterly] = useState(false);
  const [links, spots, members, code, count] = time.days[index];
  const max = Math.max(...time.days.map(([u, s]) => u + s));
  const volumes = time.months.map(m => m.updates);
  const busiest = volumes.indexOf(Math.max(...volumes));
  const quiet = volumes.indexOf(Math.min(...volumes));
  const month = new Date(Date.UTC(2026, 0, index + 1)).getUTCMonth();
  const q = Math.floor(month / 3);
  const period = quarterly ? time.quarters[q] : time.months[month];
  const total = time.days.length;
  return <section className="yr-pad yr-pulse" id="pulse">
    <div className="yr-grid">
      <div data-reveal>
        <div className="yr-label">Reporting rhythm / January 1 – {dateLabel(meta.through)}</div>
        <h2>The shape<br />of <em>a year.</em></h2>
      </div>
      <article>
        <p>{monthName(busiest)} was our busiest month for Google Street View updates ({format(volumes[busiest])}), {monthName(quiet)} the quietest ({format(volumes[quiet])}). Zoom in to a single day and a different story appears.</p>
        <p>On December 4, Mexico, Romania and Thailand accounted for {events.december.count} of {events.december.globalCount} Google Street View updates. Across quieter stretches the log kept moving, too. Our longest unbroken run of posts was <b>{time.longest} days</b>.</p>
        <Sources ids={['december']} />
      </article>
    </div>
    <div className="yr-sound" data-reveal>
      <div className="yr-spread">
        <strong>{dateAt(index)}</strong>
        <div><i />{links} Google Street View updates <i />{spots} car spottings · {members} authors</div>
        <span>{code && `Most updates: ${countryName(code)} · ${count}`}</span>
      </div>
      <div className="yr-wave">
        <svg viewBox={`0 0 ${total} 100`} preserveAspectRatio="none" aria-hidden>
          {time.days.map(([u, s], i) => <g key={i} opacity={i === index ? 1 : .82}>
            <rect x={i} y={100 - u / max * 100} width=".78" height={u / max * 100} fill="#1c6056" />
            <rect x={i} y={100 - (s + u) / max * 100} width=".78" height={s / max * 100} fill="#c65a32" />
          </g>)}
        </svg>
        <div className="yr-needle" style={{ left: `${(index + .5) / total * 100}%` }} />
        <input type="range" aria-label="Inspect a day in 2026" min="0" max={total - 1} value={index}
          aria-valuetext={`${dateAt(index)}, ${links} Google Street View updates and ${spots} car spottings by ${members} authors`}
          onChange={e => setIndex(Number(e.target.value))} />
      </div>
      <div className="yr-months">
        {months.map((m, i) => <button key={m} onClick={() => setIndex(dayIndex(Date.UTC(2026, i, 1)))}
          aria-label={m} aria-pressed={i === month}>{m[0]}<span>{m.slice(1)}</span></button>)}
      </div>
      <div className="yr-spread">
        <Choices label="Aggregate reports by" items={['Month', 'Quarter']} selected={+quarterly} onChange={i => setQuarterly(!!i)} />
        <div className="yr-jumps">
          {['georgia', 'balkans', 'uruguay', 'december'].map(id =>
            <button key={id} onClick={() => setIndex(dayIndex(events[id].date))}>{dateLabel(events[id].date)}</button>)}
        </div>
      </div>
      <p><b>{quarterly ? `Q${q + 1}` : monthName(month)}{month === 11 || (quarterly && q === 3) ? ` · to ${dateLabel(meta.through)}` : ''}</b>
        {' · '}{format(period.updates)} Google Street View updates ({percent(period.small, period.updates)} tagged Smallcam) and {format(period.spots)} car spottings.
        {' '}{period.members} authors, including {period.returning} also seen in 2025. {period.paired} car spottings pinpointed by someone else.</p>
    </div>
  </section>;
}

const groups = ['1 post', '2–9', '10–49', '50–199', '200+'];
export function People({ report: { totals, people, response, geo, time } }) {
  const [band, setBand] = useState(0);
  const [mode, setMode] = useState(0);
  const dots = people.bands.flatMap((n, i) => Array(n).fill(i));
  const region = geo.countries.find(c => c.code === 'ID');
  const peak = time.quarters.map(p => p.paired);
  const records = [response.current, response.archive, { total: totals.spots, paired: totals.paired }];
  const { total, paired } = records[mode];
  return <>
    <section className="yr-pad yr-paper yr-grid yr-people" id="people">
      <article data-reveal>
        <div className="yr-label">Behind the pins / Contributors</div>
        <h2><Count value={totals.members} /> ways<br />to <em>show up.</em></h2>
        <p>A single message can carry a whole run of panoramas. Count posts instead of Google Street View updates and you can see both the regulars and the people who stopped by once.</p>
        <p>Ten authors wrote {percent(people.topTen, people.messages)} of the {format(people.messages)} posts we can attribute. But take away everyone who posted just once and {people.bands[0]} voices disappear.</p>
        <p>We recognised {totals.returning} authors from the 2025 log. The other {totals.members - totals.returning} weren’t in that record. They may be new here, or simply back after a break.</p>
        <p>{people.both} contributed both Google Street View updates and car spottings. And there was another way to take part without starting a post at all.</p>
      </article>
      <div className="yr-stars">
        <svg viewBox="-180 -180 360 360" aria-hidden>
          {[62, 115, 167].map(r => <circle key={r} r={r} fill="none" stroke="currentColor" strokeDasharray="1 6" opacity=".4" />)}
          {dots.map((group, i) => {
            const angle = i * 2.39996;
            const radius = Math.sqrt((i + 1) / dots.length) * 165;
            return <circle key={i} cx={radius * Math.cos(angle)} cy={radius * Math.sin(angle)}
              r={group === band ? 6 : 3} fill={group === band ? '#b64824' : '#94afa0'} />;
          })}
        </svg>
        <div aria-live="polite"><b>{people.bands[band]} authors</b> · One dot per author, grouped by posts</div>
        <Choices label="Posts by each author" items={groups} selected={band} onChange={setBand} />
      </div>
    </section>
    <section className="yr-pad yr-grid yr-relay" id="relay">
      <div className="yr-pair">
        <Choices items={['Dated 2026', 'Earlier', 'All posts']} label="Car spottings by date" selected={mode} onChange={setMode} />
        <svg viewBox="0 0 440 270" role="img" aria-label={`${paired} of ${total} car spotting posts have a different pinpoint author`}>
          {[0, 1].map(i => <g key={i} transform={`translate(${70 + i * 300} 135)`}>
            {[20, 40, 61].map(r => <circle key={r} r={r} fill="none" stroke="currentColor" opacity=".22" />)}
            <circle r="7" fill="currentColor" />
          </g>)}
          {Array.from({ length: 100 }, (_, i) => {
            const y = (i % 2 ? -1 : 1) * (i + 1) * 1.6;
            return <path key={i} d={`M70 135 Q220 ${135 + y} 370 135`} fill="none" stroke="currentColor"
              opacity={i < Math.round(100 * paired / total) ? .85 : .055} />;
          })}
          <text x="70" y="235">Reporter</text><text x="370" y="235">Locator</text>
        </svg>
        <div aria-live="polite"><strong>{percent(paired, total)}</strong> · {format(paired)} of {format(total)} car spottings</div>
        <small>One illuminated strand ≈ one percentage point</small>
      </div>
      <article data-reveal>
        <div className="yr-label">The handoff / Pinpointing</div>
        <h2>A second<br /><em>pair of eyes.</em></h2>
        <p>Someone posts a photo of the car. Where was it? A road marking, a turn, the angle of a shopfront. Sometimes the link that puts the photo on the map comes from another person in the thread.</p>
        <p>We can see {totals.paired} of those handoffs, involving {response.helpers} locators and {response.pairs} different pairs. {response.repeat} pairs did it more than once. In Indonesia alone, a second person placed {region.paired} of {region.spots} car spottings.</p>
        <p>The busiest quarter for handoffs was Q{peak.indexOf(Math.max(...peak)) + 1} ({Math.max(...peak)}). Compare this year’s car spottings with the older ones: older entries usually credit the poster. The log can’t tell us who else helped.</p>
      </article>
    </section>
  </>;
}
