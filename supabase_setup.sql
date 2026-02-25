-- ============================================================
-- Script SQL UNIQUE - Supabase : amical_etudiant
-- (SECURISE + RLS + RPC + AUDIT COMPLET + INDEX)
-- À exécuter dans : Supabase Dashboard > SQL Editor
-- ============================================================

-- ============================================================
-- A) PROFILS (utilisateurs)
-- ============================================================

-- 0) Table profils
CREATE TABLE IF NOT EXISTS public.profils (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nom_complet  TEXT,
  prenom       TEXT,
  nom          TEXT,
  email        TEXT,
  role         TEXT NOT NULL DEFAULT 'membre',     -- membre | bureau | admin
  statut       TEXT NOT NULL DEFAULT 'pending',    -- pending | active | blocked
  cree_le      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  modifie_le   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  categorie    TEXT CHECK (categorie IN ('diplome', 'eleve', 'etudiant')),
  specialite   TEXT,
  fonction     TEXT,
  etablissement TEXT,
  universite   TEXT,
  telephone    TEXT,
  CONSTRAINT profils_role_check   CHECK (role   IN ('membre','bureau','admin')),
  CONSTRAINT profils_statut_check CHECK (statut IN ('pending','active','blocked'))
);

-- Index utiles
CREATE INDEX IF NOT EXISTS profils_statut_idx ON public.profils(statut);
CREATE INDEX IF NOT EXISTS profils_role_idx   ON public.profils(role);

-- 1) Trigger : maj automatique de modifie_le
CREATE OR REPLACE FUNCTION public.maj_modifie_le()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.modifie_le = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profils_maj_modifie_le ON public.profils;
CREATE TRIGGER trg_profils_maj_modifie_le
  BEFORE UPDATE ON public.profils
  FOR EACH ROW EXECUTE FUNCTION public.maj_modifie_le();

-- 2) Trigger : création automatique du profil à l'inscription
CREATE OR REPLACE FUNCTION public.creer_profil_nouvel_utilisateur()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Désactiver temporairement le trigger d'audit pour l'inscription initiale
  SET LOCAL session_replication_role = 'replica';

  INSERT INTO public.profils (id, nom_complet, prenom, nom, email, role, statut, categorie, specialite, fonction, etablissement, universite, telephone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'prenom',
    NEW.raw_user_meta_data->>'nom',
    NEW.email,
    'membre',
    'pending',
    NEW.raw_user_meta_data->>'categorie',
    NEW.raw_user_meta_data->>'specialite',
    NEW.raw_user_meta_data->>'fonction',
    NEW.raw_user_meta_data->>'etablissement',
    NEW.raw_user_meta_data->>'universite',
    NEW.raw_user_meta_data->>'telephone'
  )
  ON CONFLICT (id) DO NOTHING;

  -- Réactiver le système d'audit normal
  SET LOCAL session_replication_role = 'origin';

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Cas de secours absolu: On rétablit le comportement normal pour ne pas perturber la base entière et on logue l'erreur
  SET LOCAL session_replication_role = 'origin';
  RAISE WARNING 'Echec de l"insertion silencieuse du profil (Supabase 500 error catché): %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auth_creation_utilisateur ON auth.users;
CREATE TRIGGER trg_auth_creation_utilisateur
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.creer_profil_nouvel_utilisateur();

-- 3) Trigger : synchro email si auth.users.email change
CREATE OR REPLACE FUNCTION public.synchro_email_profil()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profils
      SET email = NEW.email
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auth_maj_email_utilisateur ON auth.users;
CREATE TRIGGER trg_auth_maj_email_utilisateur
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.synchro_email_profil();

-- 4) Fonction : est_staff (admin/bureau actifs)
CREATE OR REPLACE FUNCTION public.est_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.profils p
       WHERE p.id = auth.uid()
         AND p.role IN ('admin','bureau')
         AND p.statut = 'active'
     );
$$;

