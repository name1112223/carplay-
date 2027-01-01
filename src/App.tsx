import { useState } from 'react';
import { Download } from 'lucide-react';
import { ApkGuide } from './components/ApkGuide';
import { CockpitPreview } from './components/CockpitPreview';
import { CodeExplorer } from './components/CodeExplorer';
import { downloadAndroidProjectZip } from './utils/exportZip';

type ActiveTab = 'preview' | 'code' | 'guide';

const NAV_TABS: { id: ActiveTab; label: string }[] = [
  { id: 'preview', label: '車機畫面預覽' },
  { id: 'code', label: 'Kotlin 程式碼' },
  { id: 'guide', label: '打包與安裝' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleDownloadZip = async () => {
    setExportError('');
    setExporting(true);
    try {
      await downloadAndroidProjectZip();
    } catch {
      setExportError('打包 ZIP 失敗，請改用單檔下載或複製程式碼。');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      {/* 單列三區頂部導覽列（全螢幕駕駛模式時隱藏） */}
      {!isFullscreen && (
        <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4">
            {/* 區域 1：單行品牌名稱 */}
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-white cursor-pointer"
            >
              CarPlay Lite
            </button>

            {/* 區域 2：單行導覽頁籤 */}
            <nav
              aria-label="主要功能切換"
              className="hidden items-center gap-7 md:flex"
            >
              {NAV_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-blue-500"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* 區域 3：單一主要動作 */}
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={exporting}
              className="inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {exporting ? '打包中…' : '下載專案 ZIP'}
            </button>
          </div>

          {/* 窄螢幕切換列 */}
          <nav
            aria-label="行動版功能切換"
            className="flex items-center gap-1 border-t border-white/10 px-4 py-2 md:hidden"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#1c1f27] text-white' : 'text-zinc-400'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>
      )}

      {/* 主要內容區 */}
      <main className={isFullscreen ? '' : 'mx-auto max-w-[1440px] px-6 py-7'}>
        {!isFullscreen && exportError && (
          <div className="mb-5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            {exportError}
          </div>
        )}

        {activeTab === 'preview' && (
          <CockpitPreview
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
          />
        )}

        {activeTab === 'code' && <CodeExplorer />}

        {activeTab === 'guide' && <ApkGuide />}
      </main>
    </div>
  );
}
