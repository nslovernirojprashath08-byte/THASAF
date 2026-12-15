import { useEffect, useRef, useState } from 'react';

/**
 * THASAF opening animation, adapted from the supplied watch-intro-luxury.html:
 * a gold watch on a burgundy stitched strap drops in, stitching is sewn, the
 * hands spin fast then settle on the real time, the wordmark letters rise,
 * then black shutters part to reveal the site.
 *
 * onReveal fires the moment the shutters start to part so the hero's
 * orchestrated stagger runs underneath the opening. Skippable via button,
 * click, or Esc. With prefers-reduced-motion it never plays.
 */
export default function Intro({ onReveal, onDone }) {
  const [out, setOut] = useState(false);
  const introRef = useRef(null);
  const stageRef = useRef(null);
  const hourRef = useRef(null);
  const minuteRef = useRef(null);
  const secondRef = useRef(null);
  const finishedRef = useRef(false);

  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dateText = `${String(now.getDate()).padStart(2, '0')} ${months[now.getMonth()]}`;

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      onReveal();
      onDone();
      return undefined;
    }

    const stage = stageRef.current;
    const fit = () => {
      stage?.style.setProperty('--s', Math.min(0.78, window.innerHeight / 840, window.innerWidth / 480));
    };
    fit();
    window.addEventListener('resize', fit);

    const SPIN = 2600;
    const HIDE = 3300;
    const t0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    let raf = 0;

    const tick = (tNow) => {
      const t = tNow - t0;
      const d = new Date();
      const sec = (d.getSeconds() + d.getMilliseconds() / 1000) * 6;
      const min = (d.getMinutes() + d.getSeconds() / 60) * 6;
      const hr = ((d.getHours() % 12) + d.getMinutes() / 60) * 30;
      const k = t < SPIN ? 1 - ease(t / SPIN) : 0;
      if (hourRef.current) hourRef.current.style.transform = `rotate(${hr - k * 360}deg)`;
      if (minuteRef.current) minuteRef.current.style.transform = `rotate(${min - k * 1080}deg)`;
      if (secondRef.current) secondRef.current.style.transform = `rotate(${sec - k * 2520}deg)`;
      if (t >= HIDE && !finishedRef.current) {
        finishedRef.current = true;
        setOut(true);
        onReveal();
      }
      if (t < HIDE + 1500) {
        raf = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    };
    raf = requestAnimationFrame(tick);

    // Pointer / device tilt with idle drift, as in the supplied file.
    const el = introRef.current;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;
    let live = false;
    const tiltStart = performance.now();
    let tiltRaf = 0;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const onPointer = (e) => {
      live = true;
      tx = clamp((e.clientX / window.innerWidth - 0.5) * 2);
      ty = clamp((e.clientY / window.innerHeight - 0.5) * 2);
    };
    const onOrient = (e) => {
      if (e.gamma == null) return;
      live = true;
      tx = clamp(e.gamma / 22);
      ty = clamp((e.beta - 40) / 22);
    };
    const tiltLoop = (tNow) => {
      const t = tNow / 1000;
      if (!live) {
        tx = Math.sin(t * 0.8) * 0.8;
        ty = Math.cos(t * 0.6) * 0.45;
      }
      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;
      el?.style.setProperty('--mx', mx.toFixed(3));
      el?.style.setProperty('--my', my.toFixed(3));
      if (tNow - tiltStart < 5200) tiltRaf = requestAnimationFrame(tiltLoop);
    };
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('deviceorientation', onOrient);
    tiltRaf = requestAnimationFrame(tiltLoop);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(tiltRaf);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onOrient);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setOut(true);
    onReveal();
    window.setTimeout(onDone, 1050);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div id="intro" ref={introRef} className={out ? 'out' : ''} onClick={skip} role="presentation">
      <div className="shutter l" />
      <div className="shutter r" />
      <div className="stage" id="stage" ref={stageRef}>
        <div className="wrapper">
          <div className="tilt">
            <div className="cast" />
            <div className="strap up">
              <div className="keeper" />
            </div>
            <div className="strap down">
              <span className="hole" style={{ top: 55 }} />
              <span className="hole" style={{ top: 95 }} />
              <span className="hole" style={{ top: 135 }} />
            </div>
            <div className="lug tl" />
            <div className="lug tr" />
            <div className="lug bl" />
            <div className="lug br" />
            <div className="crown" />
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} className={`slab${i === 15 ? ' top' : ''}`} style={{ '--z': 8 + i }} />
            ))}
            <div className="watch-case">
              <div className="watch-center">
                <div className="watch-points">
                  {Array.from({ length: 60 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <div className="indices">
                  {Array.from({ length: 12 }, (_, i) => (
                    <b
                      key={i}
                      className={i % 3 === 0 ? 'q' : ''}
                      style={{ '--k': i, transform: `rotate(${i * 30}deg) translateY(-150px)` }}
                    />
                  ))}
                </div>
                <div className="watch-tips">
                  <span className="hours" ref={hourRef} />
                  <span className="minutes" ref={minuteRef} />
                  <span className="seconds" ref={secondRef} />
                </div>
                <div className="watch-cap" />
                <div className="watch-date">{dateText}</div>
                <div className="watch-brand">
                  <svg viewBox="0 0 100 100" width="40" height="40" aria-label="THASAF T logo">
                    <defs>
                      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#F0D878" />
                        <stop offset=".5" stopColor="#D4AF37" />
                        <stop offset="1" stopColor="#8F7420" />
                      </linearGradient>
                    </defs>
                    <path
                      fill="url(#lg)"
                      d="M16 20H84L86 34H81C79 28 75 27 67 27H55V69C55 73 57 75 63 76V79H37V76C43 75 45 73 45 69V27H33C25 27 21 28 19 34H14Z"
                    />
                    <path fill="url(#lg)" d="M10 84C42 80 64 60 90 42C68 68 44 88 10 84Z" />
                  </svg>
                  <b>THASAF</b>
                </div>
                <div className="watch-week">
                  <span className="week-arrow" />
                  <ul>
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                      <div key={i}>{d}</div>
                    ))}
                  </ul>
                </div>
                <div className="watch-day">
                  <div className="sun">
                    {Array.from({ length: 9 }, (_, i) => (
                      <div key={i} />
                    ))}
                  </div>
                </div>
                <div className="watch-week days">
                  <span className="week-arrow" />
                  <ul>
                    <div>3</div>
                    <div>6</div>
                    <div>9</div>
                  </ul>
                </div>
              </div>
            </div>
            <div className="crystal" />
          </div>
        </div>
        <div className="brand">
          <b aria-label="THASAF">
            {'THASAF'.split('').map((letter, i) => (
              <em key={i} style={{ '--i': i }}>
                {letter}
              </em>
            ))}
          </b>
          <span>Beyond the Ordinary.</span>
          <div className="bar">
            <i />
          </div>
        </div>
      </div>
      {!out && (
        <button
          type="button"
          className="intro-skip"
          onClick={(e) => {
            e.stopPropagation();
            skip();
          }}
        >
          Skip intro
        </button>
      )}
    </div>
  );
}
