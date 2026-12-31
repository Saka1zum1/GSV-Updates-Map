import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ChevronDown, Map, Share2, X } from 'lucide-react';
import { chapters } from '../../content/year-in-review/2026/editorial';
import BackgroundMusicPlayer from '../YearInReview/BackgroundMusicPlayer.jsx';

export default function Navigation({ musicRef }) {
  const menu = useRef(null);
  const header = useRef(null);
  const [active, setActive] = useState('opening');
  const [message, setMessage] = useState('');
  const timeout = useRef();
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function render() {
      frame = null;
      const position = Math.max(0, window.scrollY);
      const progress = position / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      header.current.style.setProperty('--read', Math.min(1, progress));
      header.current.classList.toggle('yr-solid', position > 60);
      const current = Object.keys(chapters).filter(id => document.getElementById(id)?.getBoundingClientRect().top < innerHeight * .42).at(-1);
      setActive(progress > .99 ? 'notes' : current ?? 'opening');
      if (position < innerHeight * 1.3) {
        document.getElementById('opening').style.setProperty('--shift', motion.matches ? '0px' : `${position * .24}px`);
      }
    }
    function schedule() { frame ??= requestAnimationFrame(render); }
    const observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('yr-visible');
        observer.unobserve(e.target);
      }
    }), { threshold: .06 });
    document.querySelectorAll('.yr [data-reveal]').forEach(el => observer.observe(el));
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      cancelAnimationFrame(frame);
      clearTimeout(timeout.current);
      observer.disconnect();
    };
  }, []);
  async function share() {
    const url = `${location.origin}${location.pathname}#${active}`;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); setMessage('Chapter link copied'); }
    } catch (error) {
      if (error.name !== 'AbortError') setMessage(url);
    }
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMessage(''), 5200);
  }
  return <header className="yr-header" ref={header}>
    <a className="yr-brand" href="#opening"><img src="/assets/favicon.png" alt="" width="34" height="34" />VirtualStreets</a>
    <button className="yr-menu" aria-label={`Chapters: ${chapters[active]}`} onClick={() => menu.current.showModal()} aria-haspopup="dialog">
      <span>{active === 'opening' ? 'Chapters' : chapters[active]}</span><ChevronDown size={16} />
    </button>
    <div className="yr-actions">
      <BackgroundMusicPlayer
        ref={musicRef}
        className="yr-music-inline"
        musicUrl="/assets/bg.mp3"
        autoPlay
      />
      <button className="yr-circle" onClick={share} aria-label="Share this chapter"><Share2 size={18} /></button>
      <Link to="/" className="yr-circle" aria-label="Return to updates map"><Map size={19} /></Link>
    </div>
    {message && <output>{message}</output>}
    <dialog ref={menu} className="yr-index" aria-label="Chapters">
      <div className="yr-spread"><span className="yr-label">VirtualStreets / 2026</span>
        <button className="yr-circle" aria-label="Close chapters" onClick={() => menu.current.close()}><X /></button>
      </div>
      {Object.entries(chapters).map(([id, title]) =>
        <a key={id} href={`#${id}`} onClick={() => menu.current.close()} aria-current={id === active ? 'location' : undefined}>
          {title}<ArrowDown size={20} />
        </a>)}
    </dialog>
  </header>;
}
