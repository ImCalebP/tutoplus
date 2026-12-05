import test from 'node:test';
import assert from 'node:assert/strict';
import { durationMinutes, sessionAmount, payrollState, summarizePayroll } from '../src/lib/tutor-payroll.ts';

const session = (fields = {}) => ({
  id: '1', tutor_id: 'tutor', student_id: 'student', title: 'Mathématiques',
  session_date: '2026-01-02', start_time: '09:00:00', end_time: '10:00:00',
  status: 'completed', session_mode: 'online', completed_at: '2026-01-02T16:00:00Z',
  is_paid: false, tutor_paid_at: null, ...fields
});
test('online and in-person hourly rates and partial hours', () => {
  assert.equal(sessionAmount(session()), 2500);
  assert.equal(sessionAmount(session({session_mode:'in_person'})),3000);
  assert.equal(sessionAmount(session({end_time:'10:30'})),3750);
  assert.equal(sessionAmount(session({end_time:'09:01'})),42);
  assert.equal(sessionAmount(session({session_mode:'in_person',end_time:'09:45'})),2250);
});
test('invalid times and unknown delivery mode never generate pay', () => {
  for (const end of ['09:00','08:59','25:00','10:99','10:00:01','bad']) assert.equal(durationMinutes('09:00',end),null);
  assert.equal(sessionAmount(session({session_mode:null})),null);
  assert.equal(sessionAmount(session({session_mode:undefined})),null);
  assert.equal(payrollState(session({session_mode:null})),'review');
});
test('only explicitly completed unpaid sessions enter next payroll', () => {
  assert.equal(payrollState(session()),'ready');
  assert.equal(payrollState(session({status:'scheduled',completed_at:null})),'waiting');
  assert.equal(payrollState(session({status:'cancelled'})),'waiting');
  assert.equal(payrollState(session({status:'facture_envoyee',completed_at:null})),'review');
  assert.equal(payrollState(session({status:'facture_envoyee'})),'ready');
  assert.equal(payrollState(session({status:'recu_envoye'})),'ready');
});
test('parent payment has no effect on tutor remuneration', () => {
  assert.equal(payrollState(session({is_paid:true})),'ready');
  assert.equal(payrollState(session({is_paid:false})),'ready');
});
test('paid amount uses the settled snapshot and is excluded from next payroll', () => {
  const result = summarizePayroll([
    session(),session({id:'2',session_mode:'in_person',end_time:'10:30'}),
    session({id:'3',tutor_paid_at:'2026-01-05T12:00:00Z',tutor_paid_cents:2200}),
    session({id:'4',status:'scheduled',completed_at:null}),
    session({id:'5',session_mode:null}),
    session({id:'6',status:'cancelled'})
  ]);
  assert.equal(result.nextCents,7000);
  assert.equal(result.minutes,150);
  assert.equal(result.ready.length,2);
  assert.equal(result.paidCents,2200);
  assert.equal(result.review.length,1);
});
test('empty history produces zero totals', () => {
  assert.deepEqual(summarizePayroll([]),{ready:[],nextCents:0,minutes:0,paidCents:0,review:[],paid:[]});
});
