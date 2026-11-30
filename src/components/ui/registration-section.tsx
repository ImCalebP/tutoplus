import Link from "next/link";
import { FloatingDotsLink } from "./floating-dots-cta";
import styles from "./registration-section.module.css";

export default function RegistrationSection() {
  return (
    <section id="inscription" className={styles.section} aria-labelledby="request-title">
      <div className="container">
        <div className={styles.panel} data-scroll-reveal>
          <div className={styles.main}>
            <div className={styles.intro}>
              <p className={styles.eyebrow}><span aria-hidden="true" /> Le prochain pas, ensemble</p>
              <h2 id="request-title">Prêt à commencer?</h2>
              <p className={styles.description}>Offrez à votre élève un accompagnement adapté à ses besoins. Parlez-nous de ses objectifs : nous vous aiderons à préparer la suite.</p>
            </div>
            <div className={styles.actions}>
              <FloatingDotsLink href="/inscription" label="Faire sa demande" />
              <p className={styles.note}>Créez votre compte pour envoyer votre demande et suivre son avancement.</p>
              <p className={styles.login}>Déjà un compte? <Link href="/connexion">Se connecter <span aria-hidden="true">↗</span></Link></p>
            </div>
          </div>
          <ul className={styles.details}>
            <li>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
              <div><strong>Une réponse sous 24 à 48 h</strong><span>Notre équipe vous contacte pour confirmer.</span></div>
            </li>
            <li>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v11H3z M9 21v-8h6v8" /></svg>
              <div><strong>À domicile ou en ligne</strong><span>Le format qui convient à votre quotidien.</span></div>
            </li>
            <li>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3h8v4H8z M8 5H5v16h14V5h-3 M8 13l2 2 5-5" /></svg>
              <div><strong>Un suivi dans votre compte</strong><span>Retrouvez le statut de votre demande.</span></div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
