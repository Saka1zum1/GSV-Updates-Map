import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { sources } from '../../content/year-in-review/2026/editorial';
import edition from '../../content/year-in-review/2026/report.json';
import { Archive, Crossings, Horizon } from '../../components/CommunityYearInReview/FieldNotes';
import { People, Pulse } from '../../components/CommunityYearInReview/Community';
import { dateLabel, format } from '../../components/CommunityYearInReview/Elements';
import Navigation from '../../components/CommunityYearInReview/Navigation';
import Atlas from '../../components/CommunityYearInReview/Atlas';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces/wght-italic.css';
import '../../styles/community-yir.css';

function Opening({ report: { totals, meta } }) {
  return <section id="opening" className="yr-cover">
    <div className="yr-mountains">
      <img src="/assets/yir/road.webp" alt="" fetchpriority="high" onError={e => { e.target.hidden = true; }} />
      <svg viewBox="0 0 1024 576" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path pathLength="1" d="M837 585 C835 513 781 464 735 417 S733 360 718 339 S650 310 693 289 S659 266 682 258 S676 248 639 239 Q598 232 638 221" />
        <circle cx="638" cy="221" r="4" /><circle cx="638" cy="221" r="12" />
      </svg>
    </div>
    <div className="yr-title">
      <div className="yr-label">2026 <span /> Community Year in Review</div>
      <h1>The roads<br /><em>between us.</em></h1>
      <p>{totals.members} contributors. {format(totals.updates)} Google Street View updates.<br />One year of following the blue lines together.</p>
      <a className="yr-cta" href="#archive">Begin the journey <ArrowDown size={21} /></a>
    </div>
    <div className="yr-cover-foot">
        <a href="#notes">Through {dateLabel(meta.through)}, 2026 UTC · {meta.source === 'map' ? 'Mapped posts' : 'Database edition'}</a>
      <Link className="yr-cover-me" to="/year-in-review/2026/me">Your 2026 Wrapped</Link>
      <span>Cover · AI landscape</span>
    </div>
  </section>;
}

function Notes({ report: { meta, totals, time } }) {
  return <section id="notes" className="yr-pad yr-paper yr-notes">
    <div className="yr-spread"><h3>Sources & methods</h3><a className="yr-circle" href="#opening" aria-label="Back to opening"><ArrowUp /></a></div>
    <p>January 1 – {dateLabel(meta.through)}, 2026 UTC. {meta.source === 'map'
      ? 'This edition uses the public VirtualStreets updates map. Entries without locations are absent. It is not a count of all Discord activity.'
      : 'This edition includes database records even when no location is available.'}</p>
    <div className="yr-notes-grid">
      <div>
        <div className="yr-label">What did we count?</div>
        <p>We select posts by Unix report time, not capture or publication date. {format(totals.updates)} Google Street View updates (unique row IDs) came from {format(totals.posts)} messages and reference {format(totals.panos)} distinct panorama IDs. A panorama is not a unique physical place. Camera tags smallcam and newsmallcam count once per row.</p>
        <p>{format(totals.spots)} car spottings are distinct posts. We group their reported dates by year, excluding missing dates, dates before 2007 and those more than a day after posting. A handoff requires different valid author and pinpoint IDs. It measures recorded credit, not response time, reactions or all help received. Pairs are unordered.</p>
        <p>Contributors are distinct posting accounts across both logs. Missing IDs are excluded from author counts. Returning means also posting in calendar 2025 under the same selection rules. {time.days.filter(([u,s]) => u + s).length} UTC days contained a Google Street View update or car spotting.</p>
        <p>We count distinct two-letter country and territory codes, excluding {totals.uncoded} uncoded rows. The globe groups {format(totals.mapped)} valid points into one-degree cells by code and quarter, excluding (0,0) and out-of-range coordinates. The six stops use the northernmost geotagged Google Street View panoramas in five selected countries and the southernmost in Chile. Google may replace imagery.</p>
      </div>
      <div>
        <div className="yr-label">Reporting & photographic credits</div>
        <p>Dates on field-note links are publication dates. A first report marks what was visible in this log, not the start of a discussion or the exact moment Google switched on coverage.</p>
        <p>The opening is an AI-generated landscape, not a real route. The five location photographs illustrate places, not the 2026 drives. Each is linked to its original, converted to WebP and displayed cropped under the credited licence. Geography: Natural Earth. Country flags use the same Twemoji emoji font as the live map.</p>
      </div>
    </div>
    <div className="yr-notes-refs">
      {Object.values(sources).map(slug => <a className="yr-ref" href={`https://virtualstreets.org/index.php/2026/${slug}/`}
        key={slug} target="_blank" rel="noreferrer">{slug.slice(0, 5)} · {slug.slice(6).replaceAll('-', ' ')}</a>)}
    </div>
  </section>;
}

export default function CommunityYearInReviewPage() {
  const { year } = useParams();
  const [report, setReport] = useState(edition);
  const musicRef = useRef(null);

  useEffect(() => {
    const start = () => musicRef.current?.play?.();
    const timer = setTimeout(start, 400);
    const unlock = () => start();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  useEffect(() => {
    const title = document.title;
    document.title = 'The roads between us · VirtualStreets 2026';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    if (year === '2026' && !import.meta.env.DEV) {
      fetch('/.netlify/functions/getCommunityAnnualReport?year=2026', { signal: controller.signal })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.meta?.version === '2.0' && data.meta.year === 2026 && data.meta.source === 'database'
            && data.meta.through >= edition.meta.through && data.events?.stops?.length
            && data.geo?.cells?.length && data.time?.quarters?.length === 4 && data.response?.years && data.people?.bands) {
            setReport(data);
          }
        })
        .catch(() => { /* The signed-off local edition remains readable offline. */ });
    }
    return () => { clearTimeout(timer); controller.abort(); document.title = title; };
  }, [year]);
  if (year !== '2026') return <main className="yr yr-pad"><h2>Edition unavailable</h2>
    <Link to="/year-in-review/2026">Open the 2026 review</Link></main>;
  return <main className="yr">
    <Navigation musicRef={musicRef} />
    <Opening report={report} />
    <Archive report={report} />
    <Crossings report={report} />
    <Pulse report={report} />
    <Atlas report={report} />
    <People report={report} />
    <Horizon report={report} />
    <Notes report={report} />
  </main>;
}
