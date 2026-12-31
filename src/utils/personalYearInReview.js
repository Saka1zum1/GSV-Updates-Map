import photos from '../content/year-in-review/2026/personal-photos.json';

export const PERSONAL_YEAR = 2026;
export const PERSONAL_PATH = `/year-in-review/${PERSONAL_YEAR}/me`;

export const photoById = Object.fromEntries(photos.map(photo => [photo.id, photo]));
export const photoSrc = id => `/assets/yir/personal/${photoById[id].file}`;

export function readSessionJson(key) {
    try {
        const raw = sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function writeSessionJson(key, value) {
    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.warn('Could not cache year in review state:', error);
    }
}

export function formatLongDate(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}

export function formatMonthDay(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
    });
}

export function localHourFromUtc(utcHour) {
    if (utcHour === undefined || utcHour === null) return null;
    const offset = -new Date().getTimezoneOffset() / 60;
    const raw = (utcHour + offset) % 24;
    return Math.floor(raw < 0 ? raw + 24 : raw);
}

export function timePersonality(utcHour) {
    const hour = localHourFromUtc(utcHour);
    if (hour === null) return { period: 'open hours', desc: 'The clock never settled on a single window. You posted whenever a pin was ready.' };
    if (hour >= 5 && hour < 12) return { period: 'morning light', desc: 'Most of the log arrived before noon, while the day was still opening.' };
    if (hour >= 12 && hour < 17) return { period: 'daylight hours', desc: 'Afternoons carried the heaviest share of your reports.' };
    if (hour >= 17 && hour < 21) return { period: 'evening roads', desc: 'The channel heard from you most often after the workday loosened.' };
    return { period: 'late watch', desc: 'A large share of your pins landed after dark, when fewer people were still looking.' };
}

export function contributionNote(count, dailyAvg) {
    if (dailyAvg >= 2) return `That is closer to a daily habit than an occasional visit — about ${dailyAvg.toFixed(1)} notes each calendar day.`;
    if (count >= 100) return `Spread across the year, that is roughly one contribution every ${Math.max(1, Math.round(365 / count))} days.`;
    if (count >= 40) return 'The pace was uneven, but the log kept a steady trace of your returns.';
    return 'A smaller total still leaves a readable trail: each pin is a place someone else can open.';
}

export function dedicationLevel(streak) {
    if (streak >= 30) return { title: 'A month without a gap', desc: 'Thirty consecutive days is rare in a volunteer log. The map stayed warm the whole stretch.' };
    if (streak >= 14) return { title: 'Two weeks in motion', desc: 'Fourteen days in a row is long enough for the habit to show in the calendar.' };
    if (streak >= 7) return { title: 'A full week held', desc: 'Seven straight days means the channel could count on you through a whole cycle.' };
    if (streak >= 3) return { title: 'A short run, then a pause', desc: 'The longest chain was a few days. The rest of the year was made of returns, not streaks.' };
    return { title: 'Returns over runs', desc: 'You rarely stacked consecutive days. The year was built from separate visits.' };
}

export function rankStory(rank, percentile) {
    if (rank === 1) return { title: 'First on the board', desc: 'No other contributor posted more this year.' };
    if (rank <= 3) return { title: 'On the podium', desc: 'Only a handful of names sit above or beside you.' };
    if (percentile >= 90) return { title: 'Inside the top tenth', desc: 'Most of the board finished behind this total.' };
    if (percentile >= 75) return { title: 'Upper quarter', desc: 'The rank sits well above the middle of the community.' };
    if (percentile >= 50) return { title: 'Above the midpoint', desc: 'More than half of contributors posted less often.' };
    return { title: 'A place on the board', desc: 'The rank is one measure. Countries, hours, and firsts tell the rest.' };
}

export function seriesFromMap(map, keys) {
    return keys.map(key => ({
        key,
        value: Number(map?.[key] ?? map?.[String(key)] ?? 0),
    }));
}

export function hourSeries(time) {
    const hours = Array.from({ length: 24 }, (_, hour) => hour);
    if (time?.by_hour && Object.keys(time.by_hour).length) return seriesFromMap(time.by_hour, hours);
    return hours.map(hour => ({ key: hour, value: hour === Number(time?.peak_hour) ? 1 : 0 }));
}

export function monthSeries(time) {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    if (time?.by_month && Object.keys(time.by_month).length) return seriesFromMap(time.by_month, months);
    return months.map(month => ({ key: month, value: month === Number(time?.peak_month) ? 1 : 0 }));
}

export function weekdaySeries(time) {
    const days = [0, 1, 2, 3, 4, 5, 6];
    if (time?.by_weekday && Object.keys(time.by_weekday).length) return seriesFromMap(time.by_weekday, days);
    return days.map(day => ({ key: day, value: day === Number(time?.peak_weekday) ? 1 : 0 }));
}

export function typeCount(entry) {
    if (entry == null) return 0;
    if (typeof entry === 'number') return entry;
    return Number(entry.count || 0);
}

export function topCountryShare(report) {
    const entries = Object.entries(report?.geo?.top_countries || {})
        .map(([code, data]) => ({
            code,
            count: typeCount(data),
            rank: typeof data === 'object' ? data?.rank : undefined,
        }))
        .sort((a, b) => b.count - a.count);
    const top = entries[0];
    const total = report?.total_count || report?.updates?.count || entries.reduce((sum, item) => sum + item.count, 0);
    return { top, share: top && total ? (top.count / total) * 100 : 0, entries };
}