-- 5) RPC : lister profils actifs (sans email)
CREATE OR REPLACE FUNCTION public.lister_profils_actifs()
RETURNS TABLE (
  id UUID,
  nom_complet TEXT,
  role TEXT,
  cree_le TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.nom_complet, p.role, p.cree_le
  FROM public.profils p
  WHERE p.statut = 'active';
$$;

-- 6) RPC staff : changer role/statut
CREATE OR REPLACE FUNCTION public.admin_definir_role_statut(
  p_id_utilisateur UUID,
  p_role TEXT DEFAULT NULL,
  p_statut TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.est_staff() THEN
    RAISE EXCEPTION 'Accès refusé : admin/bureau uniquement';
  END IF;

  IF p_role IS NOT NULL AND p_role NOT IN ('membre','bureau','admin') THEN
    RAISE EXCEPTION 'Rôle invalide';
  END IF;

  IF p_statut IS NOT NULL AND p_statut NOT IN ('pending','active','blocked') THEN
    RAISE EXCEPTION 'Statut invalide';
  END IF;

  UPDATE public.profils
  SET
    role   = COALESCE(p_role, role),
    statut = COALESCE(p_statut, statut)
  WHERE id = p_id_utilisateur;
END;
$$;

-- 7) RLS sur profils + permissions
ALTER TABLE public.profils ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profils_select_soi" ON public.profils;
CREATE POLICY "profils_select_soi"
  ON public.profils FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profils_select_staff" ON public.profils;
CREATE POLICY "profils_select_staff"
  ON public.profils FOR SELECT
  USING (public.est_staff());

DROP POLICY IF EXISTS "profils_update_soi" ON public.profils;
CREATE POLICY "profils_update_soi"
  ON public.profils FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Interdire la suppression via client
DROP POLICY IF EXISTS "profils_pas_de_suppression_client" ON public.profils;
CREATE POLICY "profils_pas_de_suppression_client"
  ON public.profils FOR DELETE
  USING (FALSE);

-- Permissions : pas d'INSERT côté client (création via trigger), update uniquement nom_complet
REVOKE ALL ON TABLE public.profils FROM anon, authenticated;
GRANT SELECT ON TABLE public.profils TO authenticated;
GRANT UPDATE(nom_complet) ON TABLE public.profils TO authenticated;

-- Droits d'exécution des fonctions
REVOKE ALL ON FUNCTION public.est_staff() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.lister_profils_actifs() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_definir_role_statut(UUID, TEXT, TEXT) FROM anon, authenticated;

GRANT EXECUTE ON FUNCTION public.est_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.lister_profils_actifs() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_definir_role_statut(UUID, TEXT, TEXT) TO authenticated;

-- ============================================================
-- B) AUDIT (qui a touché quoi)
-- ============================================================

-- 8) Table journal d'audit
CREATE TABLE IF NOT EXISTS public.journal_audit (
  id                BIGSERIAL PRIMARY KEY,
  survenu_le        TIMESTAMPTZ NOT NULL DEFAULT now(),

  schema_nom        TEXT NOT NULL,
  table_nom         TEXT NOT NULL,
  action            TEXT NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),

  acteur_uid        UUID NULL,
  acteur_email      TEXT NULL,
  acteur_role       TEXT NULL,

  ip_client         INET NULL,
  agent_utilisateur TEXT NULL,

  cle_primaire      JSONB NULL,
  donnees_avant     JSONB NULL,
  donnees_apres     JSONB NULL
);

-- Index (performance admin)
CREATE INDEX IF NOT EXISTS journal_audit_table_date_idx
ON public.journal_audit (table_nom, survenu_le DESC);

CREATE INDEX IF NOT EXISTS journal_audit_acteur_date_idx
ON public.journal_audit (acteur_uid, survenu_le DESC);

CREATE INDEX IF NOT EXISTS journal_audit_action_idx
ON public.journal_audit (action);

