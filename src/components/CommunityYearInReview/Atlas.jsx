import { useEffect, useMemo, useRef, useState } from 'react';
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import earth from 'world-atlas/land-110m.json';
import { ArrowUpRight, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { getFlagEmoji } from '../../utils/flagEmoji.js';
import { Choices, Count, countryName, dateLabel, format, percent, reducedMotion } from './Elements';

const land = feature(earth, earth.objects.land);
const grid = geoGraticule10();
const clamp = v => Math.max(-83, Math.min(83, v));
const degrees = v => v * Math.PI / 180;
const coordinate = ([x, y]) => `${Math.abs(y).toFixed(3)}° ${y >= 0 ? 'N' : 'S'}  ${Math.abs(x).toFixed(3)}° ${x >= 0 ? 'E' : 'W'}`;

function Globe({ cells, target, code, layer }) {
  const canvas = useRef(null);
  const center = useRef([4, 25]);
  const drag = useRef(null);
  const paint = useRef(null);
  const flight = useRef(null);
  const [home, setHome] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const projection = geoOrthographic().scale(300).translate([320, 320]).precision(.6);
    const path = geoPath(projection, ctx);
    const sites = cells.map(([country, x, y, , updates, spots]) => {
      const lat = degrees(y);
      return [country, [x, y], Math.cos(lat), Math.sin(lat), layer === 1 ? updates : layer === 2 ? spots : updates + spots, spots > updates];
    });
    function draw() {
      const [lon, lat] = center.current;
      projection.rotate([-lon, -lat]);
      ctx.setTransform(el.width / 640, 0, 0, el.height / 640, 0, 0);
      ctx.clearRect(0, 0, 640, 640);
      ctx.save();
      ctx.beginPath();
      ctx.arc(320, 320, 300, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#123f43';
      ctx.fillRect(0, 0, 640, 640);
      ctx.beginPath();
      path(land);
      ctx.fillStyle = '#43796b';
      ctx.fill();
      ctx.beginPath();
      path(grid);
      ctx.lineWidth = .7;
      ctx.strokeStyle = '#d5f2e323';
      ctx.stroke();
      const cos = Math.cos(degrees(lat)), sin = Math.sin(degrees(lat));
      const visible = ([x], c, s) => cos * c * Math.cos(degrees(x - lon)) + sin * s > 0;
      for (const [country, xy, c, s, weight, spot] of sites) {
        if (!weight || !visible(xy, c, s)) continue;
        const [x, y] = projection(xy);
        ctx.fillStyle = country === code ? '#fffbd3' : (layer === 2 || (!layer && spot)) ? '#88e4d0ad' : '#ffbc61bc';
        ctx.beginPath();
        ctx.arc(x, y, .85 + Math.log2(weight + 1) * .58, 0, Math.PI * 2);
        ctx.fill();
      }
      const shade = ctx.createRadialGradient(235, 185, 50, 320, 320, 305);
      shade.addColorStop(0, '#d7ffea15');
      shade.addColorStop(.6, '#00213100');
      shade.addColorStop(.96, '#00191cc0');
      shade.addColorStop(1, '#80c7b58a');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 640, 640);
      if (visible(target, Math.cos(degrees(target[1])), Math.sin(degrees(target[1])))) {
        const [x, y] = projection(target);
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    paint.current = draw;
    const resize = new ResizeObserver(() => {
      el.width = el.height = Math.min(1400, el.clientWidth * Math.min(devicePixelRatio, 2));
      draw();
    });
    resize.observe(el);
    const [x, y] = center.current;
    const delta = ((target[0] - x + 540) % 360 + 360) % 360 - 180;
    const start = performance.now();
    const reduced = reducedMotion();
    function fly(now) {
      const t = reduced ? 1 : Math.min(1, (now - start) / 900);
      const eased = 1 - (1 - t) ** 3;
      center.current = [x + delta * eased, y + (target[1] - y) * eased];
      draw();
      if (t < 1) flight.current = requestAnimationFrame(fly);
    }
    // Do not animate thousands of cells below the fold at page load.
    const visible = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      visible.disconnect();
      flight.current = requestAnimationFrame(fly);
    });
    visible.observe(el);
    return () => { visible.disconnect(); resize.disconnect(); cancelAnimationFrame(flight.current); };
  }, [cells, code, target, home, layer]);
  function turn(dx, dy) {
    cancelAnimationFrame(flight.current);
    center.current = [center.current[0] - dx, clamp(center.current[1] + dy)];
    flight.current = requestAnimationFrame(() => paint.current?.());
  }
  return <div className="yr-globe">
    <canvas ref={canvas} tabIndex={0} role="img" aria-label="Globe of reported locations. Drag or use arrow keys to turn."
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX, e.clientY];
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onPointerMove={e => {
        if (!drag.current) return;
        const ratio = 155 / e.currentTarget.clientWidth;
        turn((e.clientX - drag.current[0]) * ratio, (e.clientY - drag.current[1]) * ratio);
        drag.current = [e.clientX, e.clientY];
      }}
      onKeyDown={e => {
        const d = { ArrowRight: [15, 0], ArrowLeft: [-15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
        if (d) { e.preventDefault(); turn(...d); }
      }} />
    <button className="yr-circle" aria-label="Recenter globe" onClick={() => setHome(n => n + 1)}><RotateCcw size={18} /></button>
  </div>;
}

export default function Atlas({ report }) {
  const { geo, events: { stops }, totals } = report;
  const [index, setIndex] = useState(0);
  const [layer, setLayer] = useState(0);
  const [quarter, setQuarter] = useState(0);
  const [country, setCountry] = useState('');
  const stop = stops[index];
  const code = country || stop.code;
  const place = geo.countries.find(c => c.code === code);
  const annualCells = useMemo(() => {
    const bins = new Map();
    for (const cell of geo.cells) {
      const [id, x, y, , updates, spots] = cell;
      const key = `${id}:${x}:${y}`;
      const bin = bins.get(key);
      if (!bin) bins.set(key, [...cell]);
      else { bin[4] += updates; bin[5] += spots; }
    }
    return [...bins.values()];
  }, [geo]);
  const cells = useMemo(() => quarter ? geo.cells.filter(c => c[3] === quarter - 1) : annualCells, [quarter, geo, annualCells]);
  const target = useMemo(() => {
    if (!country) return stop.xy;
    const cell = annualCells.filter(c => c[0] === country).sort((a, b) => b[4] + b[5] - a[4] - a[5])[0];
    return cell ? [cell[1], cell[2]] : [0, 0];
  }, [country, stop, annualCells]);
  const top = [...geo.countries].sort((a, b) => b.updates - a.updates).slice(0, 5);
  const move = n => { setCountry(''); setIndex((index + stops.length + n) % stops.length); };
  return <section className="yr-pad yr-atlas" id="atlas">
    <div className="yr-grid">
      <article data-reveal>
        <div className="yr-label">The atlas / Reported locations</div>
        <h2><Count value={totals.countries} /> countries<br />& <em>territories.</em></h2>
        <p>Follow the pins from Alaska’s North Slope to the far south of Chile. Our five most reported countries account for {percent(top.reduce((n, c) => n + c.updates, 0), totals.updates)} of Google Street View updates. In {geo.countries.filter(c => !c.updates).length} places we had car spottings but no Google Street View updates at all.</p>
        <p>Smallcam tags went from {percent(report.time.quarters[0].small, report.time.quarters[0].updates)} of Google Street View updates in Q1 to {percent(report.time.quarters[3].small, report.time.quarters[3].updates)} in Q4. That’s a shift in what we reported, not a census of Google’s fleet.</p>
        <div className="yr-stop">
          <div className="yr-spread">
            <span key={code} className="yr-flag" aria-hidden>{getFlagEmoji(code)}</span>
            <select value={code} aria-label="Find a country or territory" onChange={e => setCountry(e.target.value)}>
              {geo.countries.map(c => <option value={c.code} key={c.code}>{countryName(c.code)}</option>)}
            </select>
            <button className="yr-circle" aria-label="Previous panorama" onClick={() => move(-1)}><ChevronLeft /></button>
            <button className="yr-circle" aria-label="Next panorama" onClick={() => move(1)}><ChevronRight /></button>
          </div>
          <div className="yr-enter" key={country || index} aria-live="polite">
            <small>Year to date · {format(place.updates)} Google Street View {place.updates === 1 ? 'update' : 'updates'} / {place.spots} car {place.spots === 1 ? 'spotting' : 'spottings'} / {place.paired} {place.paired === 1 ? 'handoff' : 'handoffs'}</small>
            {country ? <p>{place.first ? `First logged Google Street View update: ${dateLabel(place.first)}.` : 'Only car spottings in this log.'} <button className="yr-link" onClick={() => setCountry('')}>Resume panorama tour</button></p>
              : <>
                <div className="yr-coordinate">{coordinate(stop.xy)} · {dateLabel(stop.day)}</div>
                <a className="yr-link" target="_blank" rel="noreferrer"
                  href={`https://www.google.com/maps/@?api=1&map_action=pano&pano=${encodeURIComponent(stop.pano)}&viewpoint=${stop.xy[1]},${stop.xy[0]}`}>
                  Open Street View <ArrowUpRight size={18} />
                </a>
              </>}
          </div>
        </div>
      </article>
      <div className="yr-map">
        <Choices items={['All', 'Google Street View updates', 'Car spottings']} selected={layer} onChange={setLayer} label="Globe layer" />
        <Globe cells={cells} target={target} layer={layer} code={code} />
        <Choices items={['Year', 'Q1', 'Q2', 'Q3', 'Q4']} selected={quarter} onChange={setQuarter} label="Globe period" />
        <small>Drag to rotate · Natural Earth<br />{['Amber: more updates or tie · Mint: more car spottings','Amber: Google Street View updates','Mint: car spottings'][layer]}<br />White: selected place · Ring: tour stop or busiest cell</small>
      </div>
    </div>
  </section>;
}
