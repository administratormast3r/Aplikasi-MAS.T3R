package com.mastara.sekolah;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.app.ActivityCompat;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import android.content.res.AssetManager;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int REQ_POST_NOTIFICATIONS = 1001;
    private String pendingAuthJson = null;
    private LocalRelayServer localRelayServer = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Ensure Android 8+ NotificationChannel exists immediately on startup
        MaintenanceReminderReceiver.ensureChannel(this);

        // Use light system bars (dark clock, signal, and battery icons on white background)
        getWindow().setStatusBarColor(Color.WHITE);
        getWindow().setNavigationBarColor(Color.WHITE);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }

        // Pad the root content view with system bars + cutout insets only.
        // Do NOT include WindowInsetsCompat.Type.ime() here because Capacitor's
        // SystemBars listener on decorView (with adjustResize) already shrinks the
        // window for the keyboard; adding ime() on rootView double-pads the bottom
        // and leaves a blank white area above the keyboard.
        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(Color.WHITE);
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                Insets systemBars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                );
                Insets imeInsets = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                boolean dockedImeVisible =
                    windowInsets.isVisible(WindowInsetsCompat.Type.ime()) && imeInsets.bottom > 0;
                int bottomPad = dockedImeVisible ? 0 : systemBars.bottom;
                v.setPadding(systemBars.left, systemBars.top, systemBars.right, bottomPad);
                return new WindowInsetsCompat.Builder(windowInsets)
                    .setInsets(
                        WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout(),
                        Insets.of(0, 0, 0, 0)
                    )
                    .build();
            });
            ViewCompat.requestApplyInsets(rootView);
        }

        // Register native file, notification, and Google auth bridges for APK WebView
        if (this.getBridge() != null && this.getBridge().getWebView() != null) {
            WebView webView = this.getBridge().getWebView();
            webView.addJavascriptInterface(new FileDownloadBridge(this), "SarprasFileBridge");
            webView.addJavascriptInterface(new NotificationBridge(this), "SarprasNotificationBridge");
            webView.addJavascriptInterface(new GoogleAuthBridge(this), "SarprasNativeAuth");
        }

        handleAuthIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (pendingAuthJson != null) {
            try {
                JSONObject obj = new JSONObject(pendingAuthJson);
                dispatchNativeGoogleAuthEvent(
                    obj.optString("idToken", ""),
                    obj.optString("accessToken", ""),
                    obj.optString("error", "")
                );
            } catch (Exception ignored) {
                // Fallback: JS will also check consumePendingAuthResult()
            }
        }
    }

    @Override
    public void onDestroy() {
        stopLocalRelayServer();
        super.onDestroy();
    }

    private synchronized void stopLocalRelayServer() {
        if (localRelayServer != null) {
            localRelayServer.stop();
            localRelayServer = null;
        }
    }

    private synchronized int ensureLocalRelayServer() throws IOException {
        stopLocalRelayServer();
        localRelayServer = new LocalRelayServer(this);
        return localRelayServer.getPort();
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;
        if (!"com.mastara.sekolah".equals(data.getScheme()) || !"auth-callback".equals(data.getHost())) {
            return;
        }

        String rawParams = data.getFragment();
        if (rawParams == null || rawParams.isEmpty()) {
            rawParams = data.getEncodedQuery();
        }
        if (rawParams == null) {
            rawParams = "";
        }

        Uri parsed = Uri.parse("https://callback.local/?" + rawParams);
        String idToken = parsed.getQueryParameter("id_token");
        String accessToken = parsed.getQueryParameter("access_token");
        String error = parsed.getQueryParameter("error");

        String safeIdToken = idToken != null ? idToken : "";
        String safeAccessToken = accessToken != null ? accessToken : "";
        String safeError = error != null ? error : "";

        pendingAuthJson = "{"
            + "\"idToken\":" + JSONObject.quote(safeIdToken) + ","
            + "\"accessToken\":" + JSONObject.quote(safeAccessToken) + ","
            + "\"error\":" + JSONObject.quote(safeError)
            + "}";

        dispatchNativeGoogleAuthEvent(safeIdToken, safeAccessToken, safeError);
    }

    private void dispatchNativeGoogleAuthEvent(
        final String idToken,
        final String accessToken,
        final String error
    ) {
        if (this.getBridge() == null || this.getBridge().getWebView() == null) return;
        final WebView webView = this.getBridge().getWebView();
        final String js = "window.dispatchEvent(new CustomEvent('mastara-native-google-auth', { detail: { idToken: "
            + JSONObject.quote(idToken)
            + ", accessToken: "
            + JSONObject.quote(accessToken)
            + ", error: "
            + JSONObject.quote(error)
            + " } }));";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        String[] permissions,
        int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_POST_NOTIFICATIONS) {
            final boolean granted = grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            dispatchNotificationPermissionEvent(granted);
        }
    }

    private void dispatchNotificationPermissionEvent(final boolean granted) {
        if (this.getBridge() != null && this.getBridge().getWebView() != null) {
            final WebView webView = this.getBridge().getWebView();
            webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('mastara-notif-permission', { detail: { granted: "
                    + granted
                    + " } }));",
                null
            ));
        }
    }

    private void scheduleOrCancelDailyReminder(boolean enabled, int dueCount) {
        AlarmManager alarmManager = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;

        Intent intent = new Intent(this, MaintenanceReminderReceiver.class);
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
            this,
            2001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        alarmManager.cancel(pendingIntent);
        if (!enabled || dueCount <= 0) {
            return;
        }

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, 8);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        alarmManager.setInexactRepeating(
            AlarmManager.RTC_WAKEUP,
            cal.getTimeInMillis(),
            AlarmManager.INTERVAL_DAY,
            pendingIntent
        );
    }

    private static class NotificationBridge {
        private final MainActivity activity;

        NotificationBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public boolean isSupported() {
            return true;
        }

        @JavascriptInterface
        public String getPermissionStatus() {
            return MaintenanceReminderReceiver.hasPermission(activity) ? "granted" : "prompt";
        }

        @JavascriptInterface
        public String requestPermission() {
            if (MaintenanceReminderReceiver.hasPermission(activity)) {
                activity.dispatchNotificationPermissionEvent(true);
                return "granted";
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                activity.runOnUiThread(() -> ActivityCompat.requestPermissions(
                    activity,
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    REQ_POST_NOTIFICATIONS
                ));
                return "prompt";
            }
            boolean granted = MaintenanceReminderReceiver.hasPermission(activity);
            activity.dispatchNotificationPermissionEvent(granted);
            return granted ? "granted" : "denied";
        }

        @JavascriptInterface
        public boolean showNotification(String title, String body, int id) {
            final String safeTitle = (title != null && !title.isEmpty()) ? title : "MAS Tara";
            final String safeBody = body != null ? body : "";
            final int notifId = id > 0 ? id : 1001;
            return MaintenanceReminderReceiver.postNotification(activity, safeTitle, safeBody, notifId);
        }

        @JavascriptInterface
        public void syncReminder(boolean enabled, int dueCount, String summaryBody) {
            SharedPreferences prefs = activity.getSharedPreferences(
                MaintenanceReminderReceiver.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            prefs.edit()
                .putBoolean(MaintenanceReminderReceiver.KEY_ENABLED, enabled)
                .putInt(MaintenanceReminderReceiver.KEY_DUE_COUNT, Math.max(0, dueCount))
                .putString(
                    MaintenanceReminderReceiver.KEY_SUMMARY_BODY,
                    summaryBody != null ? summaryBody : ""
                )
                .apply();
            activity.scheduleOrCancelDailyReminder(enabled, dueCount);
        }
    }

    private static class FileDownloadBridge {
        private final MainActivity activity;

        FileDownloadBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public String saveBase64File(String base64Data, String rawFileName, String mimeType) {
            try {
                String safeBase64Input = base64Data != null ? base64Data : "";
                String cleanBase64 = safeBase64Input;
                int commaIdx = safeBase64Input.indexOf(',');
                if (commaIdx >= 0) {
                    cleanBase64 = safeBase64Input.substring(commaIdx + 1);
                }
                byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);

                String cleanedName = rawFileName != null
                    ? rawFileName.replaceAll("[^a-zA-Z0-9._-]", "_")
                    : "";
                final String safeName = cleanedName.isEmpty() ? "mas-tara-export" : cleanedName;
                final String safeMime = (mimeType == null || mimeType.isEmpty())
                    ? "application/octet-stream"
                    : mimeType;

                String savedLocation;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    values.put(
                        MediaStore.Downloads.RELATIVE_PATH,
                        Environment.DIRECTORY_DOWNLOADS + "/MAS Tara"
                    );
                    ContentResolver resolver = activity.getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        return "{\"ok\":false,\"error\":\"Gagal membuat file di folder Download.\"}";
                    }
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) {
                            return "{\"ok\":false,\"error\":\"Gagal menulis isi file.\"}";
                        }
                        out.write(bytes);
                    }
                    savedLocation = "Download/MAS Tara/" + safeName;
                } else {
                    File dir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) {
                        dir = activity.getFilesDir();
                    }
                    if (!dir.exists()) {
                        dir.mkdirs();
                    }
                    File outFile = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(bytes);
                    }
                    savedLocation = outFile.getAbsolutePath();
                }

                // Also write to cache and open/share via FileProvider so user can view immediately
                File cacheDir = new File(activity.getCacheDir(), "exports");
                if (!cacheDir.exists()) {
                    cacheDir.mkdirs();
                }
                File cacheFile = new File(cacheDir, safeName);
                try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                    fos.write(bytes);
                }
                final Uri contentUri = FileProvider.getUriForFile(
                    activity,
                    activity.getPackageName() + ".fileprovider",
                    cacheFile
                );

                final String toastText = "Tersimpan di " + savedLocation;
                activity.runOnUiThread(() -> {
                    Toast.makeText(activity, toastText, Toast.LENGTH_LONG).show();
                    try {
                        Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                        viewIntent.setDataAndType(contentUri, safeMime);
                        viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        activity.startActivity(viewIntent);
                    } catch (Exception viewEx) {
                        try {
                            Intent shareIntent = new Intent(Intent.ACTION_SEND);
                            shareIntent.setType(safeMime);
                            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            activity.startActivity(Intent.createChooser(shareIntent, "Bagikan / Simpan " + safeName));
                        } catch (Exception ignored) {
                            // File is already saved in Download/MAS Tara
                        }
                    }
                });

                return "{\"ok\":true,\"location\":\"" + savedLocation.replace("\"", "") + "\"}";
            } catch (Exception e) {
                String msg = e.getMessage() != null ? e.getMessage().replace("\"", "'") : "Error";
                return "{\"ok\":false,\"error\":\"" + msg + "\"}";
            }
        }
    }

    private static class GoogleAuthBridge {
        private final MainActivity activity;

        GoogleAuthBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public boolean isSupported() {
            return true;
        }

        @JavascriptInterface
        public String consumePendingAuthResult() {
            String value = activity.pendingAuthJson;
            activity.pendingAuthJson = null;
            return value != null ? value : "";
        }

        @JavascriptInterface
        public boolean startLocalGoogleSignIn(boolean includeWorkspace) {
            try {
                int port = activity.ensureLocalRelayServer();
                String relayUrl = "http://localhost:" + port + "/?native_google_auth=1"
                    + (includeWorkspace ? "&include_workspace=1" : "");
                return launchExternalBrowser(relayUrl);
            } catch (Exception e) {
                activity.dispatchNativeGoogleAuthEvent(
                    "",
                    "",
                    "Gagal menyiapkan server autentikasi lokal: "
                        + (e.getMessage() != null ? e.getMessage() : "Error")
                );
                return false;
            }
        }

        @JavascriptInterface
        public boolean startGoogleSignIn(String authUrl) {
            if (authUrl == null || authUrl.trim().isEmpty()) {
                return false;
            }
            String trimmed = authUrl.trim();
            if (trimmed.startsWith("local://")) {
                return startLocalGoogleSignIn(trimmed.contains("include_workspace=1"));
            }
            return launchExternalBrowser(trimmed);
        }

        private boolean launchExternalBrowser(String url) {
            final Uri targetUri = Uri.parse(url);
            activity.runOnUiThread(() -> {
                try {
                    Intent chromeIntent = new Intent(Intent.ACTION_VIEW, targetUri);
                    chromeIntent.setPackage("com.android.chrome");
                    chromeIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(chromeIntent);
                } catch (ActivityNotFoundException noChrome) {
                    try {
                        Intent browserIntent = new Intent(Intent.ACTION_VIEW, targetUri);
                        browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(browserIntent);
                    } catch (Exception ex) {
                        activity.dispatchNativeGoogleAuthEvent(
                            "",
                            "",
                            "Tidak ada browser Chrome/eksternal yang tersedia untuk login Google."
                        );
                    }
                }
            });
            return true;
        }
    }

    private static class LocalRelayServer {
        private final MainActivity activity;
        private final ServerSocket serverSocket;
        private final ExecutorService executor = Executors.newCachedThreadPool();
        private volatile boolean running = true;

        LocalRelayServer(MainActivity activity) throws IOException {
            this.activity = activity;
            this.serverSocket = new ServerSocket(0);
            Thread acceptThread = new Thread(this::acceptLoop, "MasTaraAuthRelayServer");
            acceptThread.setDaemon(true);
            acceptThread.start();
        }

        int getPort() {
            return serverSocket.getLocalPort();
        }

        void stop() {
            running = false;
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
            executor.shutdownNow();
        }

        private void acceptLoop() {
            while (running && !serverSocket.isClosed()) {
                try {
                    final Socket socket = serverSocket.accept();
                    InetAddress addr = socket.getInetAddress();
                    if (addr == null || !addr.isLoopbackAddress()) {
                        try {
                            socket.close();
                        } catch (IOException ignored) {
                        }
                        continue;
                    }
                    executor.execute(() -> handleClient(socket));
                } catch (IOException ignored) {
                    if (!running) break;
                }
            }
        }

        private void handleClient(Socket socket) {
            try (
                Socket client = socket;
                BufferedInputStream in = new BufferedInputStream(client.getInputStream());
                OutputStream out = client.getOutputStream()
            ) {
                client.setSoTimeout(10000);
                String requestLine = readLine(in);
                if (requestLine == null || requestLine.isEmpty()) return;

                String[] parts = requestLine.split(" ");
                if (parts.length < 2) return;
                String method = parts[0].toUpperCase(Locale.ROOT);
                String rawTarget = parts[1];

                int contentLength = 0;
                String headerLine;
                while ((headerLine = readLine(in)) != null && !headerLine.isEmpty()) {
                    int colon = headerLine.indexOf(':');
                    if (colon > 0) {
                        String name = headerLine.substring(0, colon).trim().toLowerCase(Locale.ROOT);
                        String val = headerLine.substring(colon + 1).trim();
                        if ("content-length".equals(name)) {
                            try {
                                contentLength = Integer.parseInt(val);
                            } catch (NumberFormatException ignored) {
                            }
                        }
                    }
                }

                String pathOnly = rawTarget;
                int qIdx = pathOnly.indexOf('?');
                if (qIdx >= 0) {
                    pathOnly = pathOnly.substring(0, qIdx);
                }

                if ("POST".equals(method) && "/__native_auth_callback".equals(pathOnly)) {
                    byte[] bodyBytes = readFixedBytes(in, Math.min(contentLength, 65536));
                    String bodyStr = new String(bodyBytes, StandardCharsets.UTF_8);
                    try {
                        JSONObject payload = new JSONObject(bodyStr);
                        String idToken = payload.optString("idToken", "");
                        String accessToken = payload.optString("accessToken", "");
                        String error = payload.optString("error", "");

                        activity.pendingAuthJson = "{"
                            + "\"idToken\":" + JSONObject.quote(idToken) + ","
                            + "\"accessToken\":" + JSONObject.quote(accessToken) + ","
                            + "\"error\":" + JSONObject.quote(error)
                            + "}";
                        activity.dispatchNativeGoogleAuthEvent(idToken, accessToken, error);

                        byte[] resp = "{\"ok\":true}".getBytes(StandardCharsets.UTF_8);
                        writeResponse(out, 200, "OK", "application/json; charset=utf-8", resp);

                        new Thread(() -> {
                            try {
                                Thread.sleep(2500);
                            } catch (InterruptedException ignored) {
                            }
                            activity.stopLocalRelayServer();
                        }).start();
                    } catch (Exception ex) {
                        byte[] resp = "{\"ok\":false}".getBytes(StandardCharsets.UTF_8);
                        writeResponse(out, 400, "Bad Request", "application/json; charset=utf-8", resp);
                    }
                    return;
                }

                if (!"GET".equals(method) && !"HEAD".equals(method)) {
                    writeResponse(out, 405, "Method Not Allowed", "text/plain; charset=utf-8", new byte[0]);
                    return;
                }

                String decoded = URLDecoder.decode(pathOnly, "UTF-8");
                if (decoded.startsWith("/")) {
                    decoded = decoded.substring(1);
                }
                if (decoded.isEmpty() || !decoded.contains(".")) {
                    decoded = "index.html";
                }
                if (decoded.contains("..")) {
                    writeResponse(out, 403, "Forbidden", "text/plain; charset=utf-8", new byte[0]);
                    return;
                }

                byte[] assetBytes = readPublicAsset(decoded);
                if (assetBytes == null) {
                    assetBytes = readPublicAsset("index.html");
                    decoded = "index.html";
                }
                if (assetBytes == null) {
                    writeResponse(out, 404, "Not Found", "text/plain; charset=utf-8", new byte[0]);
                    return;
                }

                String mime = guessMimeType(decoded);
                writeResponse(
                    out,
                    200,
                    "OK",
                    mime,
                    "HEAD".equals(method) ? new byte[0] : assetBytes
                );
            } catch (Exception ignored) {
            }
        }

        private byte[] readPublicAsset(String relativePath) {
            AssetManager assets = activity.getAssets();
            try (InputStream is = assets.open("public/" + relativePath)) {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                int n;
                while ((n = is.read(chunk)) != -1) {
                    buffer.write(chunk, 0, n);
                }
                return buffer.toByteArray();
            } catch (IOException e) {
                return null;
            }
        }

        private static String readLine(InputStream in) throws IOException {
            ByteArrayOutputStream line = new ByteArrayOutputStream();
            int b;
            while ((b = in.read()) != -1) {
                if (b == '\n') break;
                if (b != '\r') line.write(b);
            }
            if (b == -1 && line.size() == 0) return null;
            return new String(line.toByteArray(), StandardCharsets.UTF_8);
        }

        private static byte[] readFixedBytes(InputStream in, int length) throws IOException {
            if (length <= 0) return new byte[0];
            byte[] data = new byte[length];
            int offset = 0;
            while (offset < length) {
                int read = in.read(data, offset, length - offset);
                if (read == -1) break;
                offset += read;
            }
            if (offset == length) return data;
            byte[] trimmed = new byte[offset];
            System.arraycopy(data, 0, trimmed, 0, offset);
            return trimmed;
        }

        private static void writeResponse(
            OutputStream out,
            int statusCode,
            String statusText,
            String contentType,
            byte[] body
        ) throws IOException {
            String headers = "HTTP/1.1 " + statusCode + " " + statusText + "\r\n"
                + "Content-Type: " + contentType + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: no-store\r\n"
                + "Connection: close\r\n\r\n";
            out.write(headers.getBytes(StandardCharsets.UTF_8));
            if (body.length > 0) {
                out.write(body);
            }
            out.flush();
        }

        private static String guessMimeType(String path) {
            String lower = path.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html")) return "text/html; charset=utf-8";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
            if (lower.endsWith(".css")) return "text/css; charset=utf-8";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json; charset=utf-8";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".ico")) return "image/x-icon";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".woff")) return "font/woff";
            return "application/octet-stream";
        }
    }
}
