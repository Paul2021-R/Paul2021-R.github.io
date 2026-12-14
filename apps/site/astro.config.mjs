import { defineConfig } from 'astro/config';

// 데모: 전부 정적으로 만든다. 회사별 이력서(토큰)만 나중에 Worker로 뺀다.
export default defineConfig({
  site: 'https://paul2021-r.github.io',
  // 'file' = about.html · {슬러그}.html 로 낸다. Jekyll 글 주소(.html)를 그대로 재현하기 위해서다.
  build: { format: 'file' },
  server: { host: true, port: 4321 },
  devToolbar: { enabled: false },
  vite: {
    // 검토용으로 밖에서 들어오는 호스트(예: Tailscale Serve)는 환경 변수로만 받는다. 저장소에 주소를 남기지 않는다.
    server: { allowedHosts: (process.env.DEV_ALLOWED_HOSTS || '').split(',').filter(Boolean) },
  },
});
