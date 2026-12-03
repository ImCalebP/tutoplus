'use client';

import { useRef, useState, type FormEventHandler, type PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import styles from './sign-in-card-2.module.css';

type SignInCardProps = {
  email: string;
  password: string;
  error: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

function Icon({ name }: { name: 'mail' | 'lock' | 'eye' | 'hidden' | 'arrow' }) {
  const paths = {
    mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
    lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',
    eye: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    hidden: 'M3 3l18 18 M10 5c7-1 12 7 12 7a17 17 0 0 1-4 4 M6 6a18 18 0 0 0-4 6s3 7 10 7c2 0 4-1 5-2',
    arrow: 'M5 12h14 M13 6l6 6-6 6',
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function SignInCard({ email, password, error, loading, onEmailChange, onPasswordChange, onSubmit }: SignInCardProps) {
  const [showPassword, setShowPassword] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const resetTilt = () => {
    card.current?.style.setProperty('--tilt-x', '0deg');
    card.current?.style.setProperty('--tilt-y', '0deg');
  };
  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Measure the stationary parent so the tilted card does not shift its own pointer reference.
    const element = event.currentTarget;
    const rect = element.parentElement?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / element.offsetWidth - .5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / element.offsetHeight - .5) * 2));
    element.style.setProperty('--tilt-x', (-y * 10).toFixed(2) + 'deg');
    element.style.setProperty('--tilt-y', (x * 10).toFixed(2) + 'deg');
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="Tuto+ — Accueil">
          <Image src="/logo.jpg" alt="" width={40} height={40} />
          <span>Tuto<span className={styles.plus}>+</span></span>
        </Link>
        <Link href="/" className={styles.back}><span aria-hidden="true">←</span> Retour à l’accueil</Link>
      </header>

      <div className={styles.layout}>
        <section className={styles.mapArea} aria-labelledby="coverage-title">
          <p className={styles.eyebrow}>L’accompagnement Tuto+</p>
          <h2 id="coverage-title">Le soutien scolaire,<br />près de chez vous.</h2>
          <p className={styles.intro}>Quatre régions desservies à domicile.<br />Et un accompagnement en ligne, où que vous soyez.</p>
          <Image className={styles.map} src="/quebec-service-regions.svg" width={560} height={550}
            alt="Carte du Québec blanche au contour vert, indiquant Val-des-Monts, Gatineau, Longueuil et Brossard." priority />
          <p className={styles.mapNote}><span aria-hidden="true" />Val-des-Monts · Gatineau · Longueuil · Brossard et les environs</p>
        </section>

        <section className={styles.formArea} aria-labelledby="login-title">
          <div ref={card} className={styles.card} onPointerMove={tilt} onPointerLeave={resetTilt} onFocusCapture={resetTilt}>
            <div className={styles.cardInner}>
              <div className={styles.emblem}><Icon name="lock" /></div>
              <p className={styles.cardEyebrow}>Votre espace Tuto+</p>
              <h1 id="login-title">Heureux de vous revoir.</h1>
              <p className={styles.subtitle}>Connectez-vous pour retrouver votre accompagnement.</p>

              {error && <p id="login-error" className={styles.error} role="alert">{error}</p>}

              <form onSubmit={onSubmit} className={styles.form} aria-busy={loading} aria-describedby={error ? 'login-error' : undefined}>
                <div className={styles.field}>
                  <label htmlFor="email">Courriel</label>
                  <div className={styles.inputWrap}>
                    <Icon name="mail" />
                    <input id="email" name="email" type="email" autoComplete="username" placeholder="votre@courriel.com"
                      value={email} onChange={event => onEmailChange(event.target.value)} required />
                  </div>
                </div>
                <div className={styles.field}>
                  <label htmlFor="password">Mot de passe</label>
                  <div className={styles.inputWrap}>
                    <Icon name="lock" />
                    <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                      placeholder="Votre mot de passe" value={password} onChange={event => onPasswordChange(event.target.value)} required />
                    <button type="button" className={styles.passwordToggle} aria-controls="password"
                      aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
                      <Icon name={showPassword ? 'eye' : 'hidden'} />
                    </button>
                  </div>
                </div>
                <Link className={styles.forgot} href="/mot-de-passe-oublie">Mot de passe oublié?</Link>
                <button type="submit" className={styles.submit} disabled={loading}>
                  <span>{loading ? 'Connexion en cours…' : 'Se connecter'}</span>
                  {loading ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="arrow" />}
                </button>
                <div className={styles.signup}>
                  <span>Vous découvrez Tuto+?</span>
                  <Link href="/inscription">Faire sa demande <span aria-hidden="true">↗</span></Link>
                </div>
              </form>
            </div>
          </div>
          <p className={styles.privacy}><Link href="/politique-de-confidentialite">Confidentialité</Link><span aria-hidden="true">·</span><Link href="/conditions-utilisation">Conditions d’utilisation</Link></p>
        </section>
      </div>
    </main>
  );
}
