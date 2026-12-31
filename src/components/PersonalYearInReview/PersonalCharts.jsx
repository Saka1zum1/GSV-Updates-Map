import { useEffect, useMemo, useRef, useState } from 'react';
import { geoCentroid, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countriesTopo from 'world-atlas/countries-110m.json';
import { atlasCode } from '../../utils/isoNumeric.js';
import { getFlagEmoji } from '../../utils/flagEmoji.js';

const countryFeatures = feature(countriesTopo, countriesTopo.objects.countries);
const grid = geoGraticule10();
const clampLat = v => Math.max(-83, Math.min(83, v));

function heatColor(t) {
    if (t <= 0) return '#5a7a72';
    const stops = [
        [0, [90, 122, 115]],
        [0.35, [196, 155, 88]],
        [0.7, [220, 120, 72]],
        [1, [168, 62, 58]],
    ];
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i += 1;
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    const u = (t - t0) / Math.max(0.0001, t1 - t0);
    const mix = c0.map((v, idx) => Math.round(v + (c1[idx] - v) * u));
    return `rgb(${mix.join(',')})`;
}

const REGION_COLORS = ['#1f6d64', '#d3923a', '#c05638', '#314864', '#2f8579', '#e0b15a', '#6d8f9b', '#8b6b4a'];

function findCountryFeature(code) {
    if (!code) return null;
    return countryFeatures.features.find(f => atlasCode(f) === code) || null;
}

export function CountryGlobe({ counts = {}, highlight }) {
    const canvas = useRef(null);
    const center = useRef([8, 18]);
    const drag = useRef(null);
    const paint = useRef(null);
    const flight = useRef(null);

    const max = Math.max(1, ...Object.values(counts).map(Number));

    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext('2d');
        if (!ctx) return;

        const projection = geoOrthographic().scale(300).translate([320, 320]).precision(0.6);
        const path = geoPath(projection, ctx);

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

            countryFeatures.features.forEach(item => {
                const code = atlasCode(item);
                const value = code ? Number(counts[code] || 0) : 0;
                ctx.beginPath();
                path(item);
                ctx.fillStyle = heatColor(value / max);
                ctx.fill();
                if (code === highlight) {
                    ctx.strokeStyle = '#fff8d8';
                    ctx.lineWidth = 2.2;
                    ctx.stroke();
                    ctx.beginPath();
                    path(item);
                    ctx.fillStyle = 'rgba(255, 248, 216, .14)';
                    ctx.fill();
                }
            });

            ctx.beginPath();
            path(grid);
            ctx.lineWidth = 0.6;
            ctx.strokeStyle = '#d5f2e323';
            ctx.stroke();

            const shade = ctx.createRadialGradient(235, 185, 50, 320, 320, 305);
            shade.addColorStop(0, '#d7ffea18');
            shade.addColorStop(0.6, '#00213100');
            shade.addColorStop(0.96, '#00191cc0');
            shade.addColorStop(1, '#80c7b58a');
            ctx.fillStyle = shade;
            ctx.fillRect(0, 0, 640, 640);
            ctx.restore();
        }

        paint.current = draw;

        const resize = new ResizeObserver(() => {
            const size = Math.min(640, el.clientWidth * Math.min(devicePixelRatio, 2));
            el.width = el.height = size || 320;
            draw();
        });
        resize.observe(el);

        const target = findCountryFeature(highlight);
        if (target) {
            const [tLon, tLat] = geoCentroid(target);
            const [lon, lat] = center.current;
            const delta = ((tLon - lon + 540) % 360 + 360) % 360 - 180;
            const start = performance.now();
            function fly(now) {
                const t = Math.min(1, (now - start) / 900);
                const eased = 1 - (1 - t) ** 3;
                center.current = [lon + delta * eased, lat + (tLat - lat) * eased];
                draw();
                if (t < 1) flight.current = requestAnimationFrame(fly);
            }
            cancelAnimationFrame(flight.current);
            flight.current = requestAnimationFrame(fly);
        } else {
            draw();
        }

        function turn(dx, dy) {
            cancelAnimationFrame(flight.current);
            center.current = [center.current[0] - dx, clampLat(center.current[1] + dy)];
            paint.current?.();
        }

        const stopNav = e => e.stopPropagation();
        const onDown = e => {
            e.stopPropagation();
            el.setPointerCapture(e.pointerId);
            drag.current = [e.clientX, e.clientY];
        };
        const onMove = e => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current[0];
            const dy = e.clientY - drag.current[1];
            drag.current = [e.clientX, e.clientY];
            turn(dx * 0.35, dy * 0.35);
        };
        const onUp = () => { drag.current = null; };

        el.addEventListener('pointerdown', onDown);
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('lostpointercapture', onUp);
        el.addEventListener('click', stopNav);

        return () => {
            resize.disconnect();
            cancelAnimationFrame(flight.current);
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('lostpointercapture', onUp);
            el.removeEventListener('click', stopNav);
        };
    }, [counts, highlight, max]);

    return <div className="pyr-globe" data-no-swipe>
        <canvas ref={canvas} tabIndex={0} role="img" aria-label="Globe of countries you reported in" />
    </div>;
}

