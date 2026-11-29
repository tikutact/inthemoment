<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# デプロイ運用ルール（厳守）

**本番にデプロイする前に、必ず git にコミットすること。**

- 本番反映は原則 `git push`（GitHub連携の自動デプロイ）に一本化する。
- `vercel --prod`（ローカルからのCLIデプロイ）を、対応するコミットなしで実行しない。どうしても使う場合は、必ず先に同じ内容をコミットしてから実行する。
- 作業を始める前に `git status` がクリーンか／`origin/main` と本番が一致しているかを確認する。

**理由:** 2026年6月、過去セッションが `vercel --prod` でローカルから本番デプロイしたのに git へコミットせず、本番だけが進んで git が取り残される「ねじれ」が発生した（hero動画圧縮・gallery case-05追加・sitemap/next.config 等）。git が本番の正しい姿を表さなくなると、知らずに本番を上書き・巻き戻す危険がある。二度と起こさないこと。

# ジャーナル下書きのルール（2026-07-11）

**下書きを書いたら、必ず `~/journal-drafts/inthemoment-drafts/`（Obsidian vault）に置くこと。**

- ユーザーのチェックは毎回Obsidian（リーディングビュー）で行う。localhostプレビューのURL案内は不要
- repoの `content/journal/` に置いてよいのは公開が承認された記事のみ（詳細は `.claude/skills/journal-publish/SKILL.md`）

# ジャーナルページの演出ルール（2026-07-23）

**記事ページはページ表示時のフェードインを標準とする。**

- 現行実装: `app/journal/[slug]/page.tsx` — タイトル→カバー→目次→本文の順に `caseFadeIn 0.8s ease forwards`・`animationDelay` 150ms刻みで段階表示
- 一覧 `app/journal/page.tsx` も同様 — ラベル→タブ→カード（60msずらし・`Math.min(i, 8)` で9枚目以降は同時）
- 新規のジャーナル関連ページ・改修時もこの演出を維持する（外さない）
- アニメーションは新しいkeyframesを増やさず、`globals.css` の既存語彙（`caseFadeIn` / `navFadeIn` / `heroFadeIn`）を流用する。透明度中心の穏やかな動きがサイトのトーン。スライドイン等の主張が強い動きは提案しない

# ジャーナル記事の目次（2026-07-28）

**目次は記事mdに手書きしない。本文の `## 見出し` から自動生成する。**

- 実装: `lib/toc.ts`（`extractToc` で見出しを拾い、`addHeadingIds` で `<h2>` に `id="section-N"` を振る）→ `app/journal/[slug]/page.tsx` がカバーと本文の間に描画
- `##` が2つ以上ある記事にだけ出す。見出しを足す・消す・並べ替えれば目次も自動で追随する
- アンカーidは日本語見出しをそのまま使わず連番（日本語idはURLで%エンコードされ読めなくなるため）。固定ナビ対策に `.prose-journal h2 { scroll-margin-top }` を入れてある
- 記事本文に目次のmarkdownを書き足さないこと（二重表示になる）

# 料金の元データ（2026-11-29）

**金額は `lib/pricing.json` が元。ページに金額を手打ちしない。**

- トップ・/plan・各プラン・特商法・Q&A・構造化データ（priceRange）・llms.txt は `lib/pricing.ts`（`planPrice` / `fees` / `priceRange`）経由で読む
- 利用規約（`app/terms`）と記事（`content/journal`）、契約書PDFは手書きのまま（規約は契約の中身なので改定日を付けて意図して直す／記事の金額はChatGPT対策で残す）
- `npm run build` の前に `scripts/price-check.mjs` が走り、手書きの金額が料金表と食い違うとビルドが止まる（`npm run price:check` で単体実行）。よその金額（平均など）で止まったら、スクリプトの `isOutside` で外す
- チェックの限界: プラン名と金額が別の行（mdの表の見出しと中身など）にあると、どのプランの金額かまでは確かめない。プラン名の無い「○,○○○円」（会場の利用料など）は見ない。プラン名の無い金額はどれか1つのプランの料金と合えば通す（PHOTOとMOVIEが同額のため）。土日祝の総額例（「20万5000円に1万円を足して21万5000円」）は、値上げ後の別の料金と偶然同じ額になると見逃す
- `pricing.json` には公開中のプランだけを置く（構造化データの価格帯に入るため）
- 料金を変える手順: pricing.json → price:check が挙げる規約・記事を直す → 規約の改定日 → 契約書PDF
