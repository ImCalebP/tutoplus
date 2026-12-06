'use client';

import { useState } from 'react';
import type { TutoringSession } from '@/lib/supabase';
import { durationMinutes, isCompleted, modeLabels, money, payrollState, sessionAmount, summarizePayroll, type SessionMode } from '@/lib/tutor-payroll';
import './tutor-payroll.css';

interface Props {
    sessions: TutoringSession[];
    ready: boolean;
    error: string;
    busy: boolean;
    admin?: boolean;
    query?: string;
    studentName: (id: string) => string;
    tutorName?: (id: string) => string;
    onRefresh: () => void;
    onMode: (session: TutoringSession, mode: SessionMode) => void;
    onComplete: (session: TutoringSession) => void;
    onPaid?: (session: TutoringSession) => void;
}

const dateLabel = (date: string) => new Date(date.length === 10 ? date + 'T12:00:00' : date)
    .toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Toronto' });
const stateLabels = { ready: 'Prochaine paie', paid: 'Réglée au tuteur', review: 'À vérifier', waiting: 'En attente de réalisation' };

export default function TutorPayroll({ sessions, ready, error, busy, admin = false, query = '', studentName, tutorName, onRefresh, onMode, onComplete, onPaid }: Props) {
    const [filter, setFilter] = useState<'ready' | 'paid' | 'review' | 'all'>('ready');
    const [tutor, setTutor] = useState('all');
    const selected = sessions.filter(s => tutor === 'all' || s.tutor_id === tutor);
    const totals = summarizePayroll(selected);
    const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr-CA');
    const searchTerms = normalize(query).trim().split(/\s+/).filter(Boolean);
    const visible = selected.filter(s => filter === 'all' || payrollState(s) === filter)
        .filter(s => {
            const text = normalize([s.title, s.session_date, studentName(s.student_id), tutorName?.(s.tutor_id)].filter(Boolean).join(' '));
            return searchTerms.every(term => text.includes(term));
        })
        .sort((a, b) =>
            (filter === 'paid' ? b.tutor_paid_at!.localeCompare(a.tutor_paid_at!) : 0) ||
            b.session_date.localeCompare(a.session_date) ||
            b.start_time.localeCompare(a.start_time) ||
            a.id.localeCompare(b.id)
        );
    return (
        <section className="tp-payroll" aria-label={admin ? 'Rémunération des tuteurs' : 'Ma rémunération'}>
            <div className="tp-heading">
                <div><span className="tp-eyebrow">RÉMUNÉRATION</span><h2>{admin ? 'Les paies des tuteurs' : 'Votre travail, en chiffres'}</h2>
                <p>25 $/h en ligne · 30 $/h en présentiel</p></div>
                <button type="button" className="tp-refresh" disabled={busy} onClick={onRefresh}>{busy ? 'Chargement…' : 'Actualiser'}</button>
            </div>
            {error && <p className="tp-alert" role="alert">{error}</p>}
            {!ready ? <p className="tp-alert">Le suivi des paies est indisponible. L’administrateur doit activer la mise à jour de la base de données, puis actualiser cette page.</p> : <>
                {admin && <label className="tp-tutor-filter">Tuteur
                    <select value={tutor} onChange={e => setTutor(e.target.value)}>
                        <option value="all">Tous les tuteurs</option>
                        {[...new Set(sessions.map(s => s.tutor_id))].map(id => <option key={id} value={id}>{tutorName?.(id) || id}</option>)}
                    </select>
                </label>}
                <div className="tp-metrics">
                    <div className="tp-next"><span>{admin ? 'À verser à la prochaine paie' : 'Votre prochaine paie'}</span><strong>{money(totals.nextCents)}</strong>
                        <p>{totals.ready.length} séance{totals.ready.length !== 1 ? 's' : ''} complétée{totals.ready.length !== 1 ? 's' : ''} · {(totals.minutes / 60).toLocaleString('fr-CA', { maximumFractionDigits: 2 })} h</p>
                        <small>Estimation selon les séances complétées et non réglées. La date de versement est confirmée par l’administration.</small>
                    </div>
                    <div><span>Déjà versé</span><strong>{money(totals.paidCents)}</strong><p>{totals.paid.length} séance{totals.paid.length !== 1 ? 's' : ''} réglée{totals.paid.length !== 1 ? 's' : ''}</p></div>
                    <div><span>À vérifier</span><strong>{totals.review.length}</strong><p>Format, durée ou réalisation à confirmer avant la paie.</p></div>
                </div>
                <p className="tp-help">Les séances planifiées ou annulées ne sont pas incluses. Le paiement du parent est suivi séparément. Les montants sont en dollars canadiens.</p>
                <div className="tp-filters" aria-label="Filtrer la rémunération">
                    {([['ready','Prochaine paie'],['paid','Versements reçus'],['review','À vérifier'],['all','Toutes les séances']] as const).map(([value,label]) =>
                        <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
                </div>
                {visible.length === 0 ? <div className="tp-empty">{searchTerms.length ? 'Aucune séance ne correspond à votre recherche dans cette catégorie.' : filter === 'ready' ? 'Aucune séance admissible à la prochaine paie pour le moment.' : 'Aucune séance dans cette catégorie.'}</div> :
                <div className="tp-list">
                    {visible.map(s => {
                        const state = payrollState(s);
                        const amount = state === 'paid' ? s.tutor_paid_cents : sessionAmount(s);
                        const duration = durationMinutes(s.start_time,s.end_time);
                        return <article className="tp-session" key={s.id}>
                            <div className="tp-session-main">
                                <div className="tp-session-date">{dateLabel(s.session_date)} <span>{s.start_time.slice(0,5)} – {s.end_time.slice(0,5)}{duration !== null ? ' · ' + duration + ' min' : ''}</span></div>
                                <h3>{s.title}</h3><p>{studentName(s.student_id)}{admin ? ' · ' + tutorName?.(s.tutor_id) : ''}</p>
                                <span className="tp-state" data-state={state}>{s.status === 'cancelled' ? 'Annulée' : stateLabels[state]}</span>
                                {s.tutor_paid_at && <small>Versement enregistré le {dateLabel(s.tutor_paid_at)}</small>}
                            </div>
                            <div className="tp-session-detail">
                                {state === 'paid' ? <span>{s.session_mode ? modeLabels[s.session_mode] : 'Format non renseigné'}</span> :
                                    <label>Format de la séance<select aria-label={'Format de ' + s.title} value={s.session_mode || ''} disabled={busy}
                                        onChange={e => onMode(s,e.target.value as SessionMode)}>
                                        <option value="" disabled>À préciser</option><option value="online">En ligne · 25 $/h</option><option value="in_person">En présentiel · 30 $/h</option>
                                    </select></label>}
                                <strong className="tp-amount">{amount == null ? 'À préciser' : money(amount)}</strong>
                                {state === 'waiting' && s.status !== 'cancelled' && <small>Montant prévisionnel hors prochaine paie</small>}
                                {!isCompleted(s) && !s.tutor_paid_at && s.status !== 'cancelled' &&
                                    <button type="button" disabled={busy || !s.session_mode || duration === null} onClick={() => onComplete(s)}>Marquer comme complétée</button>}
                                {state === 'ready' && admin && <button type="button" disabled={busy} className="tp-settle" onClick={() => onPaid?.(s)}>Enregistrer le versement</button>}
                                {duration === null && <small>Corrigez les heures de cette séance dans le calendrier avant de la régler.</small>}
                            </div>
                        </article>;
                    })}
                </div>}
            </>}
        </section>
    );
}