export function BarChart({ items, accent = 'gold' }) {
    const max = Math.max(1, ...items.map(item => item.value));
    return <ul className={`pyr-bars pyr-bars-${accent}`}>
        {items.map((item, index) => (
            <li key={item.key} style={{ '--i': index, '--w': `${(item.value / max) * 100}%` }}>
                <span>{item.label}</span>
                <i><b /></i>
                <em>{item.value}</em>
            </li>
        ))}
    </ul>;
}

export function RegionRankChart({ items, label }) {
    const [hoverKey, setHoverKey] = useState(null);
    const total = Math.max(1, items.reduce((sum, item) => sum + item.value, 0));
    const max = Math.max(1, ...items.map(item => item.value));
    const rows = items.map((item, index) => ({
        ...item,
        color: REGION_COLORS[index % REGION_COLORS.length],
        share: (item.value / total) * 100,
        width: (item.value / max) * 100,
        rank: index + 1,
    }));
    const active = rows.find(row => row.key === hoverKey) || rows[0];

    return <div className="pyr-regions" data-no-swipe onPointerDown={e => e.stopPropagation()} role="img" aria-label={label || 'Regions by report count'}>
        <div className="pyr-region-lead">
            {active?.countryCode ? <b className="pyr-flag" aria-hidden>{getFlagEmoji(active.countryCode)}</b> : null}
            <div>
                <strong>{active?.name || '—'}</strong>
                <span>{active ? `${active.value} reports · ${active.share.toFixed(1)}% of the top regions` : ''}</span>
            </div>
            <em>#{active?.rank || 1}</em>
        </div>
        <div className="pyr-region-stack" aria-hidden>
            {rows.map(row => (
                <i
                    key={row.key}
                    className={hoverKey && hoverKey !== row.key ? 'is-dim' : ''}
                    style={{ flex: row.value, background: row.color }}
                    onMouseEnter={() => setHoverKey(row.key)}
                    onMouseLeave={() => setHoverKey(null)}
                />
            ))}
        </div>
        <ol className="pyr-region-list pyr-scroll">
            {rows.map((row, index) => (
                <li
                    key={row.key}
                    className={hoverKey === row.key ? 'is-hover' : ''}
                    style={{ '--i': index, '--w': `${row.width}%`, '--c': row.color }}
                    onMouseEnter={() => setHoverKey(row.key)}
                    onMouseLeave={() => setHoverKey(null)}
                    onFocus={() => setHoverKey(row.key)}
                    onBlur={() => setHoverKey(null)}
                    tabIndex={0}
                >
                    <span className="pyr-region-rank">{row.rank}</span>
                    {row.countryCode ? <b className="pyr-flag" aria-hidden>{getFlagEmoji(row.countryCode)}</b> : null}
                    <span className="pyr-region-name">{row.name}</span>
                    <i><b /></i>
                    <em>{row.value}</em>
                </li>
            ))}
        </ol>
    </div>;
}

