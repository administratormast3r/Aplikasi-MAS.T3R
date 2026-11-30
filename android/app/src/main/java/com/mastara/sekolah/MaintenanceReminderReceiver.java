package com.mastara.sekolah;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

public class MaintenanceReminderReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "mastara_maintenance";
    public static final String PREFS_NAME = "mastara_notif_prefs";
    public static final String KEY_ENABLED = "notif_enabled";
    public static final String KEY_DUE_COUNT = "due_count";
    public static final String KEY_SUMMARY_BODY = "summary_body";

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_ENABLED, false);
        int dueCount = prefs.getInt(KEY_DUE_COUNT, 0);
        if (!enabled || dueCount <= 0) {
            return;
        }

        String summaryBody = prefs.getString(
            KEY_SUMMARY_BODY,
            "Ada " + dueCount + " barang inventaris yang perlu segera dilakukan perawatan."
        );
        postNotification(context, "MAS Tara: Pengingat Perawatan Rutin", summaryBody, 2001);
    }

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Pengingat Perawatan MAS Tara",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Notifikasi jadwal perawatan rutin barang inventaris sekolah.");
                manager.createNotificationChannel(channel);
            }
        }
    }

    public static boolean hasPermission(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED;
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    public static boolean postNotification(Context context, String title, String body, int id) {
        if (!hasPermission(context)) {
            return false;
        }
        ensureChannel(context);

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent);

        try {
            NotificationManagerCompat.from(context).notify(id, builder.build());
            return true;
        } catch (SecurityException e) {
            return false;
        }
    }
}
