/**
 * public 스키마 테이블의 RLS 상태와 anon/authenticated 권한을 출력한다. 읽기 전용.
 *
 *   cd server
 *   DATABASE_URL="<스테이징 또는 운영 접속 문자열>" npx tsx scripts/checkRls.ts
 *
 * 기대값: 모든 테이블 rls_on = true, rls_forced = false, anon_select/auth_select = false
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.$queryRaw<
    { table_name: string; owner: string; rls_on: boolean; rls_forced: boolean; anon_select: boolean | null; auth_select: boolean | null }[]
  >`
    select c.relname as table_name,
           pg_get_userbyid(c.relowner) as owner,
           c.relrowsecurity as rls_on,
           c.relforcerowsecurity as rls_forced,
           case when exists (select 1 from pg_roles where rolname = 'anon')
                then has_table_privilege('anon', c.oid, 'SELECT') end as anon_select,
           case when exists (select 1 from pg_roles where rolname = 'authenticated')
                then has_table_privilege('authenticated', c.oid, 'SELECT') end as auth_select
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
    order by 1`;
  console.table(rows);
  const bad = rows.filter((r) => !r.rls_on || r.rls_forced || r.anon_select || r.auth_select);
  if (bad.length) {
    console.error(`문제 있는 테이블 ${bad.length}개: ${bad.map((r) => r.table_name).join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log('모든 테이블 잠김 확인');
  }
}

main().finally(() => prisma.$disconnect());