export function TypeIconGrid({ items }) {
    return <div className="pyr-type-grid">
        {items.map((item, index) => (
            <div key={item.type} className="pyr-type-tile" style={{ '--i': index }}>
                <img
                    src={`/assets/${item.type}.webp`}
                    alt=""
                    onError={e => { e.target.style.visibility = 'hidden'; }}
                />
                <b>{item.count}</b>
                <small>{item.type}</small>
            </div>
        ))}
    </div>;
}

export function HourHeat({ series, peak }) {
    const max = Math.max(1, ...series.map(item => item.value));
    return <div className="pyr-hours" role="img" aria-label="Reports by hour">
        {series.map(item => (
            <span
                key={item.key}
                className={item.key === peak ? 'is-peak' : ''}
                style={{ '--t': item.value / max }}
                title={`${item.key}:00 · ${item.value}`}
            >
                {item.key % 6 === 0 ? item.key : ''}
            </span>
        ))}
    </div>;
}

export function SplitRing({ left, right, leftLabel, rightLabel }) {
    const total = Math.max(1, left + right);
    const leftPct = (left / total) * 100;
    return <div className="pyr-ring-wrap">
        <svg className="pyr-ring" viewBox="0 0 120 120" aria-hidden>
            <circle className="pyr-ring-track" cx="60" cy="60" r="46" pathLength="100" />
            <circle
                className="pyr-ring-left"
                cx="60" cy="60" r="46"
                pathLength="100"
                style={{ '--p': leftPct }}
            />
        </svg>
        <div className="pyr-ring-copy">
            <b>{Math.round(leftPct)}%</b>
            <span>{leftLabel}</span>
            <small>{right} {rightLabel}</small>
        </div>
    </div>;
}

export function RankArc({ percentile = 0, rank }) {
    const pct = Math.max(0, Math.min(100, percentile));
    return <div className="pyr-ring-wrap">
        <svg className="pyr-ring pyr-ring-rank" viewBox="0 0 120 120" aria-hidden>
            <circle className="pyr-ring-track" cx="60" cy="60" r="46" pathLength="100" />
            <circle
                className="pyr-ring-left"
                cx="60" cy="60" r="46"
                pathLength="100"
                style={{ '--p': pct }}
            />
        </svg>
        <div className="pyr-ring-copy">
            <b>#{rank || '—'}</b>
            <span>community rank</span>
            <small>ahead of {pct.toFixed(1)}%</small>
        </div>
    </div>;
}

export function SpanMeter({ start, end, year = 2026 }) {
    const yearStart = Date.UTC(year, 0, 1);
    const yearEnd = Date.UTC(year, 11, 31);
    const from = start ? new Date(start).getTime() : yearStart;
    const to = end ? new Date(end).getTime() : from;
    const left = Math.max(0, Math.min(100, ((from - yearStart) / (yearEnd - yearStart)) * 100));
    const width = Math.max(2, Math.min(100 - left, ((to - from) / (yearEnd - yearStart)) * 100));
    return <div className="pyr-span" aria-hidden>
        <i style={{ left: `${left}%`, width: `${width}%` }} />
        <span>Jan</span><span>Jul</span><span>Dec</span>
    </div>;
}

export function useCountryCounts(topCountries) {
    return useMemo(() => {
        const counts = {};
        Object.entries(topCountries || {}).forEach(([code, data]) => {
            counts[code] = typeof data === 'number' ? data : Number(data?.count || 0);
        });
        return counts;
    }, [topCountries]);
}