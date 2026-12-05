// Optional integration dependency: @electric-sql/pglite (isolated, in-memory PostgreSQL).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_TEST_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const ids = {
  admin:'00000000-0000-0000-0000-000000000001', tutor:'00000000-0000-0000-0000-000000000002',
  other:'00000000-0000-0000-0000-000000000003', parent:'00000000-0000-0000-0000-000000000004',
  stranger:'00000000-0000-0000-0000-000000000005'
};
const sid = n => '10000000-0000-0000-0000-' + String(n).padStart(12,'0');
async function as(who) {
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[ids[who]]);
  await db.exec('SET ROLE authenticated');
}
const get = async n => (await db.query('SELECT *,updated_at::text AS version FROM public.tutoring_sessions WHERE id=$1',[sid(n)])).rows[0];
const settle = async (n,cents,version) => db.query('SELECT public.mark_tutor_session_paid($1,$2,$3)',[sid(n),cents,version]);
const migration = await readFile(new URL('../supabase/migrations/20261204_tutor_payroll.sql',import.meta.url),'utf8');
const roleMigration = await readFile(new URL('../supabase/migrations/20261205_profile_role_protection.sql',import.meta.url),'utf8');
const parentPaymentMigration = await readFile(new URL('../supabase/migrations/20261205_parent_payment_admin_only.sql',import.meta.url),'utf8');

