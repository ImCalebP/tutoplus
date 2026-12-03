"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import FloatingDotsCta from "./floating-dots-cta";
import styles from "./cinematic-hero.module.css";

const regions = ["Val-des-Monts", "Gatineau", "Longueuil", "Brossard et les environs"];
const services = ["Tutorat à domicile", "Primaire", "Secondaire", "CÉGEP", "En ligne", "Orthopédagogie"];

export default function CinematicHero({ onStart }: { onStart: () => void }) {
  const stage = useRef<HTMLElement>(null);
  const magnetic = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = true;

    const update = () => {
      frame = 0;
      if (!visible || paused || preference.matches) return;
      const rect = element.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -rect.top / rect.height));
      element.style.setProperty("--hero-scroll", String(progress));
    };
    const schedule = () => {
      if (!frame && visible && !paused && !preference.matches) frame = requestAnimationFrame(update);
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      element.style.setProperty("--hero-scroll", "0");
      magnetic.current?.style.setProperty("--pointer-x", "0px");
      magnetic.current?.style.setProperty("--pointer-y", "0px");
      schedule();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      element.dataset.visible = String(visible);
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    observer.observe(element);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", reset);
    reset();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", reset);
    };
  }, [paused]);

  const moveButton = (event: PointerEvent<HTMLDivElement>) => {
    if (paused || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-8, Math.min(8, (event.clientX - rect.left - rect.width / 2) * .1));
    const y = Math.max(-5, Math.min(5, (event.clientY - rect.top - rect.height / 2) * .15));
    event.currentTarget.style.setProperty("--pointer-x", x + "px");
    event.currentTarget.style.setProperty("--pointer-y", y + "px");
  };
  const resetButton = () => {
    magnetic.current?.style.setProperty("--pointer-x", "0px");
    magnetic.current?.style.setProperty("--pointer-y", "0px");
  };

  return (
    <section ref={stage} className={styles.stage} data-paused={paused} aria-labelledby="hero-title">
      <div className={styles.canvas}>
        <div className={styles.aurora} aria-hidden="true" />
        <svg className={styles.contours} viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className={styles.contourGreen} d="M-160 160C280 160 390 470 120 680S-80 850 390 940" />
          <path className={styles.contourGold} d="M1580 90C1150 170 1030 320 1310 570S1540 790 1100 940" />
        </svg>
        <div className={styles.watermark} aria-hidden="true">TUTO+</div>

        <div className={styles.marquee} aria-hidden="true">
          <div className={styles.marqueeTrack}>
            {[0, 1].map(copy => (
              <div className={styles.marqueeGroup} key={copy}>
                {services.map(service => <span key={service}>{service}<i>✦</i></span>)}
              </div>
            ))}
          </div>
        </div>

        <button type="button" className={styles.motionToggle} aria-pressed={paused}
          aria-label={paused ? "Reprendre les animations" : "Mettre les animations en pause"}
          onClick={() => setPaused(value => !value)}>
          {paused ? <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="m6 3 11 7-11 7z" /></svg>
            : <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 3h3v14H5zM12 3h3v14h-3z" /></svg>}
        </button>

        <div className={styles.content}>
          <div className={styles.offer}>
            <Link href="/inscription" className="discount-badge discount-badge--hero">
              <strong className="discount-badge__offer">25&nbsp;% de rabais</strong>
              <span className="discount-badge__detail">sur votre première rencontre</span>
            </Link>
          </div>
          <h1 id="hero-title" className={styles.title}>Tuto<span>+</span></h1>
          <p className={styles.subtitle}>Excellence académique à domicile.<br /><span>Votre succès scolaire commence ici.</span></p>
          <ul className={styles.regions} aria-label="Nos quatre régions desservies">
            {regions.map(region => (
              <li key={region}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
                {region}
              </li>
            ))}
          </ul>
          <div className={styles.action}>
            <div ref={magnetic} className={styles.magnetic} onPointerMove={moveButton} onPointerLeave={resetButton} onBlur={resetButton}>
              <FloatingDotsCta label="Faire sa demande" onClick={onStart} />
            </div>
          </div>
          <a href="#services" className={styles.explore}>Découvrir nos services <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
