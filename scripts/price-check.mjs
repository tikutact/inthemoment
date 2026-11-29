// 手書きの料金（利用規約・記事・そのほかのページ）が lib/pricing.json と食い違っていないかを見る。
// 値上げで pricing.json を変えたのに規約や記事に古い金額が残っている、を捕まえるのが目的。食い違えばビルドを止める。
//
// 見る金額: 「¥100,000」「¥100000」「10万円」「15万5000円」「15万5,000円」「20万5千円」「1.5万円」、
//   それに文の中にプラン名がある「100,000円」（プラン名の無い「○,○○○円」は会場の利用料など、よその金額が多いので見ない）。
//   全角（￥・１０・＋）は半角に直してから見る。
// プラン名（PHOTO / PHOTO + MOVIE / MOVIE / 写真のみ / 写真と映像 / 映像のみ）が同じ文の中で金額より前にあれば、
//   そのプランの金額（通常・ヘアメイク付き・その差額、文に土日祝の話があれば土日祝を足した総額）かまで確かめる。
// 限界: プラン名と金額が別の行（md の表の見出しと中身など）にあると、プランまでは確かめられない。
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const pricing = JSON.parse(readFileSync("lib/pricing.json", "utf8"));
const { weekend, overnight } = pricing.fees;
const plans = pricing.plans;
const diffs = [...new Set(Object.values(plans).map((p) => p.hairmake - p.standard))];

const PLAN_MIN = 50000; // これ未満は追加料金（土日祝・宿泊）かヘアメイクの差額として見る

const labelRe = /PHOTO ?[+&・] ?MOVIE|写真と映像|写真\+映像|PHOTO|写真のみ|MOVIE|映像のみ/g;
const slugOf = (label) =>
  /MOVIE|映像/.test(label) && /PHOTO|写真/.test(label) ? "photo-movie" : /PHOTO|写真/.test(label) ? "photo" : "movie";
const weekendTalk = /土日|土曜|日曜|祝日|祝は/;

function allowed(n, sentenceBefore, slug) {
  if (n < PLAN_MIN && (n === weekend || n === overnight)) return true;
  const ok = new Set();
  const targets = slug ? [plans[slug]] : Object.values(plans);
  for (const p of targets) {
    ok.add(p.standard).add(p.hairmake);
    if (weekendTalk.test(sentenceBefore)) ok.add(p.standard + weekend).add(p.hairmake + weekend);
    if (slug) ok.add(p.hairmake - p.standard);
  }
  // プラン名の無い差額（「どのプランにも+¥55,000」）は、全プランの差額が同じ時だけ正しい
  if (!slug && diffs.length === 1) ok.add(diffs[0]);
  return ok.has(n);
}

// 当方の料金ではない金額（よその平均など）。金額の直前・直後と、同じ区切り（、。）の中の言葉で見分ける
const isOutside = (segmentBefore, after) =>
  /(約|およそ)$/.test(segmentBefore) || /^(未満|以上)/.test(after) || /平均|調査/.test(segmentBefore);

const num = (s) => Number(s.replace(/,/g, ""));
const patterns = [
  { re: /¥ ?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,})/g, value: (m) => num(m[1]), needsLabel: false },
  {
    re: /([0-9]+(?:\.[0-9]+)?)万(?:([0-9],?[0-9]{3})|([0-9])千)?円/g,
    value: (m) => Math.round(Number(m[1]) * 10000) + (m[2] ? num(m[2]) : m[3] ? Number(m[3]) * 1000 : 0),
    needsLabel: false,
  },
  { re: /(?<![¥0-9.,万])([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{4,})円/g, value: (m) => num(m[1]), needsLabel: true },
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(md|tsx?)$/.test(name)) yield p;
  }
}

const problems = [];
for (const dir of ["app", "components", "lib", "content"]) {
  for (const f of files(dir)) {
    readFileSync(f, "utf8")
      .split("\n")
      .forEach((raw, i) => {
        const line = raw.normalize("NFKC");
        for (const { re, value, needsLabel } of patterns) {
          for (const m of line.matchAll(re)) {
            const at = m.index;
            const before = line.slice(0, at);
            const sentenceBefore = before.slice(Math.max(before.lastIndexOf("。"), before.lastIndexOf("!"), before.lastIndexOf("?")) + 1);
            const segmentBefore = sentenceBefore.slice(sentenceBefore.lastIndexOf("、") + 1);
            const after = line.slice(at + m[0].length);
            if (isOutside(segmentBefore, after)) continue;
            const label = [...sentenceBefore.matchAll(labelRe)].pop();
            if (needsLabel && !label) continue;
            const n = value(m);
            if (allowed(n, sentenceBefore, label ? slugOf(label[0]) : null)) continue;
            const ctx = line.slice(Math.max(0, at - 16), at + m[0].length + 6).trim();
            problems.push(`${f}:${i + 1}  ${m[0]}${label ? `（${label[0]}）` : ""}  …${ctx}…`);
          }
        }
      });
  }
}

if (problems.length) {
  console.error("料金の食い違い（lib/pricing.json の料金と合わない金額）:\n" + problems.join("\n"));
  console.error("\n値上げ・値下げなら利用規約・記事・契約書PDFも直す。よその金額なら scripts/price-check.mjs の isOutside で外す");
  process.exit(1);
}
console.log("price-check: OK");
