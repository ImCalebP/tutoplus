import { createClient, type TutoringSession } from '@/lib/supabase';

// Read every page: Supabase's row limit must never silently truncate payroll totals.
export async function loadPayrollSessions(tutorId?: string) {
    const client = createClient();
    const probe = await client.from('tutoring_sessions')
        .select('session_mode,completed_at').limit(0);
    const sessions: TutoringSession[] = [];
    const size = 500;
    for (let offset = 0; ; offset += size) {
        let query = client.from('tutoring_sessions').select('*').order('id').range(offset, offset + size - 1);
        if (tutorId) query = query.eq('tutor_id', tutorId);
        const { data, error } = await query;
        if (error) throw new Error('Impossible de charger les séances. Actualisez pour réessayer.');
        sessions.push(...(data ?? []));
        if (!data || data.length < size) break;
    }
    if (probe.error) return { sessions, ready: false };
    const payments = new Map<string, { paid_at: string; paid_cents: number; paid_by: string }>();
    for (let offset = 0; ; offset += size) {
        let query = client.from('tutor_payments').select('*').order('session_id').range(offset, offset + size - 1);
        if (tutorId) query = query.eq('tutor_id', tutorId);
        const { data, error } = await query;
        if (error) return { sessions, ready: false };
        for (const payment of data ?? []) payments.set(payment.session_id, payment);
        if (!data || data.length < size) break;
    }
    return { sessions: sessions.map(s => {
        const payment = payments.get(s.id);
        return { ...s, tutor_paid_at: payment?.paid_at ?? null, tutor_paid_cents: payment?.paid_cents ?? null, tutor_paid_by: payment?.paid_by ?? null };
    }), ready: true };
}

