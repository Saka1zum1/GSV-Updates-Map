import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PersonalReview from '../../components/PersonalYearInReview/PersonalReview.jsx';
import previewReport from '../../content/year-in-review/2026/personal-preview.json';
import { MIN_DATA_THRESHOLD } from '../../types/annualReport.js';
import { loadCountriesData } from '../../utils/api.js';
import {
    fetchDiscordUser,
    hasSufficientData,
    loadAnnualReportData,
    parseAccessTokenFromHash,
    clearAccessTokenFromUrl,
} from '../../utils/discordAuth.js';
import {
    PERSONAL_PATH,
    PERSONAL_YEAR,
    readSessionJson,
    writeSessionJson,
} from '../../utils/personalYearInReview.js';
import { SiDiscord } from 'react-icons/si';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces/wght-italic.css';
import '../../styles/personal-yir.css';

function Gate({ title, copy, action, actionLabel, error, busy, discord }) {
    return <div className="pyr">
        <div className="pyr-bg"><img src="/assets/yir/personal/georgia-ushba.webp" alt="" /></div>
        <div className="pyr-wash" />
        <div className="pyr-grain" />
        <section className="pyr-gate">
            <div className="pyr-gate-card">
                <p className="pyr-kicker">2026 Wrapped</p>
                <h1 className={discord ? 'pyr-gate-discord' : undefined}>
                    {discord && <SiDiscord className="pyr-discord-icon" aria-hidden />}
                    {title}
                </h1>
                <p>{copy}</p>
                {error && <p className="pyr-error">{error}</p>}
                {action && <button className="pyr-next" onClick={action} disabled={busy}>{busy ? 'Working…' : actionLabel}</button>}
                <Link className="pyr-ghost" to="/year-in-review/2026">Back to the community review</Link>
            </div>
        </section>
    </div>;
}

export default function PersonalYearInReviewPage() {
    const { year } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const preview = import.meta.env.DEV && params.get('preview') === '1';
    const [user, setUser] = useState(() => readSessionJson('yir_authed_user'));
    const [report, setReport] = useState(() => preview ? previewReport : readSessionJson('yir_2026_report'));
    const [countries, setCountries] = useState({});
    const [confirming, setConfirming] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [canAutoplayMusic, setCanAutoplayMusic] = useState(false);

    useEffect(() => {
        const previous = document.title;
        document.title = 'Your 2026 Wrapped · VirtualStreets';
        loadCountriesData().then(setCountries);
        return () => { document.title = previous; };
    }, []);

    useEffect(() => {
        if (preview) {
            setUser({ username: 'Explorer' });
            setReport(previewReport);
            return;
        }
        const token = parseAccessTokenFromHash();
        if (!token) return;
        clearAccessTokenFromUrl();
        setLoading(true);
        fetchDiscordUser(token)
            .then(discordUser => {
                setUser(discordUser);
                writeSessionJson('yir_authed_user', discordUser);
                setConfirming(true);
                setCanAutoplayMusic(sessionStorage.getItem('yir_user_initiated') === 'true');
                sessionStorage.removeItem('yir_user_initiated');
            })
            .catch(() => setError('Failed to authenticate with Discord. Please try again.'))
            .finally(() => setLoading(false));
    }, [preview]);

    const startAuth = useCallback(async () => {
        sessionStorage.setItem('yir_user_initiated', 'true');
        sessionStorage.setItem('yir_return_to', PERSONAL_PATH);
        const { DISCORD_CONFIG } = await import('../../config/discord.js');
        window.location.href = DISCORD_CONFIG.AUTH_URL;
    }, []);

    const generate = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        setError(null);
        try {
            let reports = [];
            try {
                reports = await loadAnnualReportData(user.id, PERSONAL_YEAR, 'update');
            } catch (dataError) {
                if (dataError.status !== 404) throw dataError;
            }
            const next = reports[0] || null;
            if (next && hasSufficientData(next, MIN_DATA_THRESHOLD)) {
                setCanAutoplayMusic(true);
                setReport(next);
                writeSessionJson('yir_2026_report', next);
                setConfirming(false);
            } else {
                setError(`You need at least ${MIN_DATA_THRESHOLD} contributions to view your 2026 Wrapped. Keep exploring!`);
            }
        } catch {
            setError('Failed to generate your report. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [user]);

    if (year !== String(PERSONAL_YEAR)) {
        return <Gate title="Edition unavailable" copy="The personal review is ready for 2026." />;
    }

    if (preview && report) {
        return <PersonalReview report={report} user={user} countries={countries} canAutoplayMusic onClose={() => navigate('/year-in-review/2026')} />;
    }

    if (report && user) {
        return <PersonalReview
            report={report}
            user={user}
            countries={countries}
            canAutoplayMusic={canAutoplayMusic || sessionStorage.getItem('yir_user_initiated') === 'true'}
            onClose={() => navigate('/year-in-review/2026')}
        />;
    }

    if (!user) {
        return <Gate
            discord
            title={<>Connect <em>Discord</em></>}
            copy="Your personal review starts with Discord authorization. We only use your Discord ID to fetch the report already generated for your account."
            action={startAuth}
            actionLabel="Continue with Discord"
            error={error}
            busy={loading}
        />;
    }

    if (confirming || !report) {
        return <Gate
            title={<>Create your <em>2026 Wrapped</em></>}
            copy={`We'll use @${user.username || user.global_name} to open the personalized report built from your VirtualStreets contributions.`}
            action={generate}
            actionLabel="Generate report"
            error={error}
            busy={loading}
        />;
    }

    return null;
}