-- RLS sur journal_audit
ALTER TABLE public.journal_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "journal_audit_select_staff" ON public.journal_audit;
CREATE POLICY "journal_audit_select_staff"
  ON public.journal_audit FOR SELECT
  USING (public.est_staff());

-- Interdire toute écriture depuis le client
DROP POLICY IF EXISTS "journal_audit_pas_ecriture_client" ON public.journal_audit;
CREATE POLICY "journal_audit_pas_ecriture_client"
  ON public.journal_audit FOR INSERT
  WITH CHECK (FALSE);

REVOKE ALL ON TABLE public.journal_audit FROM anon, authenticated;
GRANT SELECT ON TABLE public.journal_audit TO authenticated; -- RLS filtre à staff

-- 9) Fonction trigger d'audit (générique)
CREATE OR REPLACE FUNCTION public.declencheur_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid     uuid;
  v_email   text;
  v_role    text;
  v_ip      inet;
  v_ua      text;
  v_headers jsonb;
  v_pk      jsonb;
BEGIN
  -- Qui ?
  v_uid := auth.uid();

  IF v_uid IS NOT NULL THEN
    SELECT p.email, p.role INTO v_email, v_role
    FROM public.profils p
    WHERE p.id = v_uid;
  END IF;

  -- IP / user-agent (si disponibles via request.headers)
  BEGIN
    v_headers := current_setting('request.headers', true)::jsonb;
    v_ua := v_headers->>'user-agent';

    IF (v_headers ? 'x-forwarded-for') THEN
      v_ip := split_part(v_headers->>'x-forwarded-for', ',', 1)::inet;
    END IF;
  EXCEPTION WHEN others THEN
    v_headers := NULL;
    v_ua := NULL;
    v_ip := NULL;
  END;

  -- Clé primaire (si colonne "id" existe)
  IF TG_OP IN ('UPDATE','DELETE') THEN
    IF to_jsonb(OLD) ? 'id' THEN
      v_pk := jsonb_build_object('id', to_jsonb(OLD)->'id');
    END IF;
  ELSE
    IF to_jsonb(NEW) ? 'id' THEN
      v_pk := jsonb_build_object('id', to_jsonb(NEW)->'id');
    END IF;
  END IF;

  INSERT INTO public.journal_audit (
    schema_nom, table_nom, action,
    acteur_uid, acteur_email, acteur_role,
    ip_client, agent_utilisateur,
    cle_primaire, donnees_avant, donnees_apres
  )
  VALUES (
    TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP,
    v_uid, v_email, v_role,
    v_ip, v_ua,
    v_pk,
    CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.declencheur_audit() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.declencheur_audit() TO authenticated;

-- 10) Activer l'audit sur les tables (au moins profils)
DROP TRIGGER IF EXISTS trg_audit_profils ON public.profils;
CREATE TRIGGER trg_audit_profils
AFTER INSERT OR UPDATE OR DELETE ON public.profils
FOR EACH ROW EXECUTE FUNCTION public.declencheur_audit();

-- (Ajoute ici d'autres triggers d'audit si tu as d'autres tables)
-- Exemple :
-- DROP TRIGGER IF EXISTS trg_audit_votes ON public.votes;
-- CREATE TRIGGER trg_audit_votes
-- AFTER INSERT OR UPDATE OR DELETE ON public.votes
-- FOR EACH ROW EXECUTE FUNCTION public.declencheur_audit();

-- ============================================================
-- C) BOOTSTRAP (UNE FOIS) : premier admin
-- ============================================================
-- UPDATE public.profils SET role='admin', statut='active' WHERE email='votre@email.com';

-- ============================================================
-- D) EXEMPLES DE CONSULTATION (staff)
-- ============================================================
-- SELECT * FROM public.journal_audit ORDER BY survenu_le DESC LIMIT 200;
-- SELECT survenu_le, action, acteur_email, acteur_role, table_nom, cle_primaire
-- FROM public.journal_audit
-- WHERE table_nom='profils'
-- ORDER BY survenu_le DESC;