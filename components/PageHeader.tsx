// 各欄目共用的頁首：飲料名＋標題＋一小條欄目色
export default function PageHeader({ kicker, title, color }: { kicker?: string; title: string; color: string }) {
  return (
    <header className="ph" style={{ ["--c" as string]: color }}>
      {kicker ? <p className="ph-code">{kicker}</p> : null}
      <h1 className="ph-title">{title}</h1>
    </header>
  );
}
