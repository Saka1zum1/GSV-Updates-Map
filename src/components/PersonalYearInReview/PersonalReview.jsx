import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Medal, Share2, Trophy, X, Zap } from 'lucide-react';
import { getFlagEmoji } from '../../utils/flagEmoji.js';
import { getMonthName, getWeekdayName } from '../../utils/discordAuth.js';
import {
    buildPersonalChapters,
    cameraAsset,
    collectAchievements,
    contributionNote,
    dedicationLevel,
    formatDuration,
    formatMonthDay,
    hourSeries,
    localHourFromUtc,
    monthSeries,
    photoById,
    photoSrc,
    countryLabel,
    rankStory,
    timePersonality,
    topCountryShare,
    weekdaySeries,
    yearSpanDays,
} from '../../utils/personalYearInReview.js';
import BackgroundMusicPlayer from '../YearInReview/BackgroundMusicPlayer.jsx';
import {
    BarChart,
    CountryGlobe,
    HourHeat,
    RankArc,
    RegionRankChart,
    SpanMeter,
    SplitRing,
    TypeIconGrid,
    useCountryCounts,
} from './PersonalCharts.jsx';

function swipeIgnoreTarget(target) {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest(
        'button, a, input, textarea, select, [data-no-swipe], .pyr-globe, .pyr-regions, .pyr-legend-scroll, canvas'
    ));
}

function CountUp({ value, decimals = 0, prefix = '', suffix = '' }) {
    const target = Number(value) || 0;
    const [shown, setShown] = useState(0);
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setShown(target);
            return undefined;
        }
        const start = performance.now();
        let frame;
        const tick = now => {
            const t = Math.min(1, (now - start) / 920);
            const eased = 1 - (1 - t) ** 3;
            setShown(target * eased);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [target]);
    const text = decimals ? shown.toFixed(decimals) : Math.round(shown).toLocaleString();
    return <>{prefix}{text}{suffix}</>;
}

function CountriesChapter({ report, countries, countryCounts }) {
    const { top, share, entries } = topCountryShare(report);
    const leader = entries[0];
    const defaultCode = top?.code || leader?.code || entries[0]?.code || null;
    const [focusCode, setFocusCode] = useState(defaultCode);

    useEffect(() => {
        setFocusCode(defaultCode);
    }, [defaultCode]);

    return <>
        <div className="pyr-copy">
            <p className="pyr-kicker">Countries</p>
            <h2><em>{report.geo.countries}</em> countries carried a pin from you</h2>
            <p>
                {leader
                    ? `${countryLabel(leader.code, countries)} held the densest cluster: ${leader.count} reports, ${share.toFixed(0)}% of this year’s total, community rank #${report.geo.top_countries[leader.code]?.rank || '—'}.`
                    : 'The map filled in one country code at a time.'}
            </p>
            <ol className="pyr-legend pyr-legend-scroll pyr-scroll" data-no-swipe onPointerDown={e => e.stopPropagation()}>
                {entries.map(item => (
                    <li key={item.code}>
                        <button
                            type="button"
                            className={focusCode === item.code ? 'is-active' : ''}
                            aria-pressed={focusCode === item.code}
                            onClick={() => setFocusCode(item.code)}
                        >
                            <span className="pyr-legend-main">
                                <b className="pyr-flag" aria-hidden>{getFlagEmoji(item.code)}</b>
                                <span>{countryLabel(item.code, countries)}</span>
                            </span>
                            <em>{item.count}</em>
                        </button>
                    </li>
                ))}
            </ol>
        </div>
        <div className="pyr-data">
            <CountryGlobe counts={countryCounts} highlight={focusCode} />
        </div>
    </>;
}

function AchievementValue({ item }) {
    if (item.kind === 'first') {
        return <Zap className="pyr-achieve-icon pyr-achieve-zap" size={22} aria-label="First of the year" />;
    }
    if (item.kind === 'top') {
        const rank = item.rank ?? 1;
        if (rank === 1) return <Trophy className="pyr-achieve-icon pyr-achieve-gold" size={22} aria-label="First place" />;
        if (rank === 2) return <Medal className="pyr-achieve-icon pyr-achieve-silver" size={22} aria-label="Second place" />;
        if (rank === 3) return <Medal className="pyr-achieve-icon pyr-achieve-bronze" size={22} aria-label="Third place" />;
    }
    return <b>{item.value ?? '—'}</b>;
}

