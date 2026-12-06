'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Inscription, TutoringSession } from '@/lib/supabase';
import { statusLabels } from '@/lib/supabase';
import './glassy-dashboard.css';

export type AdminView = 'overview' | 'inscriptions' | 'users' | 'sessions' | 'payroll';
type IconName = 'overview' | 'requests' | 'users' | 'calendar' | 'wallet' | 'search' | 'moon' | 'sun' | 'logout' | 'arrow' | 'check' | 'clock' | 'close' | 'key' | 'trash' | 'user';
export function DashboardIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    requests: 'M7 3h10v4H7z M7 5H4v16h16V5h-3 M8 12h8 M8 16h5',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M22 21v-2a4 4 0 0 0-3-3.87 M17 3.13a4 4 0 0 1 0 7.75',
    calendar: 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3 M7 18h3',
    wallet: 'M20 8V5H5a2 2 0 0 1 0-4h13v4 M3 3v16a2 2 0 0 0 2 2h15v-5 M22 8h-6a4 4 0 0 0 0 8h6z M16 12h.01',
    search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15 15l6 6',
    moon: 'M20.9 13a9 9 0 1 1-9.9-9.9A7 7 0 0 0 20.9 13z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
    logout: 'M9 4H4v16h5 M10 12h11 M17 8l4 4-4 4',
    arrow: 'M5 12h14 M13 6l6 6-6 6',
    check: 'M5 12l4 4L19 6',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
    close: 'M6 6l12 12 M6 18L18 6',
    key: 'M10 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M10 8h12 M18 8v4 M21 8v3',
    trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
    user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

const views: { id: AdminView; label: string; short: string; icon: IconName; subtitle: string }[] = [
  { id: 'overview', label: 'Vue d’ensemble', short: 'Aperçu', icon: 'overview', subtitle: 'Les demandes, les familles et les séances, au même endroit.' },
  { id: 'inscriptions', label: 'Demandes', short: 'Demandes', icon: 'requests', subtitle: 'Consultez les dossiers et accompagnez chaque famille.' },
  { id: 'users', label: 'Utilisateurs', short: 'Comptes', icon: 'users', subtitle: 'Retrouvez les comptes, les services et les tuteurs assignés.' },
  { id: 'sessions', label: 'Séances', short: 'Séances', icon: 'calendar', subtitle: 'Organisez les rencontres et suivez leur statut et leur paiement.' },
  { id: 'payroll', label: 'Paies des tuteurs', short: 'Paies', icon: 'wallet', subtitle: 'Préparez les prochaines paies et consultez les versements enregistrés.' },
];

export function DashboardDialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="gd-dialog" aria-label="Nouvelle séance" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>{children}</dialog>;
}