export function countryLabel(code, countries) {
    return countries?.[code] || { IM: 'Isle of Man', XK: 'Kosovo', GB: 'United Kingdom' }[code] || code;
}

export function yearSpanDays(streak) {
    if (!streak?.first_date || !streak?.last_date) return 0;
    const ms = new Date(streak.last_date) - new Date(streak.first_date);
    return Math.max(1, Math.round(ms / 86400000) + 1);
}

export function formatDuration(seconds) {
    if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return '—';
    const total = Math.round(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hours > 0) {
        const parts = [`${hours}h`];
        if (minutes > 0) parts.push(`${minutes}m`);
        if (secs > 0 && hours < 3) parts.push(`${secs}s`);
        return parts.join(' ');
    }
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
}

export function cameraAsset(camera) {
    const map = {
        Gen4: 'gen4', Gen4Trekker: 'gen4trekker', SmallCam: 'smallcam',
        BadCam: 'badcam', Gen1: 'gen1', Gen2: 'gen2', Gen3: 'gen3',
    };
    return map[camera] || 'gen4';
}

export function collectAchievements(report, countries) {
    const stats = report?.global_stats || {};
    const items = [];
    if (stats.first_report) {
        items.push({
            image: '/assets/newyear.webp', title: 'First Google Street View update',
            badge: '1st of the year', kind: 'first',
        });
    }
    if (stats.first_spot) {
        items.push({
            icon: '📸', title: 'First car spotting', badge: '1st of the year', kind: 'first',
        });
    }
    if (stats.top_pinpoints) {
        items.push({
            icon: '📍', title: 'Pinpoint master', badge: 'Top rank',
            kind: 'top', rank: stats.top_pinpoints.rank || 1, value: stats.top_pinpoints.count,
        });
    }
    if (stats.top_reactions) {
        items.push({
            image: 'https://cdn.discordapp.com/emojis/851305317950292001.webp',
            title: 'Most reactions received', badge: 'Top rank',
            kind: 'top', rank: stats.top_reactions.rank || 1, value: stats.top_reactions.count,
        });
    }
    (stats.first_country_report || []).forEach(item => items.push({
        countryCode: item.country, title: countries?.[item.country] || item.country,
        badge: '1st update of the year', kind: 'first',
    }));
    (stats.top_country_report || []).forEach(item => items.push({
        countryCode: item.country, title: countries?.[item.country] || item.country,
        badge: 'Top country rank', kind: 'top', rank: item.rank || 1, value: item.count,
    }));
    (stats.top_camera_spot || []).forEach(item => items.push({
        image: `/assets/${cameraAsset(item.camera)}.webp`, title: item.camera,
        badge: 'Top camera rank', kind: 'top', rank: item.rank || 1, value: item.count,
    }));
    (stats.first_camera_spot || []).forEach(item => items.push({
        image: `/assets/${cameraAsset(item.camera)}.webp`, title: item.camera,
        badge: '1st spotting', kind: 'first',
    }));
    (stats.first_country_spot || []).forEach(item => items.push({
        countryCode: item.country, title: countries?.[item.country] || item.country,
        badge: '1st spotting of the year', kind: 'first',
    }));
    (stats.top_country_spot || []).forEach(item => items.push({
        countryCode: item.country, title: countries?.[item.country] || item.country,
        badge: 'Top spotting rank', kind: 'top', rank: item.rank || 1, value: item.count,
    }));
    (stats.top_update_type || []).forEach(item => items.push({
        image: `/assets/${item.type}.webp`, title: item.type,
        badge: 'Top update type', kind: 'top', rank: item.rank || 1, value: item.count,
    }));
    return items;
}

export function buildPersonalChapters(report) {
    const chapters = [
        { id: 'opening', photo: 'georgia-ushba', label: 'Opening' },
        { id: 'journey', photo: 'ghana-afadjato', label: 'The first pin' },
        { id: 'totals', photo: 'kosovo-accursed', label: 'What you added' },
    ];
    if (report?.geo?.countries > 0) chapters.push({ id: 'countries', photo: 'uruguay-cuervos', label: 'Countries' });
    if (report?.geo?.regions > 0 && report?.geo?.top_regions?.length) {
        chapters.push({ id: 'regions', photo: 'iom-calf', label: 'Regions' });
    }
    if (report?.updates?.types) chapters.push({ id: 'types', photo: 'georgia-chaukhi', label: 'Signature style' });
    if (report?.spots?.count) chapters.push({ id: 'spots', photo: 'kosovo-rugova', label: 'Car spottings' });
    if (report?.time) chapters.push({ id: 'time', photo: 'uruguay-polonio', label: 'Your hours' });
    if (report?.time?.busiest_day && report?.time?.busiest_day_count) {
        chapters.push({ id: 'busiest', photo: 'georgia-gergeti', label: 'Busiest day' });
    }
    if (report?.reactions?.top_msg_id) chapters.push({ id: 'reactions', photo: 'ghana-mole', label: 'The channel' });
    if (report?.streak) chapters.push({ id: 'streak', photo: 'georgia-grdzeli', label: 'Streak' });
    if (report?.updates?.rank) chapters.push({ id: 'ranking', photo: 'iom-spanish', label: 'Standing' });
    const hasGlobal = report?.global_stats && Object.values(report.global_stats).some(value => {
        if (value == null) return false;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object') return Object.keys(value).length > 0;
        return Boolean(value);
    });
    if (hasGlobal) chapters.push({ id: 'achievements', photo: 'kosovo-accursed', label: 'Milestones' });
    chapters.push({ id: 'summary', photo: 'georgia-ushba', label: 'See you next year' });
    return chapters;
}
