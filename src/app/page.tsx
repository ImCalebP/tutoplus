'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import CookieConsent from '@/components/CookieConsent';
import PricingSection from '@/components/ui/pricing-4';
import ScrollEffects from '@/components/ui/scroll-effects';
import CinematicHero from '@/components/ui/cinematic-hero';
import FloatingDotsCta from '@/components/ui/floating-dots-cta';
import JourneySection from '@/components/ui/journey-section';
import RegistrationSection from '@/components/ui/registration-section';
import { AboutSection, WhyChooseSection } from '@/components/ui/trust-sections';
import registrationStyles from '@/components/ui/registration-section.module.css';

export default function Home() {
  const [showStickyButton, setShowStickyButton] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowStickyButton(window.scrollY > 400);
      setNavScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToRegistration = () => {
    document.getElementById('inscription')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return (
    <main>
      <ScrollEffects />
      {/* Navigation */}
      <nav className={`navbar ${navScrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <div className="nav-content">
            <a href="#" className="nav-logo">
              <Image src="/logo.jpg" alt="Tuto+" width={40} height={40} style={{ borderRadius: '8px' }} />
              Tuto+
            </a>
            <div className="nav-links">
              <a href="#services" className="nav-link">Services</a>
              <a href="#about" className="nav-link">À Propos</a>
              <a href="#demarche" className="nav-link">Démarche</a>
              <a href="#politiques" className="nav-link">Politiques</a>
              <Link href="/connexion" className={`btn btn-primary ${registrationStyles.navLogin}`}>
                Connexion
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <CinematicHero onStart={scrollToRegistration} />

      {/* Services Section */}
      <section id="services">
        <div className="container">
          <div className="section-header" data-scroll-reveal>
            <h2>Nos Services de Tutorat</h2>
            <p className="section-subtitle">
              Des solutions d'apprentissage personnalisées pour tous les niveaux scolaires,
              adaptées à vos besoins et votre emploi du temps.
            </p>
            <div style={{ marginTop: '2rem', display: 'inline-block' }}>
              <div className="discount-badge" style={{ marginBottom: 0, fontSize: '0.9rem', padding: '0.4rem 1rem' }}>
                <span>
                  <span className="discount-highlight">25% DE RABAIS</span> sur la première rencontre
                </span>
              </div>
            </div>
          </div>

          <PricingSection />

          <div className="services-grid">
            <div data-scroll-reveal className="service-card full-width" style={{ border: '2px solid var(--primary-gold)', background: 'linear-gradient(to right, #ffffff, #faf8f4)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center' }}>
                <div style={{ flex: '1', minWidth: '280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="service-icon-wrapper" style={{ background: 'var(--gradient-gold)', margin: 0 }}>
                      <svg className="service-icon" viewBox="0 0 24 24" style={{ stroke: '#fff' }}>
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                      </svg>
                    </div>
                    <h3 className="service-title" style={{ margin: 0, fontSize: '1.8rem' }}>Orthopédagogie</h3>
                  </div>
                  <p className="service-description" style={{ fontSize: '1.1rem', marginBottom: '1.5rem' }}>
                    Service spécialisé pour aider les élèves en difficulté à mieux comprendre et progresser à l'école. Travail en profondeur et développement de stratégies adaptées pour favoriser l'autonomie et la confiance.
                  </p>
                  <Link href="/orthopedagogie" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    Découvrir notre service d'orthopédagogie
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
                <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <ul className="service-features" style={{ border: 'none', margin: 0, padding: 0 }}>
                    <li style={{ fontSize: '1.05rem', fontWeight: 500, color: 'var(--dark-green)' }}>
                      <svg className="check-icon" viewBox="0 0 24 24" style={{ stroke: 'var(--primary-gold)' }}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Lecture, écriture ou mathématiques
                    </li>
                    <li style={{ fontSize: '1.05rem', fontWeight: 500, color: 'var(--dark-green)' }}>
                      <svg className="check-icon" viewBox="0 0 24 24" style={{ stroke: 'var(--primary-gold)' }}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Élèves du primaire
                    </li>
                    <li style={{ fontSize: '1.05rem', fontWeight: 500, color: 'var(--dark-green)' }}>
                      <svg className="check-icon" viewBox="0 0 24 24" style={{ stroke: 'var(--primary-gold)' }}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Reçus pour assurances & impôts
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <AboutSection />

      {/* Why Choose Us Section */}
      <WhyChooseSection />

      {/* Process Section */}
      <JourneySection onStart={scrollToRegistration} />

      {/* Registration CTA Section */}
      <RegistrationSection />

      {/* Policies Section */}
      <section id="politiques" style={{ background: 'white' }}>
        <div className="container">
          <div className="section-header" data-scroll-reveal>
            <h2>Nos Politiques</h2>
            <p className="section-subtitle">
              Des règles claires et transparentes pour une collaboration harmonieuse
            </p>
          </div>

          <div className="policies-grid">
            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="0">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
              <h4>Politique d'Annulation</h4>
              <p>
                Les annulations doivent être effectuées au moins 24 heures à l'avance.
                Les annulations de dernière minute peuvent entraîner des frais.
              </p>
            </div>

            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="70">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <rect x="1" y="4" width="22" height="16" rx="2" />
                  <path d="M1 10h22" />
                </svg>
              </div>
              <h4>Politique de Paiement</h4>
              <p>
                Le paiement est dû à la fin de chaque séance. Nous acceptons les paiements
                par virement Interac uniquement.
              </p>
            </div>

            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="140">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h4>Confidentialité</h4>
              <p>
                Toutes les informations personnelles et académiques sont strictement confidentielles.
                Nous respectons votre vie privée et celle de votre enfant.
              </p>
            </div>

            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="0">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <h4>Matériel Pédagogique</h4>
              <p>
                Nous utilisons le matériel scolaire de l'élève ainsi que nos propres ressources.
                Aucun frais supplémentaire pour le matériel pédagogique.
              </p>
            </div>

            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="70">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h4>Communication Parents</h4>
              <p>
                Nous maintenons une communication ouverte avec les parents pour suivre
                les progrès et adapter nos approches selon les besoins.
              </p>
            </div>

            <div className="policy-item" data-scroll-reveal="compact" data-scroll-delay="140">
              <div className="policy-icon-wrapper">
                <svg className="policy-icon" viewBox="0 0 24 24">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <h4>Services à Domicile</h4>
              <p>
                Pour les services à domicile, nous demandons un environnement calme et approprié.
                Services disponibles à Val-des-Monts, Gatineau, Longueuil, ainsi qu'à Brossard et dans les environs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content" data-scroll-reveal="compact">
            <div className="footer-logo-wrapper">
              <Image
                src="/logo.jpg"
                alt="Tuto+ Logo"
                width={80}
                height={80}
                style={{ display: 'block' }}
              />
            </div>
            <h3>Tuto+</h3>
            <p>Votre succès scolaire commence ici</p>
            <div className="footer-locations">
              <div className="location-badge">
                <svg className="location-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                Val-des-Monts
              </div>
              <div className="location-badge">
                <svg className="location-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                Gatineau
              </div>
              <div className="location-badge">
                <svg className="location-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                Longueuil
              </div>
              <div className="location-badge">
                <svg className="location-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                Brossard et les environs
              </div>
            </div>
            <div className="footer-contact" style={{ marginTop: '1rem' }}>
              <a href="mailto:tutoplus2025@gmail.com" style={{ color: 'var(--pale-gold)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                tutoplus2025@gmail.com
              </a>
            </div>
            <div className="footer-links" style={{ marginTop: '1rem', display: 'flex', gap: '1.5rem', justifyContent: 'center' }}>
              <Link href="/conditions-utilisation" style={{ color: 'var(--pale-gold)', fontSize: '0.9rem' }}>
                Conditions d'utilisation
              </Link>
              <Link href="/politique-de-confidentialite" style={{ color: 'var(--pale-gold)', fontSize: '0.9rem' }}>
                Politique de confidentialité
              </Link>
            </div>
            <div className="footer-copyright">
              © {new Date().getFullYear()} Tuto+. Tous droits réservés.
            </div>
          </div>
        </div>
      </footer>

      {/* Sticky Registration Button */}
      {showStickyButton && (
        <div className="sticky-register">
          <FloatingDotsCta label="Faire sa demande" onClick={scrollToRegistration} />
        </div>
      )}
      <CookieConsent />
    </main>
  );
}
