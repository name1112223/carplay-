export interface GuideStep {
  id: string;
  phase: string;
  title: string;
  detail: string;
  command?: string;
}

export const APK_GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-1',
    phase: '建置環境',
    title: '確認 Android Studio 與 SDK 版本',
    detail:
      '請使用 Android Studio Ladybug 以上版本、JDK 17，並在 SDK Manager 安裝 Android 15 (API 35) 與 Android 7.0+ 對應建置工具（minSdk 已設為 24 以相容多數車用安卓機）。',
  },
  {
    id: 'step-2',
    phase: '建置環境',
    title: '匯入專案並同步 Gradle',
    detail:
      '點擊上方「下載專案 ZIP」解壓縮後，以 Android Studio 開啟 CarPlayLite 資料夾，等待 Gradle Sync 完成（初次同步需連網下載依賴套件）。',
  },
  {
    id: 'step-3',
    phase: '簽章打包',
    title: '打包測試用 Debug APK 或正式簽章 Release APK',
    detail:
      '快速實機測試可從選單 Build > Build Bundle(s) / APK(s) > Build APK(s) 產生 debug APK；若要長期固定安裝或覆蓋更新，建議透過 Generate Signed APK 建立並妥善保存 keystore 金鑰。',
    command: './gradlew assembleRelease',
  },
  {
    id: 'step-4',
    phase: '車機安裝',
    title: '透過隨身碟或 ADB 安裝至車用安卓機',
    detail:
      '將產出的 app-debug.apk 或 app-release.apk 放入 FAT32 隨身碟插上車機 USB 並開啟「允許安裝未知來源應用程式」；開發階段亦可用 Wi-Fi ADB 直接安裝。',
    command: 'adb install -r app/build/outputs/apk/release/app-release.apk',
  },
  {
    id: 'step-5',
    phase: '關鍵權限',
    title: '授權「定位」與「鄰近裝置（藍牙）」權限',
    detail:
      '首次啟動 App 時會跳出定位與藍牙權限請求，請選擇「僅在使用應用程式時允許」或「始終允許」，WebView 內嵌的 Google Maps 才能正確讀取車機 GPS。',
  },
  {
    id: 'step-6',
    phase: '關鍵權限',
    title: '開啟「通知存取權」以抓取藍牙歌名與歌手',
    detail:
      'Android 限制一般 App 讀取 MediaSession，請點擊 App 下方提示文字（或至車機設定 > 應用程式 > 特殊存取權 > 通知存取權），將「車機音樂資訊讀取服務」打開。',
  },
  {
    id: 'step-7',
    phase: '車機相容性',
    title: '更新 Android System WebView 並停用省電砍後台',
    detail:
      '部分舊款車機內建過舊的 System WebView 導致 Google Maps 網頁版白畫面或卡頓，建議更新 WebView 版本；並將本 App 與藍牙服務加入車機白名單以免休眠被結束。',
  },
];

export interface HeadUnitNote {
  topic: string;
  explanation: string;
}

export const HEAD_UNIT_NOTES: HeadUnitNote[] = [
  {
    topic: 'iPhone / Android 藍牙音樂控制差異',
    explanation:
      '兩者透過 A2DP + AVRCP 連線後，聲音會直接從車機喇叭輸出；部分公版安卓車機的藍牙協定堆疊會自行接管 AVRCP，若「MediaNotificationListener」未抓到曲目，App 會自動改用 AudioManager.dispatchMediaKeyEvent 派送硬體媒體鍵，確保上一首 / 播放暫停 / 下一首依然可用。',
  },
  {
    topic: 'WebView 地圖定位與 intent:// 攔截',
    explanation:
      '車機沒有安裝 Google Maps App，因此 WebViewClient 已攔截非 http/https 的 URL Scheme（如 intent://、geo://），避免點擊導航時網頁跳出「找不到應用程式」錯誤頁。',
  },
  {
    topic: '硬體 WebView 效能建議',
    explanation:
      'AndroidManifest 已開啟 hardwareAccelerated="true" 與 configChanges，避免畫面比例調整時重複載入地圖；若車機記憶體較小（2GB RAM 以下），建議關閉多餘背景 App 並保持「夜間地圖濾鏡」減少夜間眩光。',
  },
  {
    topic: '開機自動啟動選項（選配）',
    explanation:
      '許多車機本身內建「開機自啟動 App」設定，直接在系統設定中勾選 CarPlay Lite 即可，不需要額外寫入敏感的開機廣播權限。',
  },
];

export interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  source: string;
  durationSec: number;
}

export const DEMO_PLAYLIST: DemoTrack[] = [
  {
    id: 't1',
    title: '深夜高速公路',
    artist: '海線電台 · YouTube Music',
    source: 'YouTube',
    durationSec: 218,
  },
  {
    id: 't2',
    title: '雨後台北橋',
    artist: '都市夜行 · Spotify',
    source: 'Spotify',
    durationSec: 245,
  },
  {
    id: 't3',
    title: '濱海公路晨光',
    artist: '低頻漫遊 · Apple Music',
    source: 'Apple Music',
    durationSec: 196,
  },
  {
    id: 't4',
    title: '隧道燈影',
    artist: '週末駕駛歌單 · YouTube',
    source: 'YouTube',
    durationSec: 262,
  },
];

export type BtConnectionMode = 'iphone' | 'android' | 'disconnected';

export const BT_MODE_CONFIG: Record<
  BtConnectionMode,
  { label: string; deviceName: string; detail: string; connected: boolean }
> = {
  iphone: {
    label: '已連線 iPhone',
    deviceName: 'iPhone 16 Pro',
    detail: 'A2DP 音訊輸出 · AVRCP 曲目控制',
    connected: true,
  },
  android: {
    label: '已連線 Android',
    deviceName: 'Pixel 9',
    detail: 'A2DP 音訊輸出 · MediaSession 同步',
    connected: true,
  },
  disconnected: {
    label: '未連線藍牙',
    deviceName: '',
    detail: '請開啟手機藍牙並配對車機',
    connected: false,
  },
};

export const README_CONTENT = `# CarPlay Lite（車用安卓機簡易版）

專為橫向車用安卓機設計的 OLED 深色駕駛介面：
- 左側 65%：WebView 內嵌 Google Maps 網頁版（啟用 JavaScript 與 GPS Geolocation，支援夜間防刺眼濾鏡）
- 右側 35%：高對比大字體 24H 時間日期、藍牙 A2DP 連線狀態、即時曲目顯示與大尺寸觸控控制按鈕

## 快速開始
1. 使用 Android Studio 開啟本專案資料夾（JDK 17、Compile SDK 35、Min SDK 24）。
2. 等待 Gradle Sync 完成後，點選 **Build > Build APK(s)**。
3. 將產出的 APK 透過隨身碟或 \`adb install -r\` 安裝到車機。
4. 首次開啟請授權：
   - 位置資訊（GPS 定位與地圖導航）
   - 鄰近裝置（藍牙連線狀態與裝置名稱）
   - 通知存取權（設定 > 特殊應用程式存取 > 通知存取權 > 開啟「車機音樂資訊讀取服務」）

## 常見問題
- 若 WebView 地圖顯示異常，請更新車機內的 Android System WebView。
- 若音樂控制鍵無反應，請確認手機藍牙同時勾選「媒體音訊」與控制權限。
`;
