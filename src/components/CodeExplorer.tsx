import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { ANDROID_CONFIG_FILES, type ProjectFile } from '../data/androidConfigFiles';
import { ANDROID_KOTLIN_FILES } from '../data/androidKotlinFiles';

const GROUP_LABELS: { key: ProjectFile['category']; label: string }[] = [
  { key: 'structure', label: '專案結構' },
  { key: 'manifest', label: '設定清單' },
  { key: 'kotlin', label: 'Kotlin 核心程式' },
  { key: 'layout', label: '介面佈局' },
  { key: 'resources', label: '色彩與資源' },
  { key: 'gradle', label: 'Gradle 建置檔' },
];

export function CodeExplorer() {
  const allFiles = useMemo(
    () => [...ANDROID_CONFIG_FILES, ...ANDROID_KOTLIN_FILES],
    []
  );

  const [selectedId, setSelectedId] = useState<string>('main-activity-kt');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile = useMemo(
    () => allFiles.find((f) => f.id === selectedId) ?? allFiles[0],
    [allFiles, selectedId]
  );

  const lineCount = useMemo(
    () => activeFile.content.split('\n').length,
    [activeFile]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // 忽略剪貼簿拒絕錯誤
    }
  };

  const handleDownloadSingle = () => {
    const filename = activeFile.path.split('/').pop() ?? `${activeFile.id}.txt`;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start">
      {/* 左側檔案列表 */}
      <aside className="rounded-2xl border border-white/10 bg-[#0d0f14] p-4">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <FolderTree className="h-4 w-4 text-blue-400" />
            專案檔案
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">{allFiles.length} 份</span>
        </div>

        <nav className="flex flex-col gap-5" aria-label="Android 專案檔案列表">
          {GROUP_LABELS.map((group) => {
            const items = allFiles.filter((f) => f.category === group.key);
            if (items.length === 0) return null;
            return (
              <div key={group.key}>
                <p className="mb-2 px-2 text-xs font-medium text-zinc-500">
                  {group.label}
                </p>
                <ul className="flex flex-col gap-1">
                  {items.map((file) => {
                    const isActive = file.id === activeFile.id;
                    return (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(file.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-600/18 text-blue-300'
                              : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <FileCode2
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-blue-400' : 'text-zinc-500'
                            }`}
                          />
                          <span className="truncate font-medium">{file.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* 右側程式碼閱讀器 */}
      <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f14]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="font-mono text-zinc-300">{activeFile.path}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{lineCount} 行</span>
            </div>
            <p className="mt-1.5 text-sm text-zinc-400">{activeFile.summary}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg bg-[#1c1f27] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2a2e3a] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              下載此檔
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 cursor-pointer"
            >
              {copiedId === activeFile.id ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  已複製
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  複製程式碼
                </>
              )}
            </button>
          </div>
        </div>

        <div className="custom-scroll max-h-[680px] overflow-auto bg-[#07080b] p-5">
          <pre className="font-mono text-[13px] leading-relaxed text-zinc-200 tabular-nums">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