export default function GlassyDashboard({ activeView, onViewChange, query, onQueryChange, onLogout, onPending, pendingCount, children }: {
  activeView: AdminView;
  onViewChange: (view: AdminView) => void;
  query: string;
  onQueryChange: (query: string) => void;
  onLogout: () => void;
  onPending: () => void;
  pendingCount: number;
  children: ReactNode;
}) {
  const [dark, setDark] = useState(false);
  const workspace = useRef<HTMLElement>(null);
  useEffect(() => {
    if (workspace.current && workspace.current.getBoundingClientRect().top < 0) workspace.current.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [activeView]);
  const view = views.find(item => item.id === activeView)!;
  const searchLabel = activeView === 'users' ? 'Rechercher un utilisateur' : activeView === 'payroll' ? 'Rechercher un tuteur ou une séance' : activeView === 'sessions' ? 'Rechercher une séance' : 'Rechercher une demande';
  const navigation = (side: boolean) => <nav className={'gd-dock ' + (side ? 'gd-dock-side' : 'gd-dock-bottom')} aria-label={side ? 'Raccourcis administrateur' : 'Navigation administrateur'}>
    {views.map(item => <button type="button" key={item.id} aria-label={item.label} aria-current={activeView === item.id ? 'page' : undefined} onClick={() => onViewChange(item.id)} title={side ? item.label : undefined}>
      <DashboardIcon name={item.icon} /><span>{side ? item.label : item.short}</span>
    </button>)}
  </nav>;
  return <div className="gd-admin" data-theme={dark ? 'dark' : 'light'}>
    {/* The photograph and its credit come from the supplied dashboard reference. */}
    <div className="gd-background" aria-hidden="true" />
    <div className="gd-surround">
      <header className="gd-top">
        <Link href="/" className="gd-brand" aria-label="Tuto+ — Retour à l’accueil">
          <Image src="/logo.jpg" alt="" width={38} height={38} /><span><strong>Tuto+</strong><small>Administration</small></span>
        </Link>
        <label className="gd-search">
          <DashboardIcon name="search" />
          <input type="search" aria-label={searchLabel} placeholder={searchLabel + '…'} value={query} onChange={event => onQueryChange(event.target.value)} />
        </label>
        <div className="gd-top-actions">
          <button type="button" className="gd-icon-button" aria-label={dark ? 'Activer le thème clair' : 'Activer le thème sombre'} onClick={() => setDark(value => !value)}><DashboardIcon name={dark ? 'sun' : 'moon'} /></button>
          <button type="button" className="gd-logout" onClick={onLogout}><DashboardIcon name="logout" /><span>Déconnexion</span></button>
        </div>
      </header>
      <div className="gd-stage-wrap">
        {navigation(true)}
        <main className="gd-stage" id="admin-workspace" ref={workspace}>
          <header className="gd-view-head">
            <div><p className="gd-eyebrow">Votre espace de gestion</p><h1>{view.label}</h1><p>{view.subtitle}</p></div>
            <button type="button" className="gd-pending" onClick={onPending}><span aria-hidden="true" />{pendingCount} en attente<DashboardIcon name="arrow" /></button>
          </header>
          <div className="gd-content" key={activeView}>{children}</div>
        </main>
        {navigation(false)}
      </div>
      <footer className="gd-footer"><span>Tuto+ · Espace administrateur</span><a href="https://unsplash.com/photos/e0oJLc5FYsg" target="_blank" rel="noreferrer">Photo : GoodLifeConstruction ↗</a></footer>
    </div>
  </div>;
}

export function AdminOverview({ inscriptions, profileCount, tutorCount, sessions, onViewChange, onRequestSelect, serviceLabel }: {
  inscriptions: Inscription[];
  profileCount: number;
  tutorCount: number;
  sessions: TutoringSession[];
  onViewChange: (view: AdminView) => void;
  onRequestSelect: (request: Inscription) => void;
  serviceLabel: (service: string) => string;
}) {
  const pending = inscriptions.filter(item => item.status === 'en_attente').length;
  const contractSent = inscriptions.filter(item => item.status === 'contrat_envoye').length;
  const approved = inscriptions.filter(item => item.status === 'approuve').length;
  const refused = inscriptions.filter(item => item.status === 'refuse').length;
  const services = Object.entries(inscriptions.reduce<Record<string, number>>((counts, item) => {
    const label = serviceLabel(item.service);
    counts[label] = (counts[label] || 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const maxService = Math.max(1, ...services.map(([, value]) => value));
  const recent = [...inscriptions].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 5);
  const metrics: { label: string; value: number; caption: string; icon: IconName; tone?: string }[] = [
    { label: 'Demandes reçues', value: inscriptions.length, caption: 'Depuis le début', icon: 'requests', tone: 'green' },
    { label: 'Comptes', value: profileCount, caption: 'Tous les profils', icon: 'users' },
    { label: 'Tuteurs', value: tutorCount, caption: 'Profils tuteurs', icon: 'user' },
    { label: 'Séances', value: sessions.length, caption: 'Toutes les séances', icon: 'calendar' },
  ];
  return <div className="gd-overview">
    <section className="gd-panel gd-attention">
      <div className="gd-panel-title"><h2>À votre attention</h2><DashboardIcon name="clock" /></div>
      <strong className="gd-large-number">{pending}</strong>
      <p>{pending === 1 ? 'demande attend votre réponse' : 'demandes attendent votre réponse'}</p>
      <button type="button" className="gd-primary" onClick={() => onViewChange('inscriptions')}>Consulter les demandes<DashboardIcon name="arrow" /></button>
      <div className="gd-totals"><div><span>Contrat envoyé</span><strong>{contractSent}</strong></div><div><span>Approuvées</span><strong>{approved}</strong></div><div><span>Refusées</span><strong>{refused}</strong></div><div><span>Total</span><strong>{inscriptions.length}</strong></div></div>
    </section>
    <div className="gd-summary">
      {metrics.map(metric => <article className="gd-metric" data-tone={metric.tone} key={metric.label}>
        <div><span>{metric.label}</span><DashboardIcon name={metric.icon} /></div><strong>{metric.value.toLocaleString('fr-CA')}</strong><small>{metric.caption}</small>
      </article>)}
    </div>
    <section className="gd-panel gd-services">
      <div className="gd-panel-title"><h2>Services demandés</h2><DashboardIcon name="overview" /></div>
      <p className="gd-muted">Répartition de toutes les demandes</p>
      <div className="gd-bars">{services.map(([label, value]) => <div className="gd-bar-row" key={label}>
        <div><span>{label}</span><strong>{value}</strong></div><span className="gd-bar-track" aria-hidden="true"><i style={{ width: (value / maxService * 100) + '%' }} /></span>
      </div>)}</div>
      {services.length === 0 && <p className="gd-empty">Les services apparaîtront avec les premières demandes.</p>}
    </section>
    <section className="gd-panel gd-followup">
      <div className="gd-panel-title"><h2>Suivi des séances</h2><DashboardIcon name="calendar" /></div>
      <div className="gd-followup-line"><span>Planifiées</span><strong>{sessions.filter(item => item.status === 'scheduled').length}</strong></div>
      <div className="gd-followup-line"><span>Complétées</span><strong>{sessions.filter(item => item.status === 'completed').length}</strong></div>
      <div className="gd-followup-line"><span>Non payées, hors annulations</span><strong>{sessions.filter(item => !item.is_paid && item.status !== 'cancelled').length}</strong></div>
      <button type="button" className="gd-secondary" onClick={() => onViewChange('sessions')}>Gérer les séances<DashboardIcon name="arrow" /></button>
    </section>
    <section className="gd-panel gd-recent">
      <div className="gd-panel-title"><div><h2>Dernières demandes</h2><p className="gd-muted">Les cinq dossiers les plus récents</p></div><button type="button" className="gd-text-button" onClick={() => onViewChange('inscriptions')}>Tout voir<DashboardIcon name="arrow" /></button></div>
      <div className="gd-table-scroll">
        <table><thead><tr><th scope="col">Élève</th><th scope="col">Service</th><th scope="col">Statut</th><th scope="col">Reçue le</th><th scope="col"><span className="gd-sr">Consulter</span></th></tr></thead>
          <tbody>{recent.map(item => <tr key={item.id}><td><strong>{item.student_name}</strong></td><td>{serviceLabel(item.service)}</td><td><span className="gd-status" data-status={item.status}>{statusLabels[item.status]}</span></td><td>{new Date(item.created_at).toLocaleDateString('fr-CA')}</td><td><button type="button" className="gd-icon-button" aria-label={'Consulter la demande de ' + item.student_name} onClick={() => onRequestSelect(item)}><DashboardIcon name="arrow" /></button></td></tr>)}</tbody>
        </table>
      </div>
      {recent.length === 0 && <p className="gd-empty">Aucune demande pour le moment.</p>}
    </section>
  </div>;
}
