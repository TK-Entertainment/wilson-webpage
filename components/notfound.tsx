import Link from "next/link";

// 404（純靜態，build 時就產生）。compact：放在筆記區（有側邊欄）時不放照片
export default function NotFoundScreen({ compact }: { compact?: boolean }) {
  return (
    <main className={compact ? "py-10" : "grid min-h-[calc(100vh-4rem)] md:grid-cols-2"}>
      <div className={compact ? "" : "flex flex-col items-start justify-center px-6 py-16 md:px-12"}>
        <h1 className="text-4xl md:text-5xl">走到沒有路的地方了</h1>
        <p className="mt-4 text-muted-foreground">找不到這一頁，可能搬走了，或是網址打錯了。</p>
        <Link href="/" className="mt-6 inline-block border-b-2 border-[var(--orange)] pb-1 text-lg">
          回首頁
        </Link>
      </div>
      {compact ? null : (
        <img
          src="/img/places/2026-11-25-091958/9.jpg"
          alt="東北角的海岸，岩岸伸進海裡"
          className="h-full min-h-[50vh] w-full object-cover"
        />
      )}
    </main>
  );
}
