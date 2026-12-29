import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Expand, X } from 'lucide-react';
import { sources } from '../../content/year-in-review/2026/editorial';
import photographs from '../../content/year-in-review/2026/photographs.json';

export const format = n => n.toLocaleString('en-US');
export const percent = (n, total) => total ? `${(100 * n / total).toFixed(1)}%` : '—';
export const dateLabel = date => new Date(date).toLocaleDateString('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric',
});
const names = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = code => code === 'XK' ? 'Kosovo' : names.of(code);
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Count({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function draw(now) {
        const t = Math.min(1, (now - start) / 820);
        ref.current.textContent = format(Math.round(value * (1 - (1 - t) ** 4)));
        if (t < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    });
    observer.observe(ref.current);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span><span className="sr-only">{format(value)}</span><span aria-hidden ref={ref}>{format(value)}</span></span>;
}

export function Sources({ ids }) {
  return <div className="yr-sources">
    <span>Field notes</span>
    {ids.map(id => <a key={id} target="_blank" rel="noreferrer"
      aria-label={`VirtualStreets: ${sources[id].slice(6).replaceAll('-', ' ')}`}
      href={`https://virtualstreets.org/index.php/2026/${sources[id]}/`}>
      {dateLabel(`2026-${sources[id].slice(0, 5).replace('/', '-')}`)} <ArrowUpRight size={14} />
    </a>)}
  </div>;
}

export function Choices({ items, selected, onChange, label }) {
  return <div role="group" aria-label={label} className="yr-choices">
    {items.map((item, index) => <button key={item} aria-pressed={selected === index}
      onClick={() => onChange(index)}>{item}</button>)}
  </div>;
}

export function Photograph({ id }) {
  const photo = photographs.find(p => p.id === id);
  const [failed, setFailed] = useState(false);
  const dialog = useRef(null);
  const credit = <figcaption>
    {photo.caption} <span>·</span> <a target="_blank" rel="noreferrer" href={photo.url}>{photo.author}</a>
    {' / '}<a target="_blank" rel="noreferrer" href={photo.licenseUrl}>{photo.license}</a>
  </figcaption>;
  const src = `/assets/yir/places/${photo.file}`;
  return <figure className="yr-photo">
    {!failed && <>
      <img src={src} alt={photo.caption} loading="lazy" decoding="async" onError={() => setFailed(true)} />
      <button className="yr-circle" aria-label={`Enlarge: ${photo.caption}`} onClick={() => dialog.current.showModal()}>
        <Expand size={18} />
      </button>
      <dialog ref={dialog} aria-label={photo.caption} onClick={e => {
        if (e.target === dialog.current) dialog.current.close();
      }}>
        <button className="yr-circle" aria-label="Close photograph" onClick={() => dialog.current.close()}><X /></button>
        <img src={src} alt={photo.caption} loading="lazy" />
        {credit}
      </dialog>
    </>}
    {failed && <span>Photograph unavailable · See original below</span>}
    {credit}
  </figure>;
}
