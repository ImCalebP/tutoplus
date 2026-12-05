# Informations scolaires des demandes

Le formulaire /inscription est présenté comme « Faire sa demande ». Les nouveaux envois exigent un niveau scolaire et un texte décrivant les matières (500 caractères maximum). Les comptes, rôles, identifiants et demandes déjà enregistrées ne sont pas modifiés.

## Stockage et déploiement

La migration additive `supabase/migrations/20261203_request_academic_details.sql` ajoute deux colonnes TEXT nullables, `school_level` et `subjects`, sans contrainte imposée aux anciennes demandes. Elle est idempotente et peut être exécutée dans l’éditeur SQL Supabase. Le schéma initial est également mis à jour. Cette migration n’a pas été exécutée à distance par cette PR.

Le code fonctionne aussi avant la migration : si Supabase rejette l’insertion parce qu’une de ces deux colonnes manque (PGRST204 ou 42703), il réessaie une seule fois avec les colonnes existantes et conserve les informations scolaires ainsi que les notes dans une enveloppe JSON versionnée dans `specifications`. Aucune autre erreur n’entraîne un nouvel essai. Une migration appliquée plus tard ne masque pas ces demandes : les deux formats restent pris en charge.

Le composant partagé `AcademicDetails` affiche le niveau, les matières et les précisions dans les vues administrateur et parent. Les données absentes affichent « Non renseigné(e)s ». Le texte libre des anciens dossiers est conservé tel quel. Le contenu scolaire n’est pas ajouté à l’API des tuteurs ni aux métadonnées d’authentification.

## Vérification

Exécuter avec Node 22.6+ (Node 24 utilisé pour la validation) :

```sh
node --experimental-strip-types --test tests/academic-details.test.mjs
```

Les tests couvrent les anciens dossiers, les champs nullables, l’écriture avec et sans migration, la préservation des notes, la validation des nouveaux champs et l’absence de nouvel essai après une erreur réseau/de permissions/de contrainte.

La création réelle d’un compte et une insertion dans la base de production ne font pas partie des tests automatisés.
