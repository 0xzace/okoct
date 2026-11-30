# Roadmap

## V0.1 — 工程基础（当前）

状态：VERIFIED（本地证据已记录）。

- Astro 静态生成和基础页面。
- 三语言路由、字典、canonical、hreflang、sitemap、robots。
- Content Collections + Zod + 内容发布门禁。
- 单元、集成、E2E、构建和 SEO 产物验证。
- Docker/Nginx/CI 准备。

## V0.2 — 设计系统和搜索体验（DONE；专业内容门仍 Pending）

- 完成 Evidence Horizon 品牌、CSS Design Tokens、组件清单、布局规范和可访问性/动效规范。
- 完成三语言科学编辑型首页、主题/语言切换、真实空状态和 noindex 搜索入口。
- 保留 Pagefind 静态索引并增加渐进式搜索增强，不收集敏感健康信息。
- 完成响应式、主题、reduced-motion、键盘和截图验收；证据见 [V0.2 验证记录](../evidence/V0.2-VERIFICATION.md)。
- 真实作者、医学审核人、法律/合规负责人、证据存档流程和正式内容发布仍为 Pending。

## V0.2.1 — Visual Refinement & Production Quality（VERIFIED；专业内容门仍 Pending）

- 完成内容驱动首页、重复空状态收敛、体重管理方向 Hero 和 Evidence Horizon 视觉收敛。
- 完成移动端紧凑导航、Escape/焦点管理、主题同步和真实路由限制。
- 完成 axe、生产预览视觉测试和 Lighthouse 实验室基线；最终 Docker 证据见 [V0.2.1 验证记录](../evidence/V0.2.1-VERIFICATION.md)。
- 正式医学审核、法律/隐私门、真实用户性能和生产发布仍为 Pending。

## V0.3 — Content Engine（VERIFIED；专业内容门仍 Pending）

- 建立 Git + Astro Content Collections + Zod 内容实体和统一 repository。
- 建立主题集群、关键词、brief、参考资料、审核记录和 fail-closed 发布门禁。
- 生成经过门禁的文章/专题页面，集成内部链接、翻译关系、sitemap、hreflang 和 Pagefind。
- 建立 CLI、内容质量审计和首批 12 项非公开内容规划。
- 正式医学/法律/翻译审核、真实关键词 API、Search Console 和生产发布仍为 Pending。
- 工程验证证据见 [V0.3 验证记录](../evidence/V0.3-VERIFICATION.md)。

## V0.4 — Technical SEO Engine（工程 VERIFIED；外部数据和发布门仍 Pending）

- 完成本地静态构建/HTTP 预览爬取、页面快照和统一 SEO 规则结果格式。
- 完成 metadata、indexability、canonical、sitemap、robots、JSON-LD、内部链接、redirect、hreflang、图片、重复内容和关键词候选分析。
- 完成审计报告、JSON/CSV 产物、基线比较、SEO quality gate 和 SEO CLI。
- 本地构建审计与门禁可通过；远程 GitHub Actions CI 已 VERIFIED；Lighthouse 仅作为显式实验室命令，真实用户 Core Web Vitals、Search Console、真实关键词仍 Pending，自动生产部署因 artifact 校验失败为 BLOCKED。
- 工程证据见 [V0.4 验证记录](../evidence/V0.4-VERIFICATION.md)。

## V0.5 — International SEO & Thailand Localization（工程和研究基础 VERIFIED；专业发布门仍 Pending）

- 修复 Build Once, Deploy Same Artifact 契约：CI 上传 `manifest.json + dist/ + reports/`，Deploy 下载并验证同一产物；未执行生产 SSH 部署。
- 建立 Thailand market/locale contract、独立 localized metadata 校验、术语/监管来源/翻译 revision/hash 校验和国际 SEO audit CLI。
- 通过 OpenSEO 完成 2026-11-27 Thai seed、exact keyword metrics 和有限 desktop SERP 研究；真实 English/Chinese metrics、Search Console、专业医学/法律/翻译审核仍 Pending。
- 建立 18 个候选 seeds、5 个 Thai exact research records、4 个完整 SERP evidence records、SEO 观察对象和 12 项非公开本地化 content plan；未知指标保持 null。
- V0.5 工程与研究证据见 [V0.5 验证记录](../evidence/V0.5-VERIFICATION.md)。

## 不在路线图默认范围内

数据库、CMS、用户账号、诊断、个性化治疗、购药、处方、药品推广和医疗咨询不属于默认路线；若业务要改变，必须重新获得明确批准并完成架构和法律评审。
