"use client";

import styles from "./journey-section.module.css";

const steps = [
  {
    title: "Parlez-nous de votre élève",
    text: "Remplissez le formulaire avec les informations de l’élève, le service souhaité et votre adresse pour les séances à domicile.",
    path: "M8 3h8v4H8z M8 5H5v16h14V5h-3 M8 11h8 M8 15h5",
  },
  {
    title: "Échangeons sur vos besoins",
    text: "Nous vous contactons dans les 24 heures pour confirmer votre demande, discuter de vos besoins et vérifier nos disponibilités.",
    path: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2v-10a8.5 8.5 0 0 1 17-1 M7 10h7 M7 14h4",
  },
  {
    title: "Planifions les rencontres",
    text: "Ensemble, nous choisissons un horaire adapté à votre emploi du temps et précisons les objectifs d’apprentissage et les matières à travailler.",
    path: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2",
  },
  {
    title: "Place aux progrès",
    text: "Les séances personnalisées commencent. Nous gardons le contact avec les parents pour suivre l’évolution et adapter l’accompagnement.",
    path: "M3 5c4-2 6-1 9 1 3-2 5-3 9-1v15c-4-2-6-1-9 1-3-2-5-3-9-1z M12 6v15",
  },
];

export default function JourneySection({ onStart }: { onStart: () => void }) {
  return (
    <section id="demarche" className={styles.section} aria-labelledby="journey-title">
      <div className={"container " + styles.layout}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}><span aria-hidden="true" /> De la demande aux premières séances</p>
          <h2 id="journey-title">Notre démarche</h2>
          <p className={styles.lead}>Un premier pas simple.<br />Un accompagnement à chaque étape.</p>
          <p className={styles.description}>Quatre étapes pour trouver le soutien qui convient à votre élève, à votre rythme.</p>
          <button type="button" onClick={onStart} className={styles.action}>
            Faire sa demande
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </button>
          <p className={styles.reassurance}>Un échange avec notre équipe avant de commencer.</p>
        </div>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <div className={styles.marker} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={step.path} /></svg>
              </div>
              <div className={styles.content}>
                <span className={styles.number}>Étape 0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
