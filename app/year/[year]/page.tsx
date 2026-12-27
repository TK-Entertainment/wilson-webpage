import type { Metadata } from "next";
import Link from "next/link";
import YearTrain from "@/components/year/YearTrain";
import { pageMetadata } from "@/utils/seo";
import { availableYears, yearStats } from "@/utils/yearStats";
import "@/app/rail-page.css";
import "../year.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return availableYears().map((year) => ({ year }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ year: string }>;
}): Promise<Metadata> {
  const { year } = await params;
  return pageMetadata({
    title: `威爾森的生活札記 | ${year} 年度回顧`,
    description: `${year} 年寫了幾篇、去了哪裡，網站自己算給你看。`,
    path: `/year/${year}`,
    image: "year",
  });
}

const TOTAL_COUNTIES = 22;

const fmtWords = (n: number) =>
  n >= 10000 ? `${(n / 10000).toFixed(1)}` : n.toLocaleString("zh-TW");

export default async function YearPage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  const { year } = await params;
  const s = yearStats(year);
  const years = availableYears();
  const maxCourse = Math.max(1, ...s.courses.map((c) => c.n));
  const big = [
    { k: "筆記", v: String(s.notes), u: "篇" },
    { k: "碎念", v: String(s.posts), u: "篇" },
    { k: "打卡", v: String(s.places), u: "次" },
    { k: "相簿", v: String(s.albums), u: "本" },
    { k: "寫了", v: fmtWords(s.words), u: s.words >= 10000 ? "萬字" : "字" },
    { k: "走過", v: String(s.counties.length), u: `／${TOTAL_COUNTIES} 縣市` },
  ];

  return (
    <YearTrain
      key={year}
      months={s.months}
      first={s.busiest.m - 1}
      sign={
        <div className="rp-sign">
          <p>一整年的</p>
          <h1>{year} 年度回顧</h1>
          <p className="band">
            <span>一節車廂是一個月，</span>
            <span>載著那個月放上網站的東西</span>
          </p>
          {years.length > 1 ? (
            <nav className="yr-years" aria-label="選擇年份">
              {years.map((y) => (
                <Link key={y} href={`/year/${y}`} aria-current={y === year ? "page" : undefined}>
                  {y}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      }
    >
      <section className="rp-board">
        <h2>整年加起來</h2>
        <dl className="yr-big">
          {big.map((b) => (
            <div key={b.k}>
              <dt>{b.k}</dt>
              <dd>
                {b.v} <small>{b.u}</small>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {s.courses.length ? (
        <section className="rp-board">
          <h2>筆記都寫了哪些課</h2>
          <ul className="yr-courses">
            {s.courses.map((c) => (
              <li key={c.folder} style={{ ["--c" as string]: c.color }}>
                <Link href={`/docs/${c.folder}`}>{c.title}</Link>
                <span className="track">
                  <i style={{ width: `${(c.n / maxCourse) * 100}%` }} />
                </span>
                <span>{c.n} 篇</span>
              </li>
            ))}
          </ul>
          <p className="rp-note">
            筆記約 {s.noteWords.toLocaleString("zh-TW")} 字，碎念約 {s.postWords.toLocaleString("zh-TW")} 字（程式碼、公式不算）。
          </p>
        </section>
      ) : null}

      <section className="rp-board">
        <h2>走過的縣市</h2>
        {s.counties.length ? (
          <ol className="yr-line">
            {s.counties.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        ) : (
          <p>這一年還沒有打卡紀錄。</p>
        )}
        <p className="rp-note">
          照第一次去的順序排。<Link href="/map">到生活足跡看看</Link>
          <br />
          數字由網站資料自動計算；筆記以第一次放上網站的日期為準。
        </p>
      </section>
    </YearTrain>
  );
}
