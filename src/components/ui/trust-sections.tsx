import styles from "./trust-sections.module.css";

const advantages = [
  {
    title: "Un accompagnement à votre rythme",
    text: "Chaque élève est unique. Les séances s’adaptent à ses besoins, à son rythme d’apprentissage et à ses objectifs.",
    path: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  },
  {
    title: "L’expérience au service des progrès",
    text: "Plus de 1 000 heures de tutorat pour comprendre les défis d’apprentissage et ajuster nos méthodes à chaque élève.",
    path: "M3 5c4-2 6-1 9 1 3-2 5-3 9-1v15c-4-2-6-1-9 1-3-2-5-3-9-1z M12 6v15",
  },
  {
    title: "À domicile, tout simplement",
    text: "Nous nous déplaçons à Val-des-Monts, Gatineau, Longueuil, ainsi qu’à Brossard et dans les environs. Aucun frais de déplacement.",
    path: "m3 10 9-7 9 7v11H3z M9 21v-8h6v8",
  },
  {
    title: "Des tarifs clairs et accessibles",
    text: "Des tarifs compétitifs, affichés à l’heure, pour un soutien de qualité. Aucun supplément ne s’ajoute aux séances en présentiel.",
    path: "M3 3h8l10 10-8 8L3 11z M7 7h.01",
  },
  {
    title: "Le format qui vous convient",
    text: "En ligne ou en présentiel : choisissez l’accompagnement qui s’intègre à votre emploi du temps et à vos préférences.",
    path: "M3 4h18v13H3z M8 21h8 M12 17v4 M8 9l2 2 5-5",
  },
  {
    title: "Un cadre pour prendre confiance",
    text: "Un environnement respectueux, inclusif et encourageant, qui tient compte des besoins particuliers de votre élève.",
    path: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
  },
];

export function AboutSection() {
  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <div className="container">
        <div className={styles.aboutIntro} data-scroll-reveal>
          <div>
            <p className={styles.eyebrow}><span aria-hidden="true" /> L’équipe Tuto+</p>
            <h2 id="about-title" className={styles.title}>Qui sommes-nous?</h2>
            <p className={styles.statement}>Le potentiel est là.<br /><span>Nous aidons à le faire grandir.</span></p>
          </div>
          <div className={styles.story}>
            <p>Nous sommes une équipe passionnée par l’apprentissage, convaincue que chaque élève mérite un accompagnement de qualité pour atteindre son plein potentiel.</p>
            <p>Notre expérience du tutorat nous permet d’adapter notre approche aux besoins de chacun. Notre mission : rendre un soutien scolaire professionnel accessible, avec des tarifs compétitifs et la même attention portée à chaque élève.</p>
          </div>
        </div>
        <dl className={styles.stats} aria-label="Tuto+ en chiffres">
          <div className={styles.stat} data-scroll-reveal="compact" data-scroll-delay={0}>
            <dt>Heures d’expérience</dt>
            <dd className={styles.value}>1&nbsp;000<span>+</span></dd>
            <dd className={styles.caption}>Une expérience concrète au service de l’apprentissage.</dd>
          </div>
          <div className={styles.stat} data-scroll-reveal="compact" data-scroll-delay={90}>
            <dt>Services offerts</dt>
            <dd className={styles.value}>7</dd>
            <dd className={styles.caption}>Tutorat au primaire, au secondaire et au CÉGEP, et orthopédagogie.</dd>
          </div>
          <div className={styles.stat} data-scroll-reveal="compact" data-scroll-delay={180}>
            <dt>Régions desservies</dt>
            <dd className={styles.value}>4</dd>
            <dd className={styles.caption}>Val-des-Monts, Gatineau, Longueuil, Brossard et les environs.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export function WhyChooseSection() {
  return (
    <section id="why-us" className={styles.why} aria-labelledby="why-title">
      <div className="container">
        <div className={styles.whyHeader} data-scroll-reveal>
          <div>
            <p className={styles.eyebrow}><span aria-hidden="true" /> Ce qui fait la différence</p>
            <h2 id="why-title" className={styles.title}>Pourquoi nous choisir?</h2>
          </div>
          <p className={styles.whyLead}>Du soutien scolaire qui s’adapte à votre élève et simplifie votre quotidien.</p>
        </div>
        <ul className={styles.advantages}>
          {advantages.map((advantage, index) => (
            <li key={advantage.title} className={styles.advantage} data-scroll-reveal="compact" data-scroll-delay={(index % 2) * 90}>
              <span className={styles.icon} aria-hidden="true">
                <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={advantage.path} /></svg>
              </span>
              <div>
                <h3>{advantage.title}</h3>
                <p>{advantage.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className={styles.closing}><span aria-hidden="true" /> Un même objectif : aider votre élève à progresser avec confiance.</p>
      </div>
    </section>
  );
}
