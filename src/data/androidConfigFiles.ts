export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  language: 'xml' | 'kotlin' | 'gradle' | 'text' | 'markdown';
  category: 'structure' | 'manifest' | 'layout' | 'kotlin' | 'resources' | 'gradle' | 'guide';
  summary: string;
  content: string;
}

export const PROJECT_TREE_TEXT = `CarPlayLite/
├── settings.gradle.kts
├── build.gradle.kts
├── README.md
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml
        ├── java/com/example/carplaylite/
        │   ├── MainActivity.kt
        │   ├── MediaControlHelper.kt
        │   └── MediaNotificationListener.kt
        └── res/
            ├── layout/
            │   └── activity_main.xml
            ├── drawable/
            │   ├── bg_panel_dark.xml
            │   ├── bg_btn_control.xml
            │   ├── bg_btn_primary.xml
            │   ├── bg_btn_map_tool.xml
            │   ├── ic_bluetooth.xml
            │   ├── ic_prev.xml
            │   ├── ic_play.xml
            │   ├── ic_pause.xml
            │   ├── ic_next.xml
            │   ├── ic_gps.xml
            │   ├── ic_refresh.xml
            │   └── ic_night.xml
            └── values/
                ├── colors.xml
                ├── strings.xml
                └── themes.xml`;

