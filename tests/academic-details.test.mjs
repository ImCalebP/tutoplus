import test from 'node:test';
import assert from 'node:assert/strict';
import { readAcademicDetails, insertRequestWithAcademicDetails, isValidAcademicDetails } from '../src/lib/academic-details.ts';

const academic = { schoolLevel: 'Primaire — 3e année', subjects: 'Français : lecture\nMathématiques, fractions' };
const payload = { user_id: 'existing-user', student_name: 'Élève test', specifications: 'Texte libre\nà conserver exactement.' };

test('anciennes demandes : contenu absent, null ou texte libre conservé', () => {
    for (const specifications of [undefined, null, '', 'Ancienne note avec accents\net retours.']) {
        assert.deepEqual(readAcademicDetails({ specifications }), { schoolLevel: null, subjects: null, notes: specifications ?? null });
    }
});

test('une demande avec les nouvelles colonnes affiche ses données', () => {
    assert.deepEqual(readAcademicDetails({ school_level: academic.schoolLevel, subjects: academic.subjects, specifications: payload.specifications }),
        { ...academic, notes: payload.specifications });
});

test('stockage standard : une seule insertion, notes et identité intactes', async () => {
    const calls = [];
    const result = await insertRequestWithAcademicDetails(async data => { calls.push(data); return { error: null }; }, payload, academic);
    assert.equal(result.error, null);
    assert.deepEqual(calls, [{ ...payload, school_level: academic.schoolLevel, subjects: academic.subjects }]);
});

test('schéma ancien : repli sans nouvelles colonnes, lecture complète sans perte', async () => {
    for (const field of ['school_level', 'subjects']) {
        const calls = [];
        const result = await insertRequestWithAcademicDetails(async data => {
            calls.push(data);
            return calls.length === 1
                ? { error: { code: 'PGRST204', message: "Could not find the '" + field + "' column of 'inscriptions' in the schema cache" } }
                : { error: null };
        }, payload, academic);
        assert.equal(result.error, null);
        assert.equal(calls.length, 2);
        assert.equal('school_level' in calls[1], false);
        assert.equal('subjects' in calls[1], false);
        assert.equal(calls[1].user_id, payload.user_id);
        assert.equal(calls[1].student_name, payload.student_name);
        assert.deepEqual(readAcademicDetails(calls[1]), { ...academic, notes: payload.specifications });
        // A later nullable migration must not hide earlier fallback values.
        assert.deepEqual(readAcademicDetails({ ...calls[1], school_level: null, subjects: null }), { ...academic, notes: payload.specifications });
    }
});

test('les erreurs de permissions, réseau ou colonnes étrangères ne sont pas réessayées', async () => {
    for (const error of [
        { code: '42501', message: 'permission denied' },
        { code: '23505', message: 'duplicate key' },
        { code: 'PGRST204', message: "Could not find the 'another_column' column" },
        { code: '', message: 'Failed to fetch' },
    ]) {
        let calls = 0;
        const result = await insertRequestWithAcademicDetails(async () => { calls++; return { error }; }, payload, academic);
        assert.equal(calls, 1);
        assert.deepEqual(result.error, error);
    }
});

test('une erreur du repli est retournée sans troisième tentative', async () => {
    let calls = 0;
    const error = { code: '42501', message: 'permission denied' };
    const result = await insertRequestWithAcademicDetails(async () => {
        calls++;
        return { error: calls === 1 ? { code: '42703', message: 'column school_level does not exist' } : error };
    }, payload, academic);
    assert.equal(calls, 2);
    assert.equal(result.error, error);
});

test('un ancien texte ressemblant au format mais invalide reste visible', () => {
    for (const text of ['[tutoplus:academic:v1]\nnot JSON', '[tutoplus:academic:v1]\n{"schoolLevel":42,"subjects":[],"notes":null}']) {
        assert.deepEqual(readAcademicDetails({ specifications: text }), { schoolLevel: null, subjects: null, notes: text });
    }
});

test('les champs obligatoires sont validés avant toute insertion', async () => {
    let calls = 0;
    for (const value of [{ schoolLevel: '', subjects: 'Français' }, { schoolLevel: academic.schoolLevel, subjects: '  ' }, { schoolLevel: academic.schoolLevel, subjects: 'x'.repeat(501) }]) {
        await assert.rejects(insertRequestWithAcademicDetails(async () => { calls++; return { error: null }; }, payload, value));
    }
    assert.equal(calls, 0);
    assert.equal(isValidAcademicDetails('Secondaire 5', 'Physique, chimie'), true);
});

test('des colonnes renseignées priment sur le repli tout en conservant les notes', () => {
    const specifications = '[tutoplus:academic:v1]\n' + JSON.stringify({ ...academic, notes: 'Précision' });
    assert.deepEqual(readAcademicDetails({ school_level: 'Secondaire 1', subjects: 'Anglais', specifications }),
        { schoolLevel: 'Secondaire 1', subjects: 'Anglais', notes: 'Précision' });
});
