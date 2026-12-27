import { defineRailway, github, project, service } from 'railway/iac'

// Railway 설정. 예전 server/railway.toml을 대신한다(Railway는 2027-01-01부터 toml을 읽지 않는다).
// 고친 뒤 railway config plan으로 바뀔 내용을 확인하고 railway config apply로 적용한다. push만으로는 적용되지 않는다.

// Pillarm 서비스만 관리한다. Postgres와 볼륨은 이 파일이 건드리지 않는다.
export const partial = 'Pillarm'

export default defineRailway((ctx) => {
  const production = ctx.environment === 'production'

  const pillarm = service('Pillarm', {
    source: github('Seungrok-J/Pillarm', { branch: 'master', checkSuites: false, rootDirectory: '/server' }),
    build: {
      builder: 'NIXPACKS',
      buildEnvironment: 'V3',
      buildCommand: 'npm install && npm run build && npx prisma generate',
    },
    // 켜질 때마다 DB 마이그레이션을 먼저 적용한다.
    start: 'npx prisma migrate deploy && npm start',
    deploy: { restartPolicyType: 'ON_FAILURE', restartPolicyMaxRetries: 10 },
    // 운영은 싱가포르, 스테이징은 미국 서부(지금 설정 그대로)
    replicas: production ? { 'asia-southeast1-eqsg3a': 1 } : { sfo: 1 },
    networking: { privateNetworkEndpoint: 'pillarm' },
  })

  return project('incredible-intuition', {
    // 환경변수는 Railway 화면에서만 관리한다. 이 파일은 읽지도 바꾸지도 않는다.
    variables: { managed: false },
    resources: [pillarm],
  })
})
