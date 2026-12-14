# Astro 사이트 배포 전환 체크리스트

배포 워크플로는 `.github/workflows/deploy-astro.yml`이다. `main`에 push되거나 수동 실행(workflow_dispatch)하면 `npm ci` → `npm run build` → 글 주소 검사 → Pages 업로드 → 배포 순으로 돈다.

## 전환 전 로컬 확인

- [ ] 빌드 뒤 글 주소 검사를 통과한다.

```sh
npm run build
node scripts/check-post-urls.mjs            # 기본 경로 apps/site/dist
```

- [ ] `apps/site/public/assets`가 심볼릭 링크(`-> ../../../assets`)로 커밋되어 있다(`git ls-files -s apps/site/public/assets`의 모드가 `120000`).

## 전환 순서

1. [ ] 저장소 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 바꾼다. 이 시점부터 `main` 브랜치 기반 Jekyll 빌드는 돌지 않는다.
2. [ ] `demo/astro-site`를 `main`에 병합하고 push한다.
3. [ ] Actions 탭에서 `Deploy Astro site to Pages` 실행을 확인한다.
   - `Check Jekyll post URLs` 단계에 `통과: N/N`이 찍혀야 한다. 누락이 하나라도 있으면 업로드 전에 실패한다.
   - `deploy` 작업의 환경 URL로 사이트를 연다.
4. [ ] 기존 글 주소 몇 개(한글 카테고리 포함)와 `/assets/...` 이미지, `/_astro/...` 자산이 열리는지 확인한다.

순서는 1 → 2가 안전하다. 2를 먼저 하면 그 push로 Jekyll 빌드(브랜치 소스)와 워크플로가 함께 돌고, 워크플로의 배포 단계는 소스가 Actions가 아니어서 실패한다. 그 경우 1을 한 뒤 Actions 탭에서 수동 실행(Run workflow)하면 된다.

## 주의

- `github-pages` 환경의 배포 브랜치 규칙이 `main`만 허용한다. 다른 브랜치에서 수동 실행하면 배포 단계가 거부된다.
- 산출물 크기는 약 260MB다(Pages 공식 한도 1GB).

## 되돌리기

병합 계획상 `main`의 Jekyll 파일(`_config.yml`·`_layouts`·`_includes`·`_sass`·`_posts`·`assets` 등)은 지워지지 않고 Astro 파일(`apps/`·`packages/`·`package.json` 등)만 추가된다. 그래서 되돌리기는 설정 전환 하나다.

1. [ ] Settings → Pages → Source를 **Deploy from a branch**, 브랜치 `main` / 폴더 `/ (root)`로 바꾼다.
2. [ ] Actions 탭에서 `pages build and deployment` 실행이 끝나는지 확인한다.
3. [ ] 다시 Astro로 갈 때는 Source를 GitHub Actions로 되돌리고 워크플로를 수동 실행한다.

되돌린 상태에서는 Jekyll이 `apps/`·`packages/`·`docs/`·`scripts/`도 처리한다. `.astro` 파일은 `---`로 시작해 Jekyll이 front matter가 있는 페이지로 읽고, `LegacyRedirect.astro`의 `define:vars={{ ... }}`는 Liquid 구문으로 해석된다. 경고로 끝날지 빌드 실패가 될지는 확인하지 않았다. 되돌리기를 설정 전환 하나로 확실히 하려면 병합 전에 `_config.yml`의 `exclude`에 아래를 더해 둔다.

```yaml
exclude:
  - temp
  - temp/**/*
  - apps
  - packages
  - docs
  - scripts
  - node_modules
  - package.json
  - package-lock.json
```
