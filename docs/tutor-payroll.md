# Rémunération des tuteurs

## Activation

Sur un nouveau déploiement, exécuter d’abord `supabase/migrations/20261205_profile_role_protection.sql`, puis `supabase/migrations/20261204_tutor_payroll.sql` dans le SQL Editor du projet Supabase. Ces scripts exigent les tables existantes `profiles`, `tutor_assignments` et `tutoring_sessions`. Les migrations sont transactionnelles et peuvent être réexécutées.

**Activation effectuée sur le projet TutoPlus le 5 décembre 2026.** Le suivi des paies, la protection des rôles et l’état « Contrat envoyé » sont activés. Les compteurs des profils, demandes et séances sont identiques avant et après l’activation. Aucun versement réel n’a été enregistré. Netlify n’applique pas automatiquement ces migrations sur d’autres projets.

La migration distincte `20261204_request_contract_sent_status.sql` active l’état « Contrat envoyé ».

La migration `20261205_parent_payment_admin_only.sql`, appliquée le 5 décembre 2026, réserve le statut de paiement du parent à l’administration. Les tuteurs le consultent en lecture seule. La base bloque les changements directs et la création d’une séance déjà payée par un tuteur ; une séance réglée par le parent ne peut pas être supprimée par le tuteur pour contourner cette protection. Les paiements existants sont conservés.

## Utilisation

- Le tuteur choisit explicitement le format lors de la création d’une séance : en ligne (25 $/h) ou en présentiel (30 $/h).
- Une séance terminée doit être marquée comme complétée. Seules les séances complétées, avec format et durée valides, non encore réglées au tuteur, entrent dans « Prochaine paie ».
- Les durées partielles sont calculées à la minute et arrondies au cent par séance. L’heure de fin doit être supérieure à celle de début ; les séances traversant minuit ne sont pas prises en charge.
- Dans Administration → Paies des tuteurs (onglet « Paies »), filtrer la rémunération par tuteur. La recherche filtre les séances affichées sans modifier les totaux de paie du tuteur sélectionné. Après avoir effectué le versement, choisir « Enregistrer le versement » pour chacune des séances concernées. La confirmation affiche le montant et le titre. Cette commande enregistre le règlement ; elle ne transfère pas d’argent. L’onglet Séances conserve la gestion des rencontres et du paiement des parents.
- Le tuteur retrouve le montant et la date d’enregistrement dans « Versements reçus ». « Actualiser » recharge toutes les séances et tous les versements, au-delà de la limite habituelle de 1 000 lignes.
- Aucune date de paie n’est inventée : la prochaine paie est une estimation des séances actuellement admissibles.

## Compatibilité et protection de l’historique

Le paiement des parents (`is_paid`) est conservé et reste indépendant du règlement au tuteur. Les données des comptes et demandes existants ne sont pas réécrites.

Les anciennes séances restent sans format tant qu’une personne ne le confirme pas. Seules celles déjà marquées « completed » reçoivent la confirmation de réalisation lors de la migration. Une ancienne facture ou un reçu seul ne prouve pas la réalisation : le tuteur ou l’administrateur doit la confirmer sans perdre le statut de facturation.

Le nouveau formulaire exige le format. Pour que les clients déjà ouverts et la version en production restent compatibles pendant le déploiement, la base accepte aussi les séances créées ou complétées sans format par l’ancien écran. Ces séances restent exclues du calcul et de l’enregistrement d’un versement tant que leur format n’est pas précisé.

Le déploiement existant désactivait la RLS sur les profils. Une protection dédiée empêche désormais un utilisateur ordinaire d’élever son rôle, de remplacer l’identité d’un profil ou de supprimer des profils. La création de comptes par Supabase et les actions administrateur sont conservées. Les règles de lecture historiques ne sont pas modifiées par cette protection.

Avant de préparer la première paie, vérifier les anciennes séances et enregistrer les règlements déjà effectués. Aucun paiement historique n’est supposé ou créé par la migration. La date affichée correspond à la date d’enregistrement dans la plateforme.

Les versements sont dans une table distincte `tutor_payments`, accessible en lecture au tuteur concerné et aux administrateurs, jamais aux parents ou aux autres tuteurs. L’écriture passe par une fonction réservée aux administrateurs. Le serveur vérifie la version de la séance, le montant, la réalisation et le format, puis enregistre le montant et l’auteur sous verrou de ligne. La clé unique empêche un double règlement.

Une séance réglée ne peut plus être supprimée ni voir sa durée, son format, ses participants ou sa réalisation modifiés. Les mises à jour de facturation parent et les notes restent possibles. Les comptes référencés par un versement ne peuvent pas être supprimés en cascade ; leur historique doit être conservé. Une correction exceptionnelle d’un règlement doit être traitée par l’administrateur de la base avec une trace comptable, pas par une modification libre du tuteur.

## Vérification

- `node --experimental-strip-types --test tests/tutor-payroll.test.mjs tests/academic-details.test.mjs`
- `node node_modules/typescript/bin/tsc --noEmit`
- `npm run build`
- Tests PostgreSQL isolés : installer `@electric-sql/pglite` dans un environnement de test, puis lancer `node --test tests/tutor-payroll-db.test.mjs`. Si installé ailleurs, définir `PGLITE_TEST_MODULE` à l’URL `file:///…/node_modules/@electric-sql/pglite/dist/index.js`.

Les tests SQL utilisent exclusivement des comptes et séances fictifs dans une base en mémoire. Ils couvrent les permissions, la confidentialité, les anciennes séances, les tarifs, les montants obsolètes, les doubles règlements et l’intégrité de l’historique.