function ChapterBody({ chapter, report, user, countries }) {
    const name = user?.global_name || user?.username || report?.author_name || 'Explorer';
    const year = report?.report_year || 2026;
    const countryCounts = useCountryCounts(report?.geo?.top_countries);

    if (chapter.id === 'journey') {
        const first = report?.streak?.first_date;
        const last = report?.streak?.last_date;
        const span = yearSpanDays(report?.streak);
        const active = report?.streak?.active_days || 0;
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">The first pin</p>
                <h2>The log first heard from you on <em>{first ? formatMonthDay(first) : 'an unrecorded day'}</em></h2>
                <p>From that mark to {last ? formatMonthDay(last) : 'the last visit'}, the calendar covered {span || '—'} days. You were present on {active} of them — not every day, but often enough to leave a season behind.</p>
            </div>
            <div className="pyr-data">
                <SpanMeter start={first} end={last} year={year} />
                <div className="pyr-metrics">
                    <div><b>{active}</b><span>days with a pin</span></div>
                    <div><b>{report?.streak?.active_weeks || 0}</b><span>weeks in the log</span></div>
                    <div><b>{report?.streak?.active_months || 0}</b><span>months represented</span></div>
                </div>
            </div>
        </>;
    }

    if (chapter.id === 'totals') {
        const total = report?.total_count || report?.total || 0;
        const updates = report?.updates?.count || 0;
        const spots = report?.spots?.count || 0;
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">What you added</p>
                <h2><em>{total.toLocaleString()}</em> notes landed under your name</h2>
                <p>{contributionNote(total, report?.daily_avg || 0)}</p>
                <div className="pyr-metrics">
                    <div><b>{updates}</b><span>Street View updates</span></div>
                    <div><b>{spots}</b><span>car spottings</span></div>
                    <div><b>{(report?.daily_avg || 0).toFixed(2)}</b><span>average per day</span></div>
                </div>
            </div>
            <div className="pyr-data">
                {spots > 0
                    ? <SplitRing left={updates} right={spots} leftLabel="updates" rightLabel="spottings" />
                    : <div className="pyr-hero-stat"><b>{total.toLocaleString()}</b><span>contributions this year</span></div>}
            </div>
        </>;
    }

    if (chapter.id === 'countries') {
        return <CountriesChapter report={report} countries={countries} countryCounts={countryCounts} />;
    }

    if (chapter.id === 'regions') {
        const regions = [...(report.geo.top_regions || [])].sort((a, b) => b.count - a.count).slice(0, 8);
        const lead = regions[0];
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Regions</p>
                <h2>The year narrowed to <em>{report.geo.regions}</em> named regions</h2>
                <p>
                    {lead
                        ? `${lead.region} led the list with ${lead.count} reports. The ranked bars show how the rest of the year split across nearby names on the map.`
                        : 'Region names turned country totals into local roads.'}
                </p>
            </div>
            <div className="pyr-data">
                <RegionRankChart
                    label="Regions by report count"
                    items={regions.map(item => ({
                        key: `${item.country}-${item.region}`,
                        countryCode: item.country,
                        name: item.region,
                        value: item.count,
                    }))}
                />
            </div>
        </>;
    }

    if (chapter.id === 'types') {
        const top = [...(report.updates.top_types || [])].sort((a, b) => b.count - a.count).slice(0, 8);
        const kinds = Object.keys(report.updates.types || {}).length;
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Signature style</p>
                <h2>Most of the work arrived as <em>{top[0]?.type || 'mixed reports'}</em></h2>
                <p>{kinds} update types appeared in the log. The lead type was not just frequent — it set the rhythm of what you chose to post.</p>
            </div>
            <div className="pyr-data">
                <TypeIconGrid items={top} />
            </div>
        </>;
    }

    if (chapter.id === 'spots') {
        const spots = report.spots;
        const cameras = [...(spots.top_cameras || [])].sort((a, b) => b.count - a.count);
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Car spottings</p>
                <h2><em>{spots.count}</em> cars made it from photo to pin</h2>
                <p>
                    {cameras[0]
                        ? `${cameras[0].camera} accounted for ${cameras[0].count} of those sightings.`
                        : 'Each spotting is a vehicle someone else can still find.'}
                    {spots.rank ? ` Among spotting contributors you finished #${spots.rank}.` : ''}
                </p>
            </div>
            <div className="pyr-data">
                <ul className="pyr-cameras">
                    {cameras.slice(0, 4).map(item => (
                        <li key={item.camera}>
                            <img src={`/assets/${cameraAsset(item.camera)}.webp`} alt="" />
                            <b>{item.count}</b>
                            <p>{item.camera}</p>
                        </li>
                    ))}
                </ul>
                <BarChart
                    accent="gold"
                    items={cameras.slice(0, 5).map(item => ({ key: item.camera, label: item.camera, value: item.count }))}
                />
            </div>
        </>;
    }

    if (chapter.id === 'time') {
        const mood = timePersonality(report.time.peak_hour);
        const hour = localHourFromUtc(report.time.peak_hour);
        const hours = hourSeries(report.time)
            .map(item => ({ key: localHourFromUtc(item.key) ?? item.key, value: item.value }))
            .sort((a, b) => a.key - b.key);
        const months = monthSeries(report.time);
        const weekdays = weekdaySeries(report.time);
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Your hours</p>
                <h2>The clock leaned toward <em>{mood.period}</em></h2>
                <p>{mood.desc} Peak local hour: {hour === null ? 'unknown' : `${hour}:00`}. {getWeekdayName(report.time.peak_weekday) || 'One weekday'} and {getMonthName(report.time.peak_month) || 'one month'} stood out in the totals.</p>
                <HourHeat series={hours} peak={hour} />
            </div>
            <div className="pyr-data pyr-data-split">
                <BarChart
                    accent="teal"
                    items={weekdays.map(item => ({
                        key: item.key,
                        label: getWeekdayName(item.key)?.slice(0, 3) || item.key,
                        value: item.value,
                    }))}
                />
                <BarChart
                    accent="gold"
                    items={months.filter(item => item.value > 0).map(item => ({
                        key: item.key,
                        label: getMonthName(item.key)?.slice(0, 3) || item.key,
                        value: item.value,
                    }))}
                />
            </div>
        </>;
    }

    if (chapter.id === 'busiest') {
        const count = report.time.busiest_day_count;
        const total = report.total_count || report.total || count;
        const share = total ? ((count / total) * 100).toFixed(1) : '0';
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Busiest day</p>
                <h2><em>{formatMonthDay(report.time.busiest_day)}</em> carried {count} contributions</h2>
                <p>That single date held {share}% of the year’s total. If the day had been perfectly even, it would have been {count} pins across 24 hours — a burst, not a trickle.</p>
            </div>
            <div className="pyr-data">
                <div className="pyr-hero-stat">
                    <b>{count}</b>
                    <span>pins on the peak day</span>
                </div>
                <div className="pyr-metrics">
                    <div><b>{share}%</b><span>of the year</span></div>
                    <div><b>{(count / 24).toFixed(2)}</b><span>per hour if even</span></div>
                    <div><b>{(report.daily_avg || 0).toFixed(2)}</b><span>usual daily pace</span></div>
                </div>
            </div>
        </>;
    }

    if (chapter.id === 'reactions') {
        const reactions = report.reactions || {};
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">The channel</p>
                <h2>One message drew <em>{reactions.top_msg_count || 0}</em> reactions</h2>
                <p>The rest of the year’s conversation is harder to count. Gold and diamond marks, plus the fastest climb to 40, show where the channel paused on your posts.</p>
            </div>
            <div className="pyr-data">
                <div className="pyr-hero-stat">
                    <b>{reactions.top_msg_count || 0}</b>
                    <span>reactions on the top message</span>
                </div>
                <div className="pyr-metrics">
                    <div><b>{reactions.diamond || 0}</b><span>diamond marks</span></div>
                    <div><b>{reactions.gold || 0}</b><span>gold marks</span></div>
                    <div><b>{formatDuration(reactions.fastest_time)}</b><span>fastest to peg</span></div>
                </div>
            </div>
        </>;
    }

    if (chapter.id === 'streak') {
        const level = dedicationLevel(report.streak.longest || 0);
        const active = report.streak.active_days || 0;
        const longest = report.streak.longest || 0;
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Streak</p>
                <h2>The longest unbroken run was <em>{longest}</em> days</h2>
                <p>{level.title}. {level.desc}</p>
            </div>
            <div className="pyr-data">
                <SplitRing
                    left={longest}
                    right={Math.max(0, active - longest)}
                    leftLabel="days inside the streak"
                    rightLabel="other active days"
                />
                <div className="pyr-metrics">
                    <div><b>{active}</b><span>active days</span></div>
                    <div><b>{report.streak.current || 0}</b><span>current streak</span></div>
                    <div><b>{report.streak.active_months || 0}</b><span>active months</span></div>
                </div>
            </div>
        </>;
    }

    if (chapter.id === 'ranking') {
        const story = rankStory(report.updates.rank, report.updates.percentile);
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Standing</p>
                <h2>The board placed you at <em>#{report.updates.rank}</em></h2>
                <p>{story.title}. {story.desc}{report.updates.total_users ? ` ${report.updates.total_users} contributors were ranked this year.` : ''}</p>
            </div>
            <div className="pyr-data">
                <RankArc percentile={report.updates.percentile || 0} rank={report.updates.rank} />
            </div>
        </>;
    }

    if (chapter.id === 'achievements') {
        const items = collectAchievements(report, countries).slice(0, 6);
        return <>
            <div className="pyr-copy">
                <p className="pyr-kicker">Milestones</p>
                <h2>A few marks in the log belong to <em>your name</em></h2>
                <p>Firsts and top ranks are rare because they depend on timing as much as volume. These are the ones attached to this account.</p>
            </div>
            <div className="pyr-data">
                <ul className="pyr-achieve pyr-scroll">
                    {items.map((item, index) => <li key={`${item.title}-${index}`}>
                        <span>
                            {item.image ? <img src={item.image} alt="" /> : item.countryCode
                                ? <b className="pyr-flag" aria-hidden>{getFlagEmoji(item.countryCode)}</b>
                                : (item.icon ? <span className="pyr-achieve-emoji" aria-hidden>{item.icon}</span> : null)}
                            <span>{item.title}<br /><small>{item.badge}</small></span>
                        </span>
                        <AchievementValue item={item} />
                    </li>)}
                </ul>
            </div>
        </>;
    }

    return <>
        <div className="pyr-copy">
            <p className="pyr-kicker">See you next year</p>
            <h2>That was the year, <em>@{name}</em></h2>
            <p>The live map will keep moving in {year + 1}. These totals stay as a record of where you looked.</p>
        </div>
        <div className="pyr-data">
            <div className="pyr-summary">
                <div className="pyr-sum-teal"><b><CountUp value={report.total_count || report.total || 0} /></b><span>contributions</span></div>
                <div className="pyr-sum-gold"><b><CountUp value={report.geo?.countries || 0} /></b><span>countries</span></div>
                <div className="pyr-sum-rust"><b><CountUp value={report.geo?.regions || 0} /></b><span>regions</span></div>
                <div className="pyr-sum-dusk"><b><CountUp value={report.streak?.active_days || 0} /></b><span>active days</span></div>
                <div className="pyr-sum-rank"><b>#{report.updates?.rank || '—'}</b><span>community rank</span></div>
                <div className="pyr-sum-avg"><b><CountUp value={report.daily_avg || 0} decimals={2} /></b><span>daily average</span></div>
            </div>
        </div>
    </>;
}

