-- Supabase 보안 점검(rls_disabled_in_public, sensitive_columns_exposed) 대응.
-- 서버는 테이블 소유자(postgres)로 접속하므로 RLS를 켜도 그대로 동작한다.
-- 정책은 일부러 만들지 않는다: anon/authenticated 는 아무 행도 못 본다.
-- FORCE ROW LEVEL SECURITY 는 걸지 않는다 (서버까지 막힘).
-- 여러 번 실행해도 안전하다 (운영 SQL Editor에서 먼저 적용해 둘 수 있음).

ALTER TABLE "User"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SocialConnection"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CareCircle"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CareMember"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SharePolicy"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DoseEventSnapshot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RefreshToken"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Medication"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Schedule"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DoseEvent"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FeatureFlag"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScanUsage"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InviteCode"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Data API 역할의 권한 회수 (Supabase에만 있는 역할이라 존재할 때만)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated';
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
      EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';
      EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated';
    END IF;
  END IF;
END
$$;