await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  GRANT USAGE ON SCHEMA public,auth TO authenticated,anon;
  CREATE TABLE public.profiles(id uuid PRIMARY KEY,role text);
  CREATE TABLE public.tutor_assignments(tutor_id uuid,student_id uuid);
  CREATE TABLE public.tutoring_sessions(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tutor_id uuid REFERENCES public.profiles(id), student_id uuid REFERENCES public.profiles(id),
    title text, session_date date NOT NULL,start_time time NOT NULL,end_time time NOT NULL,notes text,
    status text DEFAULT 'scheduled' CHECK(status IN ('scheduled','completed','facture_envoyee','recu_envoye','cancelled')),
    is_paid boolean DEFAULT false,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now()
  );
  GRANT SELECT ON public.profiles,public.tutor_assignments TO authenticated;
  GRANT ALL ON public.tutoring_sessions TO authenticated;
  ALTER TABLE public.tutoring_sessions ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Admins full access to sessions" ON public.tutoring_sessions FOR ALL
    USING(EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin'));
  CREATE POLICY "Students view own sessions" ON public.tutoring_sessions FOR SELECT USING(student_id=auth.uid());
`);
for (const [name,id] of Object.entries(ids)) await db.query('INSERT INTO profiles VALUES($1,$2)',[id,name==='admin'?'admin':name==='tutor'||name==='other'?'tutor':'user']);
await db.query('INSERT INTO tutor_assignments VALUES($1,$2)',[ids.tutor,ids.parent]);
for (const [n,status,paid] of [[1,'completed',true],[2,'facture_envoyee',false],[3,'scheduled',false]]) {
  await db.query("INSERT INTO tutoring_sessions(id,tutor_id,student_id,title,session_date,start_time,end_time,status,is_paid) VALUES($1,$2,$3,'Test','2025-01-01','09:00','10:30',$4,$5)",[sid(n),ids.tutor,ids.parent,status,paid]);
}
await db.exec(roleMigration);
await db.exec(migration);
await db.exec(parentPaymentMigration);

test('tutors cannot change parent payment in either direction or clear it',async()=>{
  await as('tutor');
  await assert.rejects(db.query('UPDATE tutoring_sessions SET is_paid=false WHERE id=$1',[sid(1)]),/administrateur/);
  await assert.rejects(db.query('UPDATE tutoring_sessions SET is_paid=null WHERE id=$1',[sid(1)]),/administrateur/);
  await assert.rejects(db.query('UPDATE tutoring_sessions SET is_paid=true WHERE id=$1',[sid(2)]),/administrateur/);
  assert.equal((await get(1)).is_paid,true);
  assert.equal((await get(2)).is_paid,false);
});
test('tutors cannot insert paid sessions or delete a parent payment record',async()=>{
  await as('tutor');
  await assert.rejects(db.query("INSERT INTO tutoring_sessions(tutor_id,student_id,title,session_date,start_time,end_time,session_mode,is_paid) VALUES($1,$2,'Test','2025-01-01','09:00','10:00','online',true)",[ids.tutor,ids.parent]),/administrateur/);
  await assert.rejects(db.query('DELETE FROM tutoring_sessions WHERE id=$1',[sid(1)]),/administrateur/);
});
test('admin can update parent payments while tutors can edit notes without changing payment',async()=>{
  await as('admin');
  await db.query('UPDATE tutoring_sessions SET is_paid=true WHERE id=$1',[sid(2)]);
  assert.equal((await get(2)).is_paid,true);
  await db.query('UPDATE tutoring_sessions SET is_paid=false WHERE id=$1',[sid(2)]);
  assert.equal((await get(2)).is_paid,false);
  await as('tutor');
  await db.query("UPDATE tutoring_sessions SET notes='Progression confirmée' WHERE id=$1",[sid(1)]);
  assert.equal((await get(1)).is_paid,true);
  assert.equal((await get(1)).notes,'Progression confirmée');
});

test('profile writes cannot bypass payroll authorization even when profile RLS is off',async()=>{
  await db.exec('RESET ROLE; GRANT INSERT,UPDATE,DELETE ON profiles TO authenticated');
  await as('tutor');
  await assert.rejects(db.query("UPDATE profiles SET role='admin' WHERE id=$1",[ids.tutor]),/administrateur/);
  await assert.rejects(db.query("UPDATE profiles SET id=$1 WHERE id=$2",[ids.stranger,ids.tutor]),/administrateur/);
  await assert.rejects(db.query('DELETE FROM profiles WHERE id=$1',[ids.admin]),/administrateur/);
  await assert.rejects(db.query("INSERT INTO profiles VALUES('00000000-0000-0000-0000-000000000099','admin')"),/autorisée/);
  await assert.rejects(db.query('TRUNCATE profiles CASCADE'),/permission denied/);
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
  await db.exec('SET ROLE authenticated');
  await assert.rejects(db.query("INSERT INTO profiles VALUES('00000000-0000-0000-0000-000000000099','admin')"),/autorisée/);
});
test('administration can still manage roles and trusted signup can create profiles',async()=>{
  await as('admin');
  await db.query("UPDATE profiles SET role='tutor' WHERE id=$1",[ids.stranger]);
  await db.query("UPDATE profiles SET role='user' WHERE id=$1",[ids.stranger]);
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
  await db.exec("INSERT INTO profiles VALUES('00000000-0000-0000-0000-000000000099','user')");
  await as('admin');
  await db.exec("DELETE FROM profiles WHERE id='00000000-0000-0000-0000-000000000099'");
});

test('migration preserves old parent payments, unknown mode and unconfirmed invoices',async()=>{
  await as('tutor');
  assert.equal((await get(1)).is_paid,true);
  assert.equal((await get(1)).session_mode,null);
  assert.ok((await get(1)).completed_at);
  assert.equal((await get(2)).completed_at,null);
  assert.equal((await db.query('SELECT * FROM tutor_payments')).rows.length,0);
});
test('legacy inserts remain compatible while invalid formats and durations are rejected',async()=>{
  await as('tutor');
  const insert = (mode,end) => db.query("INSERT INTO tutoring_sessions(tutor_id,student_id,title,session_date,start_time,end_time,session_mode) VALUES($1,$2,'Test','2025-01-01','09:00',$3,$4)",[ids.tutor,ids.parent,end,mode]);
  await insert(null,'10:00');
  await assert.rejects(insert('online','08:00'),/heures/);
  await assert.rejects(insert('online','10:00:01'),/heures/);
  await assert.rejects(insert('bad','10:00'),/check constraint/);
});
test('legacy client can complete a session but cannot include it in payroll without a format',async()=>{
  await as('tutor');
  await db.query("UPDATE tutoring_sessions SET status='completed' WHERE id=$1",[sid(3)]);
  assert.ok((await get(3)).completed_at);
  assert.equal((await get(3)).session_mode,null);
  await as('admin');
  await assert.rejects(settle(3,3750,(await get(3)).version),/admissible/);
  await db.query("UPDATE tutoring_sessions SET status='scheduled' WHERE id=$1",[sid(3)]);
});
test('tutor cannot create a session for an unassigned student or read another tutor',async()=>{
  await as('tutor');
  await assert.rejects(db.query("INSERT INTO tutoring_sessions(tutor_id,student_id,title,session_date,start_time,end_time,session_mode) VALUES($1,$2,'Test','2025-01-01','09:00','10:00','online')",[ids.tutor,ids.stranger]),/row-level security/);
  await as('other');
  assert.equal((await db.query('SELECT * FROM tutoring_sessions')).rows.length,0);
});
test('unknown mode and scheduled sessions cannot be paid',async()=>{
  await as('admin');
  await assert.rejects(settle(1,3750,(await get(1)).version),/admissible/);
  await db.query("UPDATE tutoring_sessions SET session_mode='online' WHERE id=$1",[sid(3)]);
  await assert.rejects(settle(3,3750,(await get(3)).version),/admissible/);
});
test('future sessions cannot be completed',async()=>{
  await as('tutor');
  await assert.rejects(db.query("INSERT INTO tutoring_sessions(tutor_id,student_id,title,session_date,start_time,end_time,session_mode,status) VALUES($1,$2,'Future','2099-01-01','09:00','10:00','online','completed')",[ids.tutor,ids.parent]),/terminée/);
});
test('tutor cannot record payments through RPC or direct table writes',async()=>{
  await as('tutor');
  await db.query("UPDATE tutoring_sessions SET session_mode='online' WHERE id=$1",[sid(1)]);
  await assert.rejects(settle(1,3750,(await get(1)).version),/administrateurs/);
  await assert.rejects(db.query("INSERT INTO tutor_payments(session_id,tutor_id,paid_cents,paid_by) VALUES($1,$2,3750,$2)",[sid(1),ids.tutor]),/permission denied/);
});
test('server checks the reviewed amount and row version',async()=>{
  await as('admin');
  await assert.rejects(settle(1,3750,'2000-01-01T00:00:00Z'),/modifiée/);
  await assert.rejects(settle(1,9999,(await get(1)).version),/montant/);
  assert.equal((await db.query('SELECT * FROM tutor_payments')).rows.length,0);
});
test('admin settlement is calculated on the server and cannot be duplicated',async()=>{
  await as('admin');
  const version = (await get(1)).version;
  const result = (await settle(1,3750,version)).rows[0].mark_tutor_session_paid;
  assert.equal(result.tutor_paid_cents,3750);
  assert.equal(result.tutor_paid_by,ids.admin);
  assert.ok(result.tutor_paid_at);
  await assert.rejects(settle(1,3750,version),/déjà réglée/);
  assert.equal((await db.query('SELECT * FROM tutor_payments')).rows.length,1);
});
test('parent and unrelated tutor cannot read payroll history; owning tutor can',async()=>{
  for(const role of ['parent','other']) {
    await as(role);
    assert.equal((await db.query('SELECT * FROM tutor_payments')).rows.length,0);
  }
  await as('tutor');
  assert.equal((await db.query('SELECT * FROM tutor_payments')).rows[0].paid_cents,3750);
});
test('settled session finances and history are immutable for tutor and admin',async()=>{
  for(const who of ['tutor','admin']) {
    await as(who);
    for(const field of ["session_mode='in_person'","end_time='11:00'","status='cancelled'","completed_at=null","session_date='2025-02-01'"]) {
      await assert.rejects(db.query('UPDATE tutoring_sessions SET '+field+' WHERE id=$1',[sid(1)]),/verrouillés/);
    }
    await assert.rejects(db.query('DELETE FROM tutoring_sessions WHERE id=$1',[sid(1)]),who === 'tutor' ? /administrateur/ : /historique/);
    await assert.rejects(db.query('DELETE FROM tutor_payments WHERE session_id=$1',[sid(1)]),/permission denied/);
  }
});
test('parent billing workflow remains editable without losing completion or pay history',async()=>{
  await as('admin');
  const completed = String((await get(1)).completed_at);
  await db.query("UPDATE tutoring_sessions SET is_paid=false,status='facture_envoyee' WHERE id=$1",[sid(1)]);
  await db.query("UPDATE tutoring_sessions SET status='completed' WHERE id=$1",[sid(1)]);
  assert.equal(String((await get(1)).completed_at),completed);
  assert.equal((await get(1)).is_paid,false);
  assert.equal((await db.query('SELECT * FROM tutor_payments')).rows[0].paid_cents,3750);
});
test('legacy invoiced sessions require explicit completion; in-person rate is 30/h',async()=>{
  await as('tutor');
  await db.query("UPDATE tutoring_sessions SET session_mode='in_person',end_time='09:45' WHERE id=$1",[sid(2)]);
  await as('admin');
  await assert.rejects(settle(2,2250,(await get(2)).version),/admissible/);
  await as('tutor');
  await db.query('UPDATE tutoring_sessions SET completed_at=now() WHERE id=$1',[sid(2)]);
  assert.equal((await get(2)).status,'facture_envoyee');
  await as('admin');
  assert.equal((await settle(2,2250,(await get(2)).version)).rows[0].mark_tutor_session_paid.tutor_paid_cents,2250);
});
test('migration can be rerun without altering settled history',async()=>{
  await db.exec('RESET ROLE');
  await db.exec(migration);
  await as('admin');
  assert.equal((await db.query('SELECT sum(paid_cents)::int AS total FROM tutor_payments')).rows[0].total,6000);
});
test.after(async()=>db.close());