export default function PersonalReview({ report, user, countries, canAutoplayMusic, onClose }) {
    const chapters = useMemo(() => buildPersonalChapters(report), [report]);
    const [index, setIndex] = useState(0);
    const [slideDir, setSlideDir] = useState(1);
    const [pointer, setPointer] = useState({ x: 0, y: 0 });
    const rootRef = useRef(null);
    const musicRef = useRef(null);
    const swipe = useRef(null);
    const chapter = chapters[index];
    const photo = photoById[chapter.photo];
    const atStart = index === 0;
    const atEnd = index === chapters.length - 1;

    const go = next => {
        setSlideDir(next >= 0 ? 1 : -1);
        setIndex(current => Math.min(chapters.length - 1, Math.max(0, current + next)));
    };

    const startMusic = () => {
        musicRef.current?.play?.();
        try { sessionStorage.removeItem('yir_user_initiated'); } catch { /* ignore */ }
    };

    useEffect(() => {
        const onKey = event => {
            if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); go(1); startMusic(); }
            if (event.key === 'ArrowLeft') go(-1);
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [chapters.length, onClose]);

    useEffect(() => {
        if (canAutoplayMusic) startMusic();
        const unlock = () => startMusic();
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('touchstart', unlock, { once: true, passive: true });
        return () => {
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('touchstart', unlock);
        };
    }, [canAutoplayMusic]);

    useEffect(() => {
        const el = rootRef.current;
        if (!el) return undefined;
        const onDown = event => {
            if (swipeIgnoreTarget(event.target)) {
                swipe.current = null;
                return;
            }
            swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        };
        const finishSwipe = (startX, startY, endX, endY) => {
            const dx = startX - endX;
            const dy = startY - endY;
            if (Math.hypot(dx, dy) < 14) return;
            if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.35) go(dx > 0 ? 1 : -1);
        };
        const onUp = event => {
            if (!swipe.current || swipe.current.id !== event.pointerId) return;
            const start = swipe.current;
            swipe.current = null;
            finishSwipe(start.x, start.y, event.clientX, event.clientY);
        };
        const onTouchStart = event => {
            const touch = event.changedTouches[0];
            if (swipeIgnoreTarget(event.target)) {
                swipe.current = null;
                return;
            }
            swipe.current = { x: touch.clientX, y: touch.clientY, id: 'touch' };
        };
        const onTouchEnd = event => {
            if (!swipe.current || swipe.current.id !== 'touch') return;
            const touch = event.changedTouches[0];
            const start = swipe.current;
            swipe.current = null;
            finishSwipe(start.x, start.y, touch.clientX, touch.clientY);
        };
        el.addEventListener('pointerdown', onDown);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', () => { swipe.current = null; });
        el.addEventListener('touchstart', onTouchStart, { passive: true });
        el.addEventListener('touchend', onTouchEnd);
        return () => {
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('touchstart', onTouchStart);
            el.removeEventListener('touchend', onTouchEnd);
        };
    }, [chapters.length]);

    async function share() {
        const url = window.location.href;
        try {
            if (navigator.share) await navigator.share({ title: document.title, url });
            else await navigator.clipboard.writeText(url);
        } catch (error) {
            if (error.name !== 'AbortError') console.warn(error);
        }
    }

    return <div
        ref={rootRef}
        className="pyr"
        data-chapter={chapter.id}
        style={{ '--px': `${pointer.x}px`, '--py': `${pointer.y}px` }}
        onMouseMove={event => {
            const x = (event.clientX / window.innerWidth - .5) * -18;
            const y = (event.clientY / window.innerHeight - .5) * -12;
            setPointer({ x, y });
        }}
    >
        <div className="pyr-bg">
            {chapters.map((item, i) => (
                Math.abs(i - index) <= 1
                    ? <img key={item.id} className={i === index ? 'is-current' : 'is-prev'} src={photoSrc(item.photo)} alt="" />
                    : null
            ))}
        </div>
        <div className="pyr-wash" />
        <div className="pyr-orbs" aria-hidden>
            <i /><i /><i />
        </div>
        <div className="pyr-grain" />

        <button className="pyr-share" onClick={share} aria-label="Share your year"><Share2 size={18} /></button>
        <button className="pyr-close" onClick={onClose} aria-label="Close your year"><X size={18} /></button>

        {atStart ? (
            <section className="pyr-open">
                <div>
                    <p className="pyr-kicker">VirtualStreets · personal review</p>
                    <p className="pyr-year">{report.report_year || 2026}</p>
                    <h1>Your year,<br /><em>mapped.</em></h1>
                    <p>@{user?.username || report.author_name || 'Explorer'} — the pins, hours, and countries that filled {report.report_year || 2026}.</p>
                    <button className="pyr-next" onClick={() => { startMusic(); go(1); }}>Begin <ArrowRight size={18} /></button>
                    <p className="pyr-swipe-hint">Swipe or press →</p>
                </div>
            </section>
        ) : (
            <section className="pyr-stage">
                <div className="pyr-deck" data-dir={slideDir}>
                    {chapters.filter(item => item.id !== 'opening').map(item => {
                        const chapterIndex = chapters.findIndex(entry => entry.id === item.id);
                        const offset = chapterIndex - index;
                        if (offset < -1 || offset > 2) return null;
                        return <article
                            key={item.id}
                            className={`pyr-card${offset === 0 ? ' is-active' : ''}`}
                            data-offset={offset}
                            data-chapter={item.id}
                            style={{ '--offset': offset }}
                        >
                            {offset === 0 && <ChapterBody chapter={item} report={report} user={user} countries={countries} />}
                        </article>;
                    })}
                </div>
            </section>
        )}

        {!atStart && photo && (
            <p className="pyr-credit">
                {photo.caption} · {photo.author} · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>
            </p>
        )}

        <footer className="pyr-dock">
            <Link to="/year-in-review/2026" className="pyr-brand">
                <img src="/assets/favicon.png" alt="" />
                <span>VirtualStreets | Year in Review</span>
            </Link>
            <div className="pyr-nav">
                {!atStart && <button className="pyr-prev" onClick={() => go(-1)} aria-label="Previous"><ArrowLeft size={18} /></button>}
                {!atStart && <button className="pyr-next" onClick={() => { startMusic(); go(1); }} disabled={atEnd}>Next <ArrowRight size={18} /></button>}
            </div>
            <div className="pyr-progress">
                <b>{String(index + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}</b>
                <span className="pyr-track"><i style={{ width: `${((index + 1) / chapters.length) * 100}%` }} /></span>
            </div>
        </footer>

        <BackgroundMusicPlayer ref={musicRef} className="pyr-music" musicUrl="/assets/bg.mp3" autoPlay={canAutoplayMusic} />
    </div>;
}
