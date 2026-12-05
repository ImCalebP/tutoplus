'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import styles from './request.module.css';
import { createClient } from '@/lib/supabase';
import { SCHOOL_LEVEL_GROUPS, isValidAcademicDetails, insertRequestWithAcademicDetails } from '@/lib/academic-details';

export default function InscriptionPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        parentName: '',
        studentName: '',
        phone: '',
        service: '',
        address: '',
        mentalHealth: '',
        specifications: '',
        schoolLevel: '',
        subjects: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [acceptTerms, setAcceptTerms] = useState(false);

    useEffect(() => {
        const service = new URLSearchParams(window.location.search).get('service');
        if (service && ['primaire', 'secondaire', 'cegep', 'online', 'cegep_online', 'orthopedagogie'].includes(service)) {
            setFormData(previous => ({ ...previous, service }));
        }
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!isValidAcademicDetails(formData.schoolLevel, formData.subjects)) {
            setError('Choisissez le niveau scolaire et indiquez les matières à travailler (500 caractères maximum).');
            return;
        }

        // Validate passwords match
        if (formData.password !== formData.confirmPassword) {
            setError('Les mots de passe ne correspondent pas');
            return;
        }

        if (formData.password.length < 6) {
            setError('Le mot de passe doit contenir au moins 6 caractères');
            return;
        }

        if (!acceptTerms) {
            setError('Vous devez accepter les conditions d\'utilisation et la politique de confidentialité');
            return;
        }

        setLoading(true);

        const supabase = createClient();

        // 1. Create user account
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
                emailRedirectTo: `${window.location.origin}/auth/callback`,
            }
        });

        if (authError) {
            if (authError.message.includes('already registered')) {
                setError('Un compte existe déjà avec cet email. Veuillez vous connecter.');
            } else {
                setError('Erreur lors de la création du compte: ' + authError.message);
            }
            setLoading(false);
            return;
        }

        // 2. Ensure we have a session (Sign in if needed, or if email conform is off)
        let user = authData.user;

        if (!authData.session) {
            // If Auto-Confirm is ON, we might just need to login
            const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
                email: formData.email,
                password: formData.password,
            });

            if (loginError) {
                // If login fails, it might be because email needs confirmation
                if (loginError.message.includes('Email not confirmed')) {
                    setError('Compte créé! Veuillez vérifier vos courriels pour confirmer votre compte avant de continuer.');
                    setLoading(false);
                    return;
                }
                // Otherwise, real error
                setError('Erreur de connexion: ' + loginError.message);
                setLoading(false);
                return;
            }
            user = loginData.user;
        }

        if (!user) {
            setError('Erreur: Impossible de récupérer les informations utilisateur.');
            setLoading(false);
            return;
        }

        // 3. Create inscription record
        const { error: inscriptionError } = await insertRequestWithAcademicDetails(
            payload => supabase.from('inscriptions').insert(payload),
            {
                user_id: user.id,
                parent_name: formData.parentName,
                student_name: formData.studentName,
                phone: formData.phone,
                email: formData.email,
                service: formData.service,
                address: formData.address,
                mental_health: formData.mentalHealth || null,
                specifications: formData.specifications || null,
            },
            { schoolLevel: formData.schoolLevel, subjects: formData.subjects },
        );

        if (inscriptionError) {
            setError('Erreur lors de l\'inscription: ' + inscriptionError.message);
            console.error('RLS Error Details:', inscriptionError);
            setLoading(false);
            return;
        }

        // 4. Redirect to dashboard
        router.push('/tableau-de-bord');
    };

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <Link href="/" className={styles.brand} aria-label="Tuto+ — Accueil">
                    <Image src="/logo.jpg" alt="" width={42} height={42} />
                    <span>Tuto<span className={styles.plus}>+</span></span>
                </Link>
                <Link href="/connexion" className={styles.login}>Déjà un compte? <span>Se connecter ↗</span></Link>
            </header>
            <div className={styles.layout}>
                <aside className={styles.coverage} aria-labelledby="coverage-title">
                    <div className={styles.coverageInner}>
                        <p className={styles.eyebrow}>L’accompagnement Tuto+</p>
                        <h2 id="coverage-title">Un premier pas.<br /><span>De nouveaux progrès.</span></h2>
                        <p className={styles.intro}>Un soutien adapté à votre enfant, à domicile dans nos quatre régions ou en ligne.</p>
                        <Image className={styles.map} src="/quebec-service-regions.svg" width={560} height={550}
                            alt="Carte du Québec blanche au contour vert, indiquant Val-des-Monts, Gatineau, Longueuil et Brossard." />
                        <p className={styles.mapCaption}>Val-des-Monts · Gatineau · Longueuil<br />Brossard et les environs</p>
                        <div className={styles.next}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 4h16v12H9l-5 4V4z M8 8h8 M8 12h5" /></svg>
                            <div><strong>Et après votre demande?</strong><p>Notre équipe vous contacte pour discuter de vos besoins et organiser l’accompagnement.</p></div>
                        </div>
                    </div>
                </aside>
                <div className={styles.panel}>
                    <div className={styles.formHeader}>
                        <p className={styles.eyebrow}>Votre parcours commence ici</p>
                        <h1>Faire sa demande</h1>
                        <p>Parlez-nous de votre enfant et du soutien dont il a besoin. Nous prendrons le relais avec vous.</p>
                        <span className={styles.requiredNote}>Les champs marqués d’un * sont obligatoires.</span>
                    </div>

                    {error && <div className={styles.error} role="alert">{error}</div>}

                    <form onSubmit={handleSubmit} className={styles.form} aria-busy={loading}>
                        <div className={styles.section}>
                            <h2 className={styles.sectionTitle}><span aria-hidden="true">01</span>Votre espace parent</h2>
                            <p className={styles.sectionHint}>Votre courriel et votre mot de passe vous permettront de suivre votre demande dans votre espace parent.</p>
                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="email">Courriel *</label>
                                    <input
                                        type="email"
                                        autoComplete="email"
                                        id="email"
                                        name="email"
                                        className={styles.input}
                                        placeholder="marie@example.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>
                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="password">Mot de passe *</label>
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        id="password"
                                        name="password"
                                        className={styles.input}
                                        placeholder="Minimum 6 caractères"
                                        value={formData.password}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="confirmPassword">Confirmer le mot de passe *</label>
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        className={styles.input}
                                        placeholder="Confirmez votre mot de passe"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <div className={styles.section}>
                            <h2 className={styles.sectionTitle}><span aria-hidden="true">02</span>Vous et votre enfant</h2>
                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="parentName">Nom complet du parent *</label>
                                    <input
                                        type="text"
                                        id="parentName"
                                        name="parentName"
                                        className={styles.input}
                                        placeholder="Marie Tremblay"
                                        value={formData.parentName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="studentName">Nom complet de l'élève *</label>
                                    <input
                                        type="text"
                                        id="studentName"
                                        name="studentName"
                                        className={styles.input}
                                        placeholder="Thomas Tremblay"
                                        value={formData.studentName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="phone">Numéro de téléphone *</label>
                                    <input
                                        type="tel"
                                        id="phone"
                                        name="phone"
                                        className={styles.input}
                                        placeholder="(819) 555-0123"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label} htmlFor="service">Service choisi *</label>
                                    <select
                                        id="service"
                                        name="service"
                                        className={styles.input}
                                        value={formData.service}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Sélectionnez un service</option>
                                        <option value="online">Primaire / Secondaire en ligne - 38 $ / heure</option>
                                        <option value="primaire">Primaire Présentiel - 43 $ / heure</option>
                                        <option value="secondaire">Secondaire Présentiel - 45 $ / heure</option>
                                        <option value="cegep_online">Cégep En Ligne - 40 $ / heure</option>
                                        <option value="cegep">Cégep Présentiel - 45 $ / heure</option>
                                        <option value="orthopedagogie">Orthopédagogie</option>
                                    </select>
                                </div>
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="address">Adresse de domicile *</label>
                                <input
                                    type="text"
                                    id="address"
                                    name="address"
                                    className={styles.input}
                                    placeholder="123 Rue Principale, Val-des-Monts, QC"
                                    value={formData.address}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                        </div>

                        <div className={styles.section}>
                            <h2 className={styles.sectionTitle}><span aria-hidden="true">03</span>Ses besoins scolaires</h2>
                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="schoolLevel">Niveau scolaire actuel *</label>
                                <select id="schoolLevel" name="schoolLevel" className={styles.input}
                                    value={formData.schoolLevel} onChange={handleChange} required>
                                    <option value="">Choisissez le niveau scolaire</option>
                                    {SCHOOL_LEVEL_GROUPS.map(group => (
                                        <optgroup key={group.label} label={group.label}>
                                            {group.levels.map(level => <option key={level} value={level}>{level}</option>)}
                                        </optgroup>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="subjects">Matières à travailler *</label>
                                <p id="subjects-hint" className={styles.hint}>Indiquez une ou plusieurs matières et, si vous le souhaitez, les notions à revoir.</p>
                                <textarea id="subjects" name="subjects" className={styles.textarea} rows={3}
                                    placeholder="Ex. : mathématiques (fractions), français (lecture et écriture)."
                                    value={formData.subjects} onChange={handleChange}
                                    aria-describedby="subjects-hint" maxLength={500} required />
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="mentalHealth">Besoins particuliers (optionnel)</label>
                                <input
                                    type="text"
                                    id="mentalHealth"
                                    name="mentalHealth"
                                    className={styles.input}
                                    placeholder="TDAH, dyslexie, anxiété, etc."
                                    value={formData.mentalHealth}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="specifications">Précisions sur la demande (optionnel)</label>
                                <textarea
                                    id="specifications"
                                    name="specifications"
                                    className={styles.textarea}
                                    placeholder="Précisez vos objectifs, vos disponibilités ou toute information utile."
                                    value={formData.specifications}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className={styles.section}>
                            <div className={styles.field}>
                                <label className={styles.terms}>
                                    <input
                                        type="checkbox"
                                        checked={acceptTerms}
                                        onChange={(e) => setAcceptTerms(e.target.checked)}
                                        required
                                    />
                                    <span>
                                        J'accepte les{' '}
                                        <Link href="/conditions-utilisation" target="_blank" className={styles.link}>
                                            conditions d'utilisation
                                        </Link>{' '}
                                        et la{' '}
                                        <Link href="/politique-de-confidentialite" target="_blank" className={styles.link}>
                                            politique de confidentialité
                                        </Link>
                                    </span>
                                </label>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className={styles.submit}
                            disabled={loading}
                        >
                            {loading ? 'Envoi de la demande…' : 'Envoyer ma demande'}
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                        </button>
                    </form>

                    <div className={styles.footer}>
                        <p>
                            Déjà un compte?{' '}
                            <Link href="/connexion" className={styles.link}>
                                Se connecter
                            </Link>
                        </p>
                        <p>
                            <Link href="/" className={styles.link}>
                                ← Retour à l'accueil
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