export const ANDROID_CONFIG_FILES: ProjectFile[] = [
  {
    id: 'structure',
    path: '專案目錄結構.txt',
    name: '專案目錄結構',
    language: 'text',
    category: 'structure',
    summary: '完整的 Android Studio 模組結構，可直接匯入並建置 APK。',
    content: PROJECT_TREE_TEXT,
  },
  {
    id: 'manifest',
    path: 'app/src/main/AndroidManifest.xml',
    name: 'AndroidManifest.xml',
    language: 'xml',
    category: 'manifest',
    summary: '宣告網路、GPS 定位、藍牙連線（含 Android 12+ 權限）、橫向鎖定與通知存取服務。',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- 網路權限：載入 Google Maps 網頁版 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- 定位權限：提供 WebView GPS 定位與導航 -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <!-- 藍牙權限：相容 Android 7–11 車機 -->
    <uses-permission
        android:name="android.permission.BLUETOOTH"
        android:maxSdkVersion="30" />
    <uses-permission
        android:name="android.permission.BLUETOOTH_ADMIN"
        android:maxSdkVersion="30" />

    <!-- 藍牙權限：相容 Android 12+ 車機 -->
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <uses-permission
        android:name="android.permission.BLUETOOTH_SCAN"
        android:usesPermissionFlags="neverForLocation" />

    <!-- 保持螢幕常亮輔助 -->
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <!-- 避免沒有特定硬體宣告時無法在部分車機安裝 -->
    <uses-feature
        android:name="android.hardware.location.gps"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.bluetooth"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.CarPlayLite"
        android:usesCleartextTraffic="true">

        <!-- 主畫面：強制橫向、避免旋轉重載 WebView -->
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize"
            android:exported="true"
            android:launchMode="singleTask"
            android:screenOrientation="sensorLandscape">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- 媒體通知監聽服務：抓取藍牙 AVRCP / YouTube / Spotify 曲目資訊 -->
        <service
            android:name=".MediaNotificationListener"
            android:exported="false"
            android:label="@string/notification_listener_label"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

    </application>

</manifest>`,
  },
  {
    id: 'activity-main-xml',
    path: 'app/src/main/res/layout/activity_main.xml',
    name: 'activity_main.xml',
    language: 'xml',
    category: 'layout',
    summary: '純黑深色 65% / 35% 橫向雙欄佈局，加大行車觸控按鈕與間距防誤觸。',
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:id="@+id/rootContainer"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/bg_oled_black"
    android:baselineAligned="false"
    android:orientation="horizontal"
    android:padding="12dp"
    android:weightSum="100">

    <!-- 左側 65%：Google Maps 網頁版 WebView 區塊 -->
    <FrameLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_marginEnd="12dp"
        android:layout_weight="65"
        android:background="@drawable/bg_panel_dark"
        android:clipToOutline="true">

        <WebView
            android:id="@+id/webViewMap"
            android:layout_width="match_parent"
            android:layout_height="match_parent"
            android:background="@color/bg_surface_dark" />

        <!-- 地圖底部浮動操作列 -->
        <LinearLayout
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_gravity="bottom|start"
            android:layout_margin="14dp"
            android:orientation="horizontal">

            <ImageButton
                android:id="@+id/btnMapLocate"
                android:layout_width="52dp"
                android:layout_height="52dp"
                android:layout_marginEnd="10dp"
                android:background="@drawable/bg_btn_map_tool"
                android:contentDescription="@string/cd_locate"
                android:padding="13dp"
                android:scaleType="fitCenter"
                android:src="@drawable/ic_gps"
                app:tint="@color/text_primary" />

            <ImageButton
                android:id="@+id/btnMapRefresh"
                android:layout_width="52dp"
                android:layout_height="52dp"
                android:layout_marginEnd="10dp"
                android:background="@drawable/bg_btn_map_tool"
                android:contentDescription="@string/cd_refresh"
                android:padding="13dp"
                android:scaleType="fitCenter"
                android:src="@drawable/ic_refresh"
                app:tint="@color/text_primary" />

            <ImageButton
                android:id="@+id/btnMapNight"
                android:layout_width="52dp"
                android:layout_height="52dp"
                android:background="@drawable/bg_btn_map_tool"
                android:contentDescription="@string/cd_night_filter"
                android:padding="13dp"
                android:scaleType="fitCenter"
                android:src="@drawable/ic_night"
                app:tint="@color/text_primary" />
        </LinearLayout>

        <!-- 地圖載入進度條 -->
        <ProgressBar
            android:id="@+id/progressMap"
            style="?android:attr/progressBarStyleHorizontal"
            android:layout_width="match_parent"
            android:layout_height="3dp"
            android:layout_gravity="top"
            android:indeterminate="false"
            android:max="100"
            android:progressTint="@color/accent_blue"
            android:visibility="gone" />
    </FrameLayout>

    <!-- 右側 35%：時間與日期（上）+ 藍牙音樂控制（下） -->
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="35"
        android:orientation="vertical"
        android:weightSum="100">

        <!-- 上方 36%：高對比大字體 24H 時間與日期 -->
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="0dp"
            android:layout_marginBottom="12dp"
            android:layout_weight="36"
            android:background="@drawable/bg_panel_dark"
            android:gravity="center"
            android:orientation="vertical"
            android:paddingStart="18dp"
            android:paddingEnd="18dp">

            <TextView
                android:id="@+id/tvClock"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:fontFeatureSettings="tnum"
                android:includeFontPadding="false"
                android:letterSpacing="0.02"
                android:text="00:00"
                android:textColor="@color/text_primary"
                android:textSize="64sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/tvDate"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginTop="6dp"
                android:text="2027年1月1日 星期五"
                android:textColor="@color/text_secondary"
                android:textSize="17sp" />
        </LinearLayout>

        <!-- 下方 64%：藍牙狀態、曲目顯示與大尺寸觸控按鈕 -->
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="0dp"
            android:layout_weight="64"
            android:background="@drawable/bg_panel_dark"
            android:orientation="vertical"
            android:padding="18dp">

            <!-- 藍牙連線狀態與設定快捷鍵 -->
            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:gravity="center_vertical"
                android:orientation="horizontal">

                <ImageView
                    android:id="@+id/ivBtIcon"
                    android:layout_width="22dp"
                    android:layout_height="22dp"
                    android:layout_marginEnd="8dp"
                    android:contentDescription="@null"
                    android:src="@drawable/ic_bluetooth"
                    app:tint="@color/text_muted" />

                <TextView
                    android:id="@+id/tvBtStatus"
                    android:layout_width="0dp"
                    android:layout_height="wrap_content"
                    android:layout_weight="1"
                    android:ellipsize="end"
                    android:singleLine="true"
                    android:text="@string/bt_disconnected"
                    android:textColor="@color/text_secondary"
                    android:textSize="15sp" />

                <TextView
                    android:id="@+id/btnMediaPerm"
                    android:layout_width="wrap_content"
                    android:layout_height="40dp"
                    android:background="@drawable/bg_btn_control"
                    android:gravity="center"
                    android:paddingStart="12dp"
                    android:paddingEnd="12dp"
                    android:text="@string/action_bt_settings"
                    android:textColor="@color/text_primary"
                    android:textSize="13sp" />
            </LinearLayout>

            <!-- 分隔細線 -->
            <View
                android:layout_width="match_parent"
                android:layout_height="1dp"
                android:layout_marginTop="14dp"
                android:layout_marginBottom="14dp"
                android:background="@color/divider_subtle" />

            <!-- 播放中曲目與歌手（置中彈性區） -->
            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="0dp"
                android:layout_weight="1"
                android:gravity="center_vertical"
                android:orientation="vertical">

                <TextView
                    android:id="@+id/tvPlayState"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="@string/media_waiting"
                    android:textColor="@color/accent_blue"
                    android:textSize="13sp"
                    android:textStyle="bold" />

                <TextView
                    android:id="@+id/tvTrackTitle"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:layout_marginTop="6dp"
                    android:ellipsize="marquee"
                    android:focusable="true"
                    android:focusableInTouchMode="true"
                    android:marqueeRepeatLimit="marquee_forever"
                    android:singleLine="true"
                    android:text="@string/track_placeholder"
                    android:textColor="@color/text_primary"
                    android:textSize="24sp"
                    android:textStyle="bold" />

                <TextView
                    android:id="@+id/tvTrackArtist"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:layout_marginTop="6dp"
                    android:ellipsize="end"
                    android:singleLine="true"
                    android:text="@string/artist_placeholder"
                    android:textColor="@color/text_secondary"
                    android:textSize="16sp" />
            </LinearLayout>

            <!-- 音樂控制大按鈕列：寬間距防誤觸 -->
            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="12dp"
                android:gravity="center"
                android:orientation="horizontal"
                android:weightSum="3">

                <ImageButton
                    android:id="@+id/btnPrev"
                    android:layout_width="0dp"
                    android:layout_height="76dp"
                    android:layout_marginEnd="10dp"
                    android:layout_weight="1"
                    android:background="@drawable/bg_btn_control"
                    android:contentDescription="@string/cd_prev"
                    android:padding="20dp"
                    android:scaleType="fitCenter"
                    android:src="@drawable/ic_prev"
                    app:tint="@color/text_primary" />

                <ImageButton
                    android:id="@+id/btnPlayPause"
                    android:layout_width="0dp"
                    android:layout_height="76dp"
                    android:layout_marginEnd="10dp"
                    android:layout_weight="1"
                    android:background="@drawable/bg_btn_primary"
                    android:contentDescription="@string/cd_play_pause"
                    android:padding="20dp"
                    android:scaleType="fitCenter"
                    android:src="@drawable/ic_play"
                    app:tint="@color/text_primary" />

                <ImageButton
                    android:id="@+id/btnNext"
                    android:layout_width="0dp"
                    android:layout_height="76dp"
                    android:layout_weight="1"
                    android:background="@drawable/bg_btn_control"
                    android:contentDescription="@string/cd_next"
                    android:padding="20dp"
                    android:scaleType="fitCenter"
                    android:src="@drawable/ic_next"
                    app:tint="@color/text_primary" />
            </LinearLayout>

            <!-- 通知存取提示按鈕（僅未授權時顯示） -->
            <TextView
                android:id="@+id/tvListenerHint"
                android:layout_width="match_parent"
                android:layout_height="36dp"
                android:layout_marginTop="10dp"
                android:gravity="center"
                android:text="@string/hint_enable_listener"
                android:textColor="@color/status_amber"
                android:textSize="13sp"
                android:visibility="gone" />
        </LinearLayout>
    </LinearLayout>

</LinearLayout>`,
  },
  {
    id: 'colors-xml',
    path: 'app/src/main/res/values/colors.xml',
    name: 'colors.xml',
    language: 'xml',
    category: 'resources',
    summary: '專為夜間行車設計的純黑 OLED 與深灰高對比配色表。',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="bg_oled_black">#FF000000</color>
    <color name="bg_surface_dark">#FF111318</color>
    <color name="bg_control_dark">#FF1C1F27</color>
    <color name="bg_control_pressed">#FF2A2E3A</color>
    <color name="divider_subtle">#1FFFFFFF</color>

    <color name="text_primary">#FFF5F7FA</color>
    <color name="text_secondary">#FFA1A8B8</color>
    <color name="text_muted">#FF6C7486</color>

    <color name="accent_blue">#FF2F7CF6</color>
    <color name="accent_blue_pressed">#FF1D62D6</color>
    <color name="status_connected">#FF34D399</color>
    <color name="status_amber">#FFF5B041</color>
</resources>`,
  },
  {
    id: 'strings-xml',
    path: 'app/src/main/res/values/strings.xml',
    name: 'strings.xml',
    language: 'xml',
    category: 'resources',
    summary: '全繁體中文介面文字資源檔。',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">CarPlay Lite</string>
    <string name="notification_listener_label">車機音樂資訊讀取服務</string>

    <string name="bt_connected_fmt">已連線：%1$s</string>
    <string name="bt_connected_generic">藍牙已連線</string>
    <string name="bt_disconnected">藍牙未連線</string>
    <string name="bt_disabled">藍牙已關閉</string>

    <string name="action_bt_settings">藍牙設定</string>
    <string name="hint_enable_listener">點此開啟「通知存取權」以即時顯示歌名</string>

    <string name="media_playing">播放中</string>
    <string name="media_paused">已暫停</string>
    <string name="media_waiting">等待音樂訊號</string>
    <string name="track_placeholder">尚未偵測到播放曲目</string>
    <string name="artist_placeholder">請在手機開啟 YouTube 或音樂 App 播放</string>

    <string name="cd_locate">重新定位</string>
    <string name="cd_refresh">重新整理地圖</string>
    <string name="cd_night_filter">切換夜間地圖</string>
    <string name="cd_prev">上一首</string>
    <string name="cd_play_pause">播放或暫停</string>
    <string name="cd_next">下一首</string>
</resources>`,
  },
  {
    id: 'themes-xml',
    path: 'app/src/main/res/values/themes.xml',
    name: 'themes.xml',
    language: 'xml',
    category: 'resources',
    summary: '隱藏標題列、全螢幕純黑背景主題設定。',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.CarPlayLite" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="android:windowBackground">@color/bg_oled_black</item>
        <item name="android:statusBarColor">@color/bg_oled_black</item>
        <item name="android:navigationBarColor">@color/bg_oled_black</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
    </style>
</resources>`,
  },
  {
    id: 'drawables',
    path: 'app/src/main/res/drawable/bg_and_icons.xml',
    name: 'Drawable 背景與圖示集合',
    language: 'xml',
    category: 'resources',
    summary: '包含面板圓角、按鈕按壓回饋與向量圖示（下載 ZIP 時會自動拆分成獨立 XML 檔案）。',
    content: `<!-- bg_panel_dark.xml -->
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/bg_surface_dark" />
    <corners android:radius="20dp" />
    <stroke android:width="1dp" android:color="@color/divider_subtle" />
</shape>

<!-- bg_btn_control.xml -->
<ripple xmlns:android="http://schemas.android.com/apk/res/android" android:color="@color/bg_control_pressed">
    <item>
        <shape android:shape="rectangle">
            <solid android:color="@color/bg_control_dark" />
            <corners android:radius="18dp" />
        </shape>
    </item>
</ripple>

<!-- bg_btn_primary.xml -->
<ripple xmlns:android="http://schemas.android.com/apk/res/android" android:color="@color/accent_blue_pressed">
    <item>
        <shape android:shape="rectangle">
            <solid android:color="@color/accent_blue" />
            <corners android:radius="18dp" />
        </shape>
    </item>
</ripple>`,
  },
  {
    id: 'app-gradle',
    path: 'app/build.gradle.kts',
    name: 'app/build.gradle.kts',
    language: 'gradle',
    category: 'gradle',
    summary: '最低支援 Android 7.0（API 24）以相容多數車用安卓機，目標版本 API 35。',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.example.carplaylite"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.example.carplaylite"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.constraintlayout:constraintlayout:2.2.0")
}`,
  },
  {
    id: 'settings-gradle',
    path: 'settings.gradle.kts',
    name: 'settings.gradle.kts',
    language: 'gradle',
    category: 'gradle',
    summary: '專案根目錄 Gradle 設定檔。',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "CarPlayLite"
include(":app")`,
  },
];

export const SEPARATE_DRAWABLE_FILES: Record<string, string> = {
  'app/src/main/res/drawable/bg_panel_dark.xml': `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/bg_surface_dark" />
    <corners android:radius="20dp" />
    <stroke android:width="1dp" android:color="@color/divider_subtle" />
</shape>`,
  'app/src/main/res/drawable/bg_btn_control.xml': `<?xml version="1.0" encoding="utf-8"?>
<ripple xmlns:android="http://schemas.android.com/apk/res/android" android:color="@color/bg_control_pressed">
    <item>
        <shape android:shape="rectangle">
            <solid android:color="@color/bg_control_dark" />
            <corners android:radius="18dp" />
        </shape>
    </item>
</ripple>`,
  'app/src/main/res/drawable/bg_btn_primary.xml': `<?xml version="1.0" encoding="utf-8"?>
<ripple xmlns:android="http://schemas.android.com/apk/res/android" android:color="@color/accent_blue_pressed">
    <item>
        <shape android:shape="rectangle">
            <solid android:color="@color/accent_blue" />
            <corners android:radius="18dp" />
        </shape>
    </item>
</ripple>`,
  'app/src/main/res/drawable/bg_btn_map_tool.xml': `<?xml version="1.0" encoding="utf-8"?>
<ripple xmlns:android="http://schemas.android.com/apk/res/android" android:color="@color/bg_control_pressed">
    <item>
        <shape android:shape="rectangle">
            <solid android:color="#D9111318" />
            <corners android:radius="14dp" />
            <stroke android:width="1dp" android:color="#33FFFFFF" />
        </shape>
    </item>
</ripple>`,
  'app/src/main/res/drawable/ic_bluetooth.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M17.71,7.71L12,2h-1v7.59L6.41,5 5,6.41 10.59,12 5,17.59 6.41,19 11,14.41V22h1l5.71,-5.71 -4.3,-4.29 4.3,-4.29zM13,5.83l1.88,1.88L13,9.59V5.83zM14.88,16.29L13,18.17v-3.76l1.88,1.88z" />
</vector>`,
  'app/src/main/res/drawable/ic_prev.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M6,6h2v12L6,18zM9.5,12l8.5,6L18,6z" />
</vector>`,
  'app/src/main/res/drawable/ic_play.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M8,5v14l11,-7z" />
</vector>`,
  'app/src/main/res/drawable/ic_pause.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M6,19h4V5H6v14zm8,-14v14h4V5h-4z" />
</vector>`,
  'app/src/main/res/drawable/ic_next.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M6,18l8.5,-6L6,6v12zM16,6v12h2V6h-2z" />
</vector>`,
  'app/src/main/res/drawable/ic_gps.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,8c-2.21,0 -4,1.79 -4,4s1.79,4 4,4 4,-1.79 4,-4 -1.79,-4 -4,-4zm8.94,3c-0.46,-4.17 -3.77,-7.48 -7.94,-7.94V1h-2v2.06C6.83,3.52 3.52,6.83 3.06,11H1v2h2.06c0.46,4.17 3.77,7.48 7.94,7.94V23h2v-2.06c4.17,-0.46 7.48,-3.77 7.94,-7.94H23v-2h-2.06zM12,19c-3.87,0 -7,-3.13 -7,-7s3.13,-7 7,-7 7,3.13 7,7 -3.13,7 -7,7z" />
</vector>`,
  'app/src/main/res/drawable/ic_refresh.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M17.65,6.35C16.2,4.9 14.21,4 12,4c-4.42,0 -7.99,3.58 -7.99,8s3.57,8 7.99,8c3.73,0 6.84,-2.55 7.73,-6h-2.08c-0.82,2.33 -3.04,4 -5.65,4 -3.31,0 -6,-2.69 -6,-6s2.69,-6 6,-6c1.66,0 3.14,0.69 4.22,1.78L13,11h7V4l-2.35,2.35z" />
</vector>`,
  'app/src/main/res/drawable/ic_night.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,3c-4.97,0 -9,4.03 -9,9s4.03,9 9,9 9,-4.03 9,-9c0,-0.46 -0.04,-0.92 -0.1,-1.36 -0.98,1.37 -2.58,2.26 -4.4,2.26 -2.98,0 -5.4,-2.42 -5.4,-5.4 0,-1.81 0.89,-3.42 2.26,-4.4C12.92,3.04 12.46,3 12,3z" />
</vector>`,
};
