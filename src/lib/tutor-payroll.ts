import type { TutoringSession } from './supabase';

export type SessionMode = 'online' | 'in_person';
export const modeLabels: Record<SessionMode, string> = { online: 'En ligne', in_person: 'En présentiel' };
export const hourlyRates: Record<SessionMode, number> = { online: 2500, in_person: 3000 };
export const money = (cents: number) => new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' }).format(cents / 100);

export function durationMinutes(start: string, end: string): number | null {
    const minutes = (value: string) => {
        if (!/^([01]\d|2[0-3]):[0-5]\d(?::00(?:\.0+)?)?$/.test(value)) return null;
        const [h, m] = value.split(':').map(Number);
        return h * 60 + m;
    };
    const a = minutes(start), b = minutes(end);
    return a !== null && b !== null && b > a ? b - a : null;
}

export function sessionAmount(session: TutoringSession): number | null {
    const duration = durationMinutes(session.start_time, session.end_time);
    const rate = session.session_mode ? hourlyRates[session.session_mode] : undefined;
    return duration !== null && rate !== undefined ? Math.round(duration * rate / 60) : null;
}

export function isCompleted(session: TutoringSession): boolean {
    return session.status !== 'scheduled' && session.status !== 'cancelled' && Boolean(session.completed_at);
}

export function payrollState(session: TutoringSession): 'paid' | 'ready' | 'review' | 'waiting' {
    if (session.tutor_paid_at) return 'paid';
    if (session.status === 'cancelled') return 'waiting';
    if (isCompleted(session) && sessionAmount(session) !== null) return 'ready';
    if (session.status !== 'scheduled' || sessionAmount(session) === null) return 'review';
    return 'waiting';
}

export function summarizePayroll(sessions: TutoringSession[]) {
    const ready = sessions.filter(s => payrollState(s) === 'ready');
    return {
        ready,
        nextCents: ready.reduce((sum, s) => sum + (sessionAmount(s) ?? 0), 0),
        minutes: ready.reduce((sum, s) => sum + (durationMinutes(s.start_time, s.end_time) ?? 0), 0),
        paidCents: sessions.reduce((sum, s) => sum + (s.tutor_paid_at ? s.tutor_paid_cents ?? 0 : 0), 0),
        review: sessions.filter(s => payrollState(s) === 'review'),
        paid: sessions.filter(s => payrollState(s) === 'paid')
    };
}

