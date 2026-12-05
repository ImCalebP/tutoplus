'use client';
import { useState } from 'react';
import { createClient, type TutoringSession } from '@/lib/supabase';
import { loadPayrollSessions } from '@/lib/payroll-data';
import { money, sessionAmount, type SessionMode } from '@/lib/tutor-payroll';

export function usePayrollActions(
    replaceSessions: (sessions: TutoringSession[]) => void,
    replaceSession: (session: TutoringSession) => void,
    tutorId?: string
) {
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const refresh = async () => {
        setBusy(true); setError('');
        try {
            const result = await loadPayrollSessions(tutorId);
            replaceSessions(result.sessions); setReady(result.ready);
        } catch (e) {
            setReady(false);
            setError(e instanceof Error ? e.message : 'Chargement impossible.');
        } finally { setBusy(false); }
    };
    const update = async (session: TutoringSession, fields: Record<string, unknown>) => {
        if (busy) return;
        setBusy(true); setError('');
        try {
            let query = createClient().from('tutoring_sessions').update(fields).eq('id', session.id);
            query = session.updated_at ? query.eq('updated_at', session.updated_at) : query.is('updated_at', null);
            const { data, error: failure } = await query.select('*').single();
            if (failure || !data) throw new Error(failure?.code === 'PGRST116' ? 'Cette séance a changé. Actualisez avant de réessayer.' : failure?.message || 'Modification impossible.');
            replaceSession(data);
        } catch (e) { setError(e instanceof Error ? e.message : 'Modification impossible.'); }
        finally { setBusy(false); }
    };
    const mode = (session: TutoringSession, session_mode: SessionMode) => update(session, { session_mode });
    const complete = (session: TutoringSession) => update(session,
        session.status === 'facture_envoyee' || session.status === 'recu_envoye'
            ? { completed_at: new Date().toISOString() }
            : { status: 'completed' });
    const paid = async (session: TutoringSession) => {
        const amount = sessionAmount(session);
        if (busy || amount === null || !confirm('Confirmer que le versement de ' + money(amount) + ' a déjà été effectué au tuteur pour « ' + session.title + ' » ? Cette action enregistre le règlement sans transférer d’argent.')) return;
        setBusy(true); setError('');
        try {
            const { data, error: failure } = await createClient().rpc('mark_tutor_session_paid', {
                p_session_id: session.id, p_expected_cents: amount, p_expected_updated_at: session.updated_at
            });
            if (failure || !data) throw new Error(failure?.message || 'Enregistrement impossible.');
            replaceSession(data as TutoringSession);
        } catch (e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible.'); }
        finally { setBusy(false); }
    };
    return { ready, setReady, busy, error, setError, refresh, mode, complete, paid };
}

