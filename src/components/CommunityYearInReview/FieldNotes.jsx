import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { crossings, watchlist } from '../../content/year-in-review/2026/editorial';
import { Choices, Count, dateLabel, format, Photograph, Sources } from './Elements';

export function Archive({ report: { response, totals, geo } }) {
  const [year, setYear] = useState(2007);
  const years = response.years.filter(([y]) => y < 2026);
  const max = Math.max(...years.map(([, n]) => n));
  const count = years.find(([y]) => y === year)?.[1] || 0;
  return <section id="archive" className="yr-pad yr-grid yr-paper">
    <article data-reveal>
      <div className="yr-label">January — Spring / The archive</div>
      <h2>One pin.<br /><em>Two dates.</em></h2>
      <p>On February 16, word came that Google would drive Guatemala again. That same day, a very different entry landed on our map: a US car spotting dated October 14, 2007.</p>
      <p>That’s what makes reading our map a little like travelling in two directions. We watch for the next car. We also go back and put a pin on a road someone photographed years ago.</p>
      <p>On February 26, a community member spotted a Smallcam in Antigua, outside the original driving list. The car spotting reached our log the next day. Reports came in from Lake Atitlán, too. By our cutoff we had {geo.countries.find(c => c.code === 'GT').spots} car spottings in Guatemala. A lead, a car spotting and a blue line you can actually enter are three different milestones.</p>
      <a className="yr-link" target="_blank" rel="noreferrer" href="https://bsky.app/profile/virtualstreets.org/post/3mfuev63yms2w">Antigua report · Posted Feb 27 <ArrowUpRight size={16} /></a>
      <Sources ids={['guatemala', 'collection']} />
    </article>
    <div className="yr-vintage" data-reveal>
      <div className="yr-label">Car spottings posted in 2026 · by spotting year</div>
      <strong><Count value={response.archive.total} /></strong>
      <p>of {format(totals.spots)} car spottings carried an earlier date. Compare that with {format(response.current.total)} dated this year.</p>
      <div className="yr-negatives" role="group" aria-label="Historic car spottings by year">
        {years.map(([y, n]) => <button key={y} aria-label={`${y}: ${n} car spottings`} aria-pressed={year === y}
          onClick={() => setYear(y)} onPointerEnter={() => setYear(y)} onFocus={() => setYear(y)}>
          <i style={{ height: `${n / max * 97}%` }} />
        </button>)}
      </div>
      <div className="yr-spread"><span>2007</span><b aria-live="polite">{year} · {count} car spottings</b><span>2025</span></div>
      <small>{response.unknown} missing or implausible dates are set aside. These are dates in reports, not verified shutter times.</small>
    </div>
  </section>;
}

export function Crossings({ report }) {
  const scenes = crossings(report);
  const [active, setActive] = useState(0);
  const root = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setActive(Number(e.target.dataset.scene)); });
    }, { rootMargin: '-36% 0px -36% 0px' });
    root.current.querySelectorAll('[data-scene]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return <section ref={root} id="crossings">
    <nav className="yr-stations" aria-label="Field notes timeline">
      {scenes.map(({ id, label }, i) => <a key={id} href={`#${id}`} aria-current={i === active ? 'step' : undefined}>
        <i />{label}
      </a>)}
    </nav>
    {scenes.map(({ id, place, title, refs, text, event }, i) => {
      const detail = report.events[event];
      return <div key={id} id={id} className="yr-scene" data-scene={i}>
        <Photograph id={id} />
        <article data-reveal>
          <div className="yr-label">{place}</div>
          <h2>{title}</h2>
          {text.map(p => <p key={p}>{p}</p>)}
          {detail && <details>
            <summary>Compare the weeks around {dateLabel(detail.date)}</summary>
            <div className="yr-comparison">{detail.before} <ArrowUpRight /> {detail.after}</div>
            <small>Google Street View updates in {event === 'balkans' ? 'the four countries' : place.split(' & ').at(-1)}, seven days before vs. seven days starting {dateLabel(detail.date)} UTC. A change in reporting, not a measure of kilometres filmed.</small>
          </details>}
          <Sources ids={refs} />
          {id === 'georgia' && <a className="yr-link" href="https://blog.google/products-and-platforms/products/maps/georgia-street-view/" target="_blank" rel="noreferrer">
            Google’s announcement <ArrowUpRight size={16} />
          </a>}
        </article>
      </div>;
    })}
  </section>;
}

export function Horizon({ report }) {
  const [topic, setTopic] = useState(0);
  const [status, title, text, refs] = watchlist[topic];
  const current = code => report.geo.countries.find(c => c.code === code)?.current;
  return <section id="horizon" className="yr-horizon">
    <div className="yr-horizon-visual">
      <Photograph id="laos" />
      <div data-reveal>
        <div className="yr-label">Looking ahead / Luang Prabang, Laos</div>
        <h2>Where will the line <em>go next?</em></h2>
      </div>
    </div>
    <div className="yr-horizon-body">
      <article>
        <div className="yr-label">The 2027 watchlist</div>
        <h2>Still <em>watching.</em></h2>
        <p>In January, our watchlist named Georgia, Kosovo and Kuwait. We can now follow roads in the first two. For Kuwait, November brought a contractor’s account of filming, but no date we can put on a public release.</p>
        <Sources ids={['hopes', 'gulf']} />
      </article>
      <div className="yr-watch">
        <Choices items={['Jamaica & Laos', 'Armenia', 'Smallcam']} selected={topic} label="2027 questions" onChange={setTopic} />
        <article key={topic} className="yr-enter" aria-live="polite">
          <div className="yr-label">{status}</div>
          <h3>{title}</h3>
          <p>{text}</p>
          {!topic && <p>Our log has {current('JM')} Jamaican and {current('LA')} Lao car spottings dated this year. A Lao Statistics Bureau employee also described a December 2026–January 2027 window for driving in Atsaphangthong. That’s a reported collection plan, not a release date.</p>}
          <Sources ids={refs} />
        </article>
      </div>
    </div>
    <div className="yr-finale" data-reveal>
      <p>Thank you to everyone who posted, pinpointed, or checked an old date.</p>
      <h2>See you <em>on the map.</em></h2>
      <a className="yr-cta" href="/">Explore the live map <ArrowUpRight /></a>
      <a className="yr-link" href="/year-in-review/2026/me">Your 2026 Wrapped</a>
      <a href="#notes" className="yr-link">Sources & methods <ArrowDown size={17} /></a>
    </div>
  </section>;
}
