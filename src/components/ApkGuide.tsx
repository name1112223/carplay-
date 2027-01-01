import { useEffect, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { APK_GUIDE_STEPS, HEAD_UNIT_NOTES } from '../data/apkGuideData';

const STORAGE_KEY = 'carplay-lite-apk-checklist';

export function ApkGuide() {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // 忽略讀取錯誤
    }
    return [];
  });

  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // 忽略寫入錯誤
    }
  }, [checkedIds]);

  const toggleStep = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // 忽略錯誤
    }
  };

  const doneCount = checkedIds.length;
  const totalCount = APK_GUIDE_STEPS.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* 左側 7 欄：打包與安裝步驟檢核表 */}
      <section className="flex flex-col gap-5 lg:col-span-7">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white">打包 APK 與車機安裝步驟</h2>
            <p className="mt-1 text-sm text-zinc-400">
              已完成 <span className="font-medium text-white tabular-nums">{doneCount} / {totalCount}</span> 項（進度 {progressPct}%）
            </p>
          </div>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={() => setCheckedIds([])}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1c1f27] px-3.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#2a2e3a] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重設檢核
            </button>
          )}
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-blue-500 transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ol className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0d0f14]">
          {APK_GUIDE_STEPS.map((step, index) => {
            const done = checkedIds.includes(step.id);
            return (
              <li key={step.id} className="p-5">
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    aria-pressed={done}
                    aria-label={done ? `取消勾選：${step.title}` : `標記完成：${step.title}`}
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      done
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-white/20 bg-transparent text-transparent hover:border-white/40'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="tabular-nums">0{index + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{step.phase}</span>
                    </div>
                    <h3
                      className={`mt-1 text-base font-semibold transition-colors ${
                        done ? 'text-zinc-500 line-through' : 'text-white'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      {step.detail}
                    </p>

                    {step.command && (
                      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#07080b] px-4 py-3">
                        <code className="overflow-x-auto font-mono text-xs text-blue-300">
                          {step.command}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(step.command!)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#1c1f27] px-2.5 py-1.5 text-xs text-zinc-200 transition-colors hover:bg-[#2a2e3a] cursor-pointer"
                        >
                          {copiedCmd === step.command ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              已複製
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              複製
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 右側 5 欄：車用安卓機實戰注意事項 */}
      <aside className="flex flex-col gap-5 lg:col-span-5">
        <div className="border-b border-white/10 pb-4">
          <h2 className="text-xl font-bold text-white">車機環境注意事項</h2>
          <p className="mt-1 text-sm text-zinc-400">
            針對 iPhone / Android 藍牙協定與無 Google 服務框架車機的實務對策。
          </p>
        </div>

        <div className="flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0d0f14]">
          {HEAD_UNIT_NOTES.map((note) => (
            <div key={note.topic} className="p-5">
              <h3 className="text-sm font-semibold text-white">{note.topic}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {note.explanation}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-5">
          <h3 className="text-sm font-semibold text-white">專案環境規格</h3>
          <dl className="mt-3 grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-zinc-500">套件名稱</dt>
            <dd className="text-right font-mono text-xs text-zinc-200">
              com.example.carplaylite
            </dd>
            <dt className="text-zinc-500">最低系統版本</dt>
            <dd className="text-right text-zinc-200 tabular-nums">Android 7.0 (API 24)</dd>
            <dt className="text-zinc-500">編譯目標版本</dt>
            <dd className="text-right text-zinc-200 tabular-nums">Android 15 (API 35)</dd>
            <dt className="text-zinc-500">畫面方向鎖定</dt>
            <dd className="text-right text-zinc-200">橫向 sensorLandscape</dd>
          </dl>
        </div>
      </aside>
    </div>
  );
}
