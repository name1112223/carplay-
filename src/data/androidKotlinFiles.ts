import type { ProjectFile } from './androidConfigFiles';

export const ANDROID_KOTLIN_FILES: ProjectFile[] = [
  {
    id: 'main-activity-kt',
    path: 'app/src/main/java/com/example/carplaylite/MainActivity.kt',
    name: 'MainActivity.kt',
    language: 'kotlin',
    category: 'kotlin',
    summary: '核心主程式：全螢幕沉浸模式、螢幕恆亮、24H 時鐘、Google Maps WebView、藍牙狀態監聽與音樂控制。',
    content: `package com.example.carplaylite

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothA2dp
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import android.webkit.GeolocationPermissions
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    companion object {
        private const val MAPS_URL = "https://www.google.com/maps"
    }

    // UI 元件
    private lateinit var webViewMap: WebView
    private lateinit var progressMap: ProgressBar
    private lateinit var btnMapLocate: ImageButton
    private lateinit var btnMapRefresh: ImageButton
    private lateinit var btnMapNight: ImageButton

    private lateinit var tvClock: TextView
    private lateinit var tvDate: TextView

    private lateinit var ivBtIcon: ImageView
    private lateinit var tvBtStatus: TextView
    private lateinit var btnMediaPerm: TextView
    private lateinit var tvPlayState: TextView
    private lateinit var tvTrackTitle: TextView
    private lateinit var tvTrackArtist: TextView
    private lateinit var tvListenerHint: TextView

    private lateinit var btnPrev: ImageButton
    private lateinit var btnPlayPause: ImageButton
    private lateinit var btnNext: ImageButton

    // 狀態與排程器
    private val clockHandler = Handler(Looper.getMainLooper())
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.TAIWAN)
    private val dateFormat = SimpleDateFormat("yyyy年M月d日 EEEE", Locale.TAIWAN)
    private var isNightMapEnabled = true
    private var isPlayingState = false

    private var bluetoothAdapter: BluetoothAdapter? = null
    private var a2dpProxy: BluetoothA2dp? = null

    private val clockTicker = object : Runnable {
        override fun run() {
            updateClockDisplay()
            clockHandler.postDelayed(this, 1000L)
        }
    }

    // 動態權限請求（定位 + Android 12 以上藍牙連線）
    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        val locationGranted = results[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            results[Manifest.permission.ACCESS_COARSE_LOCATION] == true

        if (locationGranted) {
            webViewMap.reload()
        } else {
            Toast.makeText(this, "未授權定位權限，地圖將無法自動追蹤位置", Toast.LENGTH_LONG).show()
        }

        refreshBluetoothStatus()
    }

    // 即時監聽藍牙開關與 A2DP 連線變化
    private val bluetoothReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                BluetoothAdapter.ACTION_STATE_CHANGED,
                BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED,
                BluetoothDevice.ACTION_ACL_CONNECTED,
                BluetoothDevice.ACTION_ACL_DISCONNECTED -> {
                    refreshBluetoothStatus()
                }
            }
        }
    }

    private val a2dpServiceListener = object : BluetoothProfile.ServiceListener {
        override fun onServiceConnected(profile: Int, proxy: BluetoothProfile?) {
            if (profile == BluetoothProfile.A2DP && proxy is BluetoothA2dp) {
                a2dpProxy = proxy
                refreshBluetoothStatus()
            }
        }

        override fun onServiceDisconnected(profile: Int) {
            if (profile == BluetoothProfile.A2DP) {
                a2dpProxy = null
                refreshBluetoothStatus()
            }
        }
    }

    // 訂閱 NotificationListenerService 回傳的即時曲目
    private val mediaStateListener: (MediaSnapshot) -> Unit = { snapshot ->
        runOnUiThread {
            renderMediaSnapshot(snapshot)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 螢幕恆亮，避免行車中自動休眠
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setContentView(R.layout.activity_main)
        enableImmersiveFullscreen()

        bindViews()
        setupWebView()
        setupControls()
        setupBackNavigation()
        initBluetooth()
        requestRequiredPermissions()

        updateClockDisplay()
        MediaStateBus.subscribe(mediaStateListener)
    }

    override fun onResume() {
        super.onResume()
        enableImmersiveFullscreen()
        clockHandler.removeCallbacks(clockTicker)
        clockHandler.post(clockTicker)

        registerBluetoothReceiver()
        refreshBluetoothStatus()
        updateNotificationListenerHint()

        // 重新整理目前媒體資訊
        MediaNotificationListener.requestSnapshotRefresh()
    }

    override fun onPause() {
        super.onPause()
        clockHandler.removeCallbacks(clockTicker)
        try {
            unregisterReceiver(bluetoothReceiver)
        } catch (_: IllegalArgumentException) {
            // 尚未註冊時忽略
        }
    }

    override fun onDestroy() {
        MediaStateBus.unsubscribe(mediaStateListener)
        a2dpProxy?.let { proxy ->
            bluetoothAdapter?.closeProfileProxy(BluetoothProfile.A2DP, proxy)
        }
        webViewMap.destroy()
        super.onDestroy()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableImmersiveFullscreen()
        }
    }

    private fun bindViews() {
        webViewMap = findViewById(R.id.webViewMap)
        progressMap = findViewById(R.id.progressMap)
        btnMapLocate = findViewById(R.id.btnMapLocate)
        btnMapRefresh = findViewById(R.id.btnMapRefresh)
        btnMapNight = findViewById(R.id.btnMapNight)

        tvClock = findViewById(R.id.tvClock)
        tvDate = findViewById(R.id.tvDate)

        ivBtIcon = findViewById(R.id.ivBtIcon)
        tvBtStatus = findViewById(R.id.tvBtStatus)
        btnMediaPerm = findViewById(R.id.btnMediaPerm)
        tvPlayState = findViewById(R.id.tvPlayState)
        tvTrackTitle = findViewById(R.id.tvTrackTitle)
        tvTrackArtist = findViewById(R.id.tvTrackArtist)
        tvListenerHint = findViewById(R.id.tvListenerHint)

        btnPrev = findViewById(R.id.btnPrev)
        btnPlayPause = findViewById(R.id.btnPlayPause)
        btnNext = findViewById(R.id.btnNext)

        // 啟用長歌名跑馬燈效果
        tvTrackTitle.isSelected = true
    }

    /** 隱藏系統狀態列與導覽列，進入沉浸式橫向全螢幕 */
    private fun enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())

        @Suppress("DEPRECATION")
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    or View.SYSTEM_UI_FLAG_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                )
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        webViewMap.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            setGeolocationEnabled(true)
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            // 避免部分網頁地圖判定為過舊 WebView
            userAgentString = userAgentString.replace("; wv", "")
        }

        webViewMap.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                val hasPermission = hasLocationPermission()
                callback?.invoke(origin, hasPermission, false)
                if (!hasPermission) {
                    requestRequiredPermissions()
                }
            }

            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    progressMap.visibility = View.VISIBLE
                    progressMap.progress = newProgress
                } else {
                    progressMap.visibility = View.GONE
                }
            }
        }

        webViewMap.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase(Locale.ROOT)
                // 車機未安裝 Google Maps App，攔截 intent:// 避免網頁報錯跳轉失敗
                return scheme != "http" && scheme != "https"
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                progressMap.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                progressMap.visibility = View.GONE
                applyMapNightFilter(isNightMapEnabled)
            }
        }

        webViewMap.loadUrl(MAPS_URL)
    }

    /** 透過 CSS 反色濾鏡降低夜間地圖亮度，避免刺眼 */
    private fun applyMapNightFilter(enabled: Boolean) {
        val js = if (enabled) {
            """
            (function() {
              var id = 'carplay-lite-night';
              if (!document.getElementById(id)) {
                var s = document.createElement('style');
                s.id = id;
                s.innerHTML = 'html { filter: invert(90%) hue-rotate(180deg) brightness(0.92) contrast(0.95) !important; background:#000 !important; } img, video { filter: invert(100%) hue-rotate(180deg) !important; }';
                document.head.appendChild(s);
              }
            })();
            """.trimIndent()
        } else {
            """
            (function() {
              var el = document.getElementById('carplay-lite-night');
              if (el) el.remove();
            })();
            """.trimIndent()
        }
        webViewMap.evaluateJavascript(js, null)
    }

    private fun setupControls() {
        btnMapLocate.setOnClickListener {
            if (!hasLocationPermission()) {
                requestRequiredPermissions()
                return@setOnClickListener
            }
            // 重新聚焦地圖首頁或觸發目前位置按鈕
            webViewMap.evaluateJavascript(
                """
                (function() {
                  var btn = document.querySelector('button[aria-label*="位置"], button[aria-label*="location"]');
                  if (btn) btn.click();
                })();
                """.trimIndent(),
                null
            )
        }

        btnMapRefresh.setOnClickListener {
            webViewMap.reload()
        }

        btnMapNight.setOnClickListener {
            isNightMapEnabled = !isNightMapEnabled
            applyMapNightFilter(isNightMapEnabled)
            val tint = if (isNightMapEnabled) R.color.accent_blue else R.color.text_primary
            btnMapNight.setColorFilter(ContextCompat.getColor(this, tint))
        }
        btnMapNight.setColorFilter(ContextCompat.getColor(this, R.color.accent_blue))

        btnMediaPerm.setOnClickListener {
            startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
        }

        tvListenerHint.setOnClickListener {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }

        btnPrev.setOnClickListener {
            MediaControlHelper.skipToPrevious(this)
        }

        btnPlayPause.setOnClickListener {
            MediaControlHelper.togglePlayPause(this, isPlayingState)
        }

        btnNext.setOnClickListener {
            MediaControlHelper.skipToNext(this)
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webViewMap.canGoBack()) {
                    webViewMap.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    private fun initBluetooth() {
        val manager = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        bluetoothAdapter = manager?.adapter
        bluetoothAdapter?.getProfileProxy(this, a2dpServiceListener, BluetoothProfile.A2DP)
    }

    private fun registerBluetoothReceiver() {
        val filter = IntentFilter().apply {
            addAction(BluetoothAdapter.ACTION_STATE_CHANGED)
            addAction(BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED)
            addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
            addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
        }
        ContextCompat.registerReceiver(
            this,
            bluetoothReceiver,
            filter,
            ContextCompat.RECEIVER_EXPORTED
        )
    }

    private fun refreshBluetoothStatus() {
        val adapter = bluetoothAdapter
        if (adapter == null || !adapter.isEnabled) {
            tvBtStatus.text = getString(R.string.bt_disabled)
            ivBtIcon.setColorFilter(ContextCompat.getColor(this, R.color.text_muted))
            tvBtStatus.setTextColor(ContextCompat.getColor(this, R.color.text_muted))
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT)
            != PackageManager.PERMISSION_GRANTED
        ) {
            tvBtStatus.text = "請授權藍牙權限以顯示裝置"
            ivBtIcon.setColorFilter(ContextCompat.getColor(this, R.color.status_amber))
            tvBtStatus.setTextColor(ContextCompat.getColor(this, R.color.status_amber))
            return
        }

        val deviceName = MediaControlHelper.getConnectedA2dpDeviceName(a2dpProxy)
        if (!deviceName.isNullOrBlank()) {
            tvBtStatus.text = getString(R.string.bt_connected_fmt, deviceName)
            ivBtIcon.setColorFilter(ContextCompat.getColor(this, R.color.status_connected))
            tvBtStatus.setTextColor(ContextCompat.getColor(this, R.color.text_primary))
        } else {
            tvBtStatus.text = getString(R.string.bt_disconnected)
            ivBtIcon.setColorFilter(ContextCompat.getColor(this, R.color.text_muted))
            tvBtStatus.setTextColor(ContextCompat.getColor(this, R.color.text_secondary))
        }
    }

    private fun renderMediaSnapshot(snapshot: MediaSnapshot) {
        isPlayingState = snapshot.isPlaying
        tvTrackTitle.text = snapshot.title.ifBlank { getString(R.string.track_placeholder) }
        tvTrackArtist.text = snapshot.artist.ifBlank { getString(R.string.artist_placeholder) }
        tvPlayState.text = when {
            snapshot.isPlaying -> getString(R.string.media_playing)
            snapshot.title.isNotBlank() -> getString(R.string.media_paused)
            else -> getString(R.string.media_waiting)
        }

        val iconRes = if (snapshot.isPlaying) R.drawable.ic_pause else R.drawable.ic_play
        btnPlayPause.setImageResource(iconRes)
    }

    private fun updateNotificationListenerHint() {
        val enabled = isNotificationListenerEnabled()
        tvListenerHint.visibility = if (enabled) View.GONE else View.VISIBLE
    }

    private fun isNotificationListenerEnabled(): Boolean {
        val flat = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
            ?: return false
        return flat.contains(packageName)
    }

    private fun updateClockDisplay() {
        val now = Date()
        tvClock.text = timeFormat.format(now)
        tvDate.text = dateFormat.format(now)
    }

    private fun hasLocationPermission(): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            this, Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            this, Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    private fun requestRequiredPermissions() {
        val perms = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
            perms.add(Manifest.permission.BLUETOOTH_SCAN)
        }
        val missing = perms.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            permissionLauncher.launch(missing.toTypedArray())
        }
    }
}`,
  },
  {
    id: 'media-listener-kt',
    path: 'app/src/main/java/com/example/carplaylite/MediaNotificationListener.kt',
    name: 'MediaNotificationListener.kt',
    language: 'kotlin',
    category: 'kotlin',
    summary: '透過 NotificationListenerService 與 MediaSessionManager 即時抓取藍牙 AVRCP、YouTube、Spotify 歌名與歌手。',
    content: `package com.example.carplaylite

import android.content.ComponentName
import android.content.Context
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

data class MediaSnapshot(
    val title: String = "",
    val artist: String = "",
    val sourcePackage: String = "",
    val isPlaying: Boolean = false
)

object MediaStateBus {
    private val listeners = mutableSetOf<(MediaSnapshot) -> Unit>()
    var latest: MediaSnapshot = MediaSnapshot()
        private set

    fun subscribe(listener: (MediaSnapshot) -> Unit) {
        listeners.add(listener)
        listener(latest)
    }

    fun unsubscribe(listener: (MediaSnapshot) -> Unit) {
        listeners.remove(listener)
    }

    fun publish(snapshot: MediaSnapshot) {
        latest = snapshot
        listeners.forEach { it.invoke(snapshot) }
    }
}

class MediaNotificationListener : NotificationListenerService() {

    companion object {
        @Volatile
        private var instance: MediaNotificationListener? = null

        @Volatile
        var activeController: MediaController? = null
            private set

        fun requestSnapshotRefresh() {
            instance?.refreshActiveSessions()
        }
    }

    private var sessionManager: MediaSessionManager? = null
    private lateinit var componentName: ComponentName

    private val controllerCallback = object : MediaController.Callback() {
        override fun onMetadataChanged(metadata: MediaMetadata?) {
            emitFromController(activeController)
        }

        override fun onPlaybackStateChanged(state: PlaybackState?) {
            emitFromController(activeController)
        }

        override fun onSessionDestroyed() {
            refreshActiveSessions()
        }
    }

    private val sessionsChangedListener =
        MediaSessionManager.OnActiveSessionsChangedListener { controllers ->
            selectBestController(controllers)
        }

    override fun onListenerConnected() {
        super.onListenerConnected()
        instance = this
        componentName = ComponentName(this, MediaNotificationListener::class.java)
        sessionManager = getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager
        try {
            sessionManager?.addOnActiveSessionsChangedListener(
                sessionsChangedListener,
                componentName
            )
            refreshActiveSessions()
        } catch (_: SecurityException) {
            // 尚未在系統設定中開啟「通知存取權」
        }
    }

    override fun onListenerDisconnected() {
        try {
            sessionManager?.removeOnActiveSessionsChangedListener(sessionsChangedListener)
        } catch (_: Exception) {
        }
        activeController?.unregisterCallback(controllerCallback)
        activeController = null
        instance = null
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        refreshActiveSessions()
    }

    private fun refreshActiveSessions() {
        val manager = sessionManager ?: return
        try {
            val controllers = manager.getActiveSessions(componentName)
            selectBestController(controllers)
        } catch (_: SecurityException) {
            // 尚未授權通知存取
        }
    }

    private fun selectBestController(controllers: List<MediaController>?) {
        if (controllers.isNullOrEmpty()) {
            activeController?.unregisterCallback(controllerCallback)
            activeController = null
            MediaStateBus.publish(MediaSnapshot())
            return
        }

        // 優先選擇正在播放中的 Session，其次優先藍牙 AVRCP / YouTube / 常見播放器
        val preferred = controllers.firstOrNull {
            it.playbackState?.state == PlaybackState.STATE_PLAYING
        } ?: controllers.firstOrNull {
            val pkg = it.packageName.lowercase()
            pkg.contains("bluetooth") || pkg.contains("avrcp") || pkg.contains("youtube")
        } ?: controllers.first()

        if (preferred.sessionToken != activeController?.sessionToken) {
            activeController?.unregisterCallback(controllerCallback)
            activeController = preferred
            preferred.registerCallback(controllerCallback)
        }
        emitFromController(preferred)
    }

    private fun emitFromController(controller: MediaController?) {
        if (controller == null) return
        val metadata = controller.metadata
        val title = metadata?.getString(MediaMetadata.METADATA_KEY_TITLE)
            ?: metadata?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)
            ?: ""
        val artist = metadata?.getString(MediaMetadata.METADATA_KEY_ARTIST)
            ?: metadata?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
            ?: metadata?.getString(MediaMetadata.METADATA_KEY_AUTHOR)
            ?: ""
        val isPlaying = controller.playbackState?.state == PlaybackState.STATE_PLAYING

        MediaStateBus.publish(
            MediaSnapshot(
                title = title,
                artist = artist,
                sourcePackage = controller.packageName,
                isPlaying = isPlaying
            )
        )
    }
}`,
  },
  {
    id: 'media-helper-kt',
    path: 'app/src/main/java/com/example/carplaylite/MediaControlHelper.kt',
    name: 'MediaControlHelper.kt',
    language: 'kotlin',
    category: 'kotlin',
    summary: '雙層控制策略：優先使用 MediaController.transportControls，無 Session 時自動退回系統媒體按鍵派送。',
    content: `package com.example.carplaylite

import android.annotation.SuppressLint
import android.bluetooth.BluetoothA2dp
import android.content.Context
import android.media.AudioManager
import android.view.KeyEvent

object MediaControlHelper {

    fun skipToPrevious(context: Context) {
        val controller = MediaNotificationListener.activeController
        if (controller != null) {
            controller.transportControls.skipToPrevious()
        } else {
            dispatchMediaKey(context, KeyEvent.KEYCODE_MEDIA_PREVIOUS)
        }
    }

    fun togglePlayPause(context: Context, isCurrentlyPlaying: Boolean) {
        val controller = MediaNotificationListener.activeController
        if (controller != null) {
            if (isCurrentlyPlaying) {
                controller.transportControls.pause()
            } else {
                controller.transportControls.play()
            }
        } else {
            dispatchMediaKey(context, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
        }
    }

    fun skipToNext(context: Context) {
        val controller = MediaNotificationListener.activeController
        if (controller != null) {
            controller.transportControls.skipToNext()
        } else {
            dispatchMediaKey(context, KeyEvent.KEYCODE_MEDIA_NEXT)
        }
    }

    /** 通用 AVRCP 備援：透過 AudioManager 送出硬體媒體鍵事件 */
    private fun dispatchMediaKey(context: Context, keyCode: Int) {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
            ?: return
        val downEvent = KeyEvent(KeyEvent.ACTION_DOWN, keyCode)
        val upEvent = KeyEvent(KeyEvent.ACTION_UP, keyCode)
        audioManager.dispatchMediaKeyEvent(downEvent)
        audioManager.dispatchMediaKeyEvent(upEvent)
    }

    /** 取得目前透過藍牙 A2DP 連線中的手機名稱（iPhone / Android） */
    @SuppressLint("MissingPermission")
    fun getConnectedA2dpDeviceName(a2dpProxy: BluetoothA2dp?): String? {
        return try {
            val device = a2dpProxy?.connectedDevices?.firstOrNull()
            device?.name ?: device?.address
        } catch (_: SecurityException) {
            null
        }
    }
}`,
  },
  {
    id: 'root-gradle',
    path: 'build.gradle.kts',
    name: 'root build.gradle.kts',
    language: 'gradle',
    category: 'gradle',
    summary: '根目錄外掛版本宣告（AGP 8.7.3、Kotlin 2.0.21）。',
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}`,
  },
];
