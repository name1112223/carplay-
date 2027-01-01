import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bluetooth,
  BluetoothOff,
  LocateFixed,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Sun,
} from 'lucide-react';
import {
  BT_MODE_CONFIG,
  DEMO_PLAYLIST,
  type BtConnectionMode,
} from '../data/apkGuideData';

interface CockpitPreviewProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function CockpitPreview({ isFullscreen, onToggleFullscreen }: CockpitPreviewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [btMode, setBtMode] = useState<BtConnectionMode>('iphone');
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(64);

  const [mapQuery, setMapQuery] = useState('台北101');
  const [searchInput, setSearchInput] = useState('');
  const [mapReloadKey, setMapReloadKey] = useState(0);
  const [nightMap, setNightMap] = useState(true);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [locating, setLocating] = useState(false);

  const currentTrack = DEMO_PLAYLIST[trackIndex];
  const btConfig = BT_MODE_CONFIG[btMode];

  // 即時更新 24 小時制時間與日期
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // 模擬播放進度推進
  useEffect(() => {
    if (!isPlaying || !btConfig.connected) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          setTrackIndex((idx) => (idx + 1) % DEMO_PLAYLIST.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, btConfig.connected, currentTrack.durationSec]);

  // ESC 鍵退出全螢幕駕駛模式
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, onToggleFullscreen]);

  const timeString = useMemo(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [now]);

  const secondsString = useMemo(
    () => String(now.getSeconds()).padStart(2, '0'),
    [now]
  );

  const dateString = useMemo(() => {
    return new Intl.DateTimeFormat('zh-TW', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }).format(now);
  }, [now]);

  const mapEmbedUrl = useMemo(() => {
    const encoded = encodeURIComponent(mapQuery);
    return `https://maps.google.com/maps?q=${encoded}&t=&z=14&ie=UTF8&iwloc=&output=embed&hl=zh-TW`;
  }, [mapQuery]);

  const handlePrevTrack = () => {
    setTrackIndex((prev) => (prev - 1 + DEMO_PLAYLIST.length) % DEMO_PLAYLIST.length);
    setElapsedSec(0);
    if (btConfig.connected) setIsPlaying(true);
  };

  const handleNextTrack = () => {
    setTrackIndex((prev) => (prev + 1) % DEMO_PLAYLIST.length);
    setElapsedSec(0);
    if (btConfig.connected) setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!btConfig.connected) return;
    setIsPlaying((prev) => !prev);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setMapQuery(trimmed);
    setGpsStatus(`已切換至：${trimmed}`);
    setSearchInput('');
  };

  const handleLocateGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('瀏覽器不支援定位，保留目前地點');
      return;
    }
    setLocating(true);
    setGpsStatus('正在取得 GPS 位置…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setMapQuery(`${lat},${lng}`);
        setGpsStatus(`已定位：${lat}, ${lng}`);
        setLocating(false);
      },
      () => {
        setGpsStatus('未取得定位權限，顯示預設座標');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSelectBtMode = (mode: BtConnectionMode) => {
    setBtMode(mode);
    if (mode === 'disconnected') {
      setIsPlaying(false);
    }
  };

  const progressPct = Math.min(100, (elapsedSec / currentTrack.durationSec) * 100);

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-50 flex flex-col bg-black p-3' : 'flex flex-col gap-5'}>
      {/* 非全螢幕時的操作列：模擬裝置連線狀態 + 進入全螢幕 */}
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-sm text-zinc-400">預覽藍牙狀態</span>
            <div className="flex items-center gap-1 rounded-lg bg-[#111318] p-1">
              {(
                [
                  { id: 'iphone', label: 'iPhone 已連線' },
                  { id: 'android', label: 'Android 已連線' },
                  { id: 'disconnected', label: '未連線' },
                ] as const
              ).map((item) => {
                const active = btMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectBtMode(item.id)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#232732] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-zinc-500">
              比例 65% 地圖 · 35% 時間與音樂控制
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-[#1c1f27] px-4 py-2 text-xs font-medium text-zinc-100 transition-colors hover:bg-[#2a2e3a] cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
            全螢幕駕駛模式
          </button>
        </div>
      )}

      {/* 車機橫向 65 / 35 核心畫面 */}
      <div
        className={`relative flex w-full flex-col gap-3 rounded-2xl bg-black lg:flex-row ${
          isFullscreen
            ? 'h-full flex-1 p-0'
            : 'min-h-[540px] border border-white/10 p-3 shadow-2xl shadow-black/60 lg:aspect-[16/9] lg:max-h-[680px]'
        }`}
      >
        {/* 左側 65%：Google Maps 網頁版 WebView 預覽 */}
        <section
          aria-label="地圖與導航"
          className="relative flex min-h-[340px] w-full flex-1 flex-col overflow-hidden rounded-[18px] border border-white/10 bg-[#111318] lg:w-[65%] lg:flex-none"
        >
          <iframe
            key={`${mapEmbedUrl}-${mapReloadKey}`}
            title="Google Maps 車機導航預覽"
            src={mapEmbedUrl}
            className={`h-full w-full flex-1 border-0 transition-[filter] duration-200 ${
              nightMap ? 'map-night-filter' : ''
            }`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />

          {/* 頂部目的地搜尋浮動列 */}
          <form
            onSubmit={handleSearchSubmit}
            className="absolute top-3.5 left-3.5 right-3.5 flex items-center gap-2 sm:max-w-sm"
          >
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#0e1015]/90 px-3.5 py-2.5 backdrop-blur-md">
              <Search className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜尋目的地或地址…"
                aria-label="搜尋目的地"
                className="w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 cursor-pointer"
            >
              前往
            </button>
          </form>

          {/* 底部地圖控制大按鈕（對應 activity_main.xml btnMapLocate / Refresh / Night） */}
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleLocateGps}
                aria-label="重新定位"
                title="使用 GPS 定位目前位置"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#0e1015]/90 text-white backdrop-blur-md transition-colors hover:bg-[#1e222c] cursor-pointer"
              >
                <LocateFixed className={`h-5 w-5 ${locating ? 'text-blue-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setMapReloadKey((k) => k + 1)}
                aria-label="重新整理地圖"
                title="重新載入地圖"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#0e1015]/90 text-white backdrop-blur-md transition-colors hover:bg-[#1e222c] cursor-pointer"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setNightMap((n) => !n)}
                aria-label="切換夜間地圖濾鏡"
                title={nightMap ? '切換日間地圖' : '切換夜間防刺眼地圖'}
                className={`flex h-12 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer ${
                  nightMap
                    ? 'border-blue-400/50 bg-[#0e1015]/90 text-blue-300'
                    : 'border-white/15 bg-[#0e1015]/90 text-zinc-200 hover:bg-[#1e222c]'
                }`}
              >
                {nightMap ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span className="whitespace-nowrap">{nightMap ? '夜間濾鏡' : '日間顯示'}</span>
              </button>
            </div>

            {gpsStatus && (
              <div className="rounded-lg border border-white/10 bg-[#0e1015]/88 px-3 py-2 text-xs text-zinc-300 backdrop-blur-md">
                {gpsStatus}
              </div>
            )}
          </div>
        </section>

        {/* 右側 35%：上方時間日期 + 下方藍牙狀態與音樂控制 */}
        <aside className="flex w-full flex-col gap-3 lg:w-[35%]">
          {/* 上方 36%：高對比大字體 24H 時間與日期 */}
          <div className="flex flex-col items-center justify-center rounded-[18px] border border-white/10 bg-[#111318] px-6 py-7 lg:flex-[36]">
            {isFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1c1f27] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-[#2a2e3a] hover:text-white cursor-pointer"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                退出全螢幕 (ESC)
              </button>
            )}
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-6xl font-bold leading-none tracking-tight text-white tabular-nums xl:text-7xl">
                {timeString}
              </span>
              <span className="font-display text-xl font-medium text-zinc-500 tabular-nums">
                {secondsString}
              </span>
            </div>
            <p className="mt-3 text-base font-medium tracking-wide text-zinc-300">
              {dateString}
            </p>
          </div>

          {/* 下方 64%：藍牙連線狀態、曲目顯示與大尺寸觸控按鈕 */}
          <div className="flex flex-col justify-between rounded-[18px] border border-white/10 bg-[#111318] p-5 lg:flex-[64]">
            {/* 藍牙狀態列 */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                {btConfig.connected ? (
                  <Bluetooth className="h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <BluetoothOff className="h-5 w-5 shrink-0 text-zinc-500" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {btConfig.connected
                      ? `已連線：${btConfig.deviceName}`
                      : '藍牙未連線'}
                  </p>
                  <p className="truncate text-xs text-zinc-500">{btConfig.detail}</p>
                </div>
              </div>
              <span className="whitespace-nowrap shrink-0 text-xs text-zinc-400">
                {btConfig.connected ? currentTrack.source : '待機'}
              </span>
            </div>

            {/* 曲目與歌手資訊 */}
            <div className="my-5 flex flex-col justify-center">
              <p
                className={`text-xs font-medium tracking-wide ${
                  btConfig.connected && isPlaying
                    ? 'text-blue-400'
                    : 'text-zinc-500'
                }`}
              >
                {!btConfig.connected
                  ? '等待手機連線'
                  : isPlaying
                  ? '正在播放'
                  : '已暫停'}
              </p>
              <h2 className="mt-1.5 truncate text-2xl font-bold tracking-wide text-white">
                {btConfig.connected ? currentTrack.title : '尚未偵測到播放曲目'}
              </h2>
              <p className="mt-1 truncate text-sm text-zinc-400">
                {btConfig.connected
                  ? currentTrack.artist
                  : '請在手機開啟 YouTube 或音樂 App 播放'}
              </p>

              {/* 播放進度細條 */}
              <div className="mt-5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-[width] duration-300"
                    style={{ width: `${btConfig.connected ? progressPct : 0}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                  <span>{btConfig.connected ? formatDuration(elapsedSec) : '0:00'}</span>
                  <span>
                    {btConfig.connected ? formatDuration(currentTrack.durationSec) : '0:00'}
                  </span>
                </div>
              </div>
            </div>

            {/* 大尺寸防誤觸音樂控制按鈕（對應 btnPrev / btnPlayPause / btnNext） */}
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handlePrevTrack}
                disabled={!btConfig.connected}
                aria-label="上一首"
                className="flex min-h-[76px] items-center justify-center rounded-2xl bg-[#1c1f27] text-white transition-colors hover:bg-[#2a2e3a] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <SkipBack className="h-7 w-7 fill-current" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={!btConfig.connected}
                aria-label={isPlaying ? '暫停' : '播放'}
                className="flex min-h-[76px] items-center justify-center rounded-2xl bg-blue-600 text-white transition-colors hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                {btConfig.connected && isPlaying ? (
                  <Pause className="h-8 w-8 fill-current" />
                ) : (
                  <Play className="h-8 w-8 translate-x-0.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNextTrack}
                disabled={!btConfig.connected}
                aria-label="下一首"
                className="flex min-h-[76px] items-center justify-center rounded-2xl bg-[#1c1f27] text-white transition-colors hover:bg-[#2a2e3a] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <SkipForward className="h-7 w-7 fill-current" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
