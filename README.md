# OKOCT Health

OKOCT Health 是面向泰国市场的独立、非商业健康知识网站。当前版本为 `0.5.0`，在 V0.4 Technical SEO Engine 基础上完成 Thailand-first International SEO & Localization 基础；当前仍不发布未经真实专业审核的正式医学文章。

## 当前范围

- Astro 静态生成，默认语言为 `th`，支持 `th`、`en`、`zh-Hans`，URL 前缀为 `/th/`、`/en/`、`/zh/`。
- 类型安全的 i18n、canonical、hreflang、Open Graph、JSON-LD、sitemap 和 robots.txt 基础设施。
- Content Collections + Zod 内容模型，以及构建前/构建后内容发布门禁。
- 语义 HTML、键盘焦点、深色/浅色/系统主题和 reduced-motion 基础支持。
- Evidence Horizon 品牌资产、CSS Design Tokens、原生 Astro 组件、响应式首页和 noindex 搜索页。
- 内容为空时隐藏重复的文章/研究区块；正式内容必须通过发布门禁后才显示摘要。
- V0.3 Content Engine：类型安全实体、主题/关键词/brief、参考文献、审核记录、生命周期、统一 repository、fail-closed 发布门禁、文章页面和内容审计。
- V0.4 Technical SEO Engine：本地 dist/HTTP 爬取、metadata/indexability/canonical/sitemap/robots/JSON-LD/hreflang/内部链接/图片/重复内容/关键词规则、审计报告、回归基线和质量门禁。
- V0.5 International SEO & Thailand Localization：Thailand market/locale contract、独立本地化 metadata、research provenance、Thai keyword/SERP evidence registry、三语言术语/监管来源/翻译 revision 校验、国际 SEO audit CLI 和 Build Once, Deploy Same Artifact 部署契约。
- 移动端紧凑导航、Escape/焦点管理、axe-core 检查、生产构建截图和 Lighthouse 实验室基线。
- Vitest、Playwright、TypeScript、ESLint、Prettier、Pagefind、Docker、Nginx 和 GitHub Actions 配置。

V0.2 仍不包含数据库、后端、CMS、账号、支付、购药、诊断、个性化治疗、剂量建议、在线诊疗或敏感健康信息收集。

## 本地开发

```bash
pnpm install --frozen-lockfile
pnpm dev
```

常用命令：

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test:unit
pnpm test:integration
pnpm validate:content
pnpm build
pnpm validate:seo
pnpm seo:audit
pnpm seo:gate
pnpm test:e2e
pnpm exec playwright test tests/e2e/accessibility.spec.ts
```

完整静态验收使用 `pnpm verify:static`；完整验收使用 `pnpm verify`。`pnpm seo:baseline` 保存显式 SEO 基线，`pnpm seo:compare` 比较当前报告；浏览器依赖首次使用 Playwright 时执行 `pnpm exec playwright install chromium`。

## 合规状态

V0.1 的内容 fixture 明确标记为 `draft`、`test-only` 和不可索引。正式医学内容必须具备可验证来源，并经过真实的事实核查、专业医学审核、合规审核和翻译审核后，才允许进入公开构建。自动化门禁不能替代专业人员审核。

本地 Docker 镜像构建、Nginx 容器 HTTP/安全头检查已通过；V0.5 已修复 GitHub Actions artifact 路径契约，但未执行生产 SSH 部署。Cloudflare、Search Console、真实用户性能测量、正式医学审核、法律审核和专业翻译审核仍为 Pending。本仓库不包含生产凭据。

## 文档

- [项目主计划](docs/00-MASTER-PLAN.md)
- [系统架构](docs/architecture/SYSTEM-ARCHITECTURE.md)
- [技术 SEO](docs/seo/TECHNICAL-SEO.md)
- [内容模型](docs/content/CONTENT-SCHEMA.md)
- [发布清单](docs/compliance/RELEASE-CHECKLIST.md)
- [V0.1 验证证据](docs/evidence/V0.1-VERIFICATION.md)
- [V0.2 设计说明](docs/superpowers/specs/2026-11-27-okoct-v0.2-design.md)
- [V0.2 任务状态](docs/roadmap/V0.2-TASKS.md)
- [V0.2 验证证据](docs/evidence/V0.2-VERIFICATION.md)
- [V0.2.1 设计说明](docs/superpowers/specs/2026-11-27-okoct-v0.2.1-visual-refinement-design.md)
- [V0.2.1 实施计划](docs/superpowers/plans/2026-11-27-okoct-v0.2.1-visual-refinement-plan.md)
- [V0.2.1 验证证据](docs/evidence/V0.2.1-VERIFICATION.md)
- [V0.3 内容架构](docs/content/CONTENT-ARCHITECTURE.md)
- [V0.3 任务状态](docs/roadmap/V0.3-TASKS.md)
- [V0.4 Technical SEO 任务状态](docs/roadmap/V0.4-TASKS.md)
- [V0.5 International SEO 任务状态](docs/roadmap/V0.5-TASKS.md)
- [V0.5 验证证据](docs/evidence/V0.5-VERIFICATION.md)
- [V0.4 SEO 架构](docs/seo/SEO-ARCHITECTURE.md)
- [V0.4 SEO 规则](docs/seo/SEO-AUDIT-RULES.md)
