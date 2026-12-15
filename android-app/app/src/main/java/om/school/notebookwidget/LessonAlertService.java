package om.school.notebookwidget;
import com.rouhous.schoolnotebook.R;
import com.rouhous.schoolnotebook.MainActivity;
import android.app.*;
import android.content.*;
import android.hardware.camera2.*;
import android.media.*;
import android.os.*;
public class LessonAlertService extends Service {
 public static final String CHANNEL="teacher_alerts_20s";
 private final Handler handler=new Handler(Looper.getMainLooper());
 private Ringtone tone;
 private Vibrator vibrator;
 private CameraManager cameras;
 private String torchId;
 private boolean torchOn=false;
 private final Runnable stop=()->stopSelf();
 private final Runnable blink=new Runnable(){
  @Override public void run(){
   try{if(cameras!=null&&torchId!=null){torchOn=!torchOn;cameras.setTorchMode(torchId,torchOn);}}catch(Exception ignored){}
   handler.postDelayed(this,650);
  }
 };
 @Override public void onCreate(){
  super.onCreate();
  NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
  NotificationChannel channel=new NotificationChannel(CHANNEL,"تنبيه صوتي للحصص (20 ثانية)",NotificationManager.IMPORTANCE_HIGH);
  channel.enableVibration(true);
  channel.setVibrationPattern(new long[]{0,500,300,500,300,500});
  nm.createNotificationChannel(channel);
 }
 public static final String CHANNEL_VISUAL="teacher_visual_silent";
 public static final String CHANNEL_SOUND_ONLY="teacher_sound_only";
 /** Routes one alert by the two switches. Sound on: run the sound service (its notification shows only if visual is on).
  *  Sound off, visual on: a silent heads-up notification, no service, no ringtone, no vibration, no flash.
  *  Works offline: nothing here uses the network. */
 public static void deliver(Context c,String title){
  boolean sound=LessonAlarmScheduler.soundEnabled(c),visual=LessonAlarmScheduler.visualEnabled(c);
  if(title==null||title.isEmpty())title="تنبيه الحصة";
  if(sound){
   Intent service=new Intent(c,LessonAlertService.class).putExtra("title",title);
   try{if(Build.VERSION.SDK_INT>=26)c.startForegroundService(service);else c.startService(service);}
   catch(Exception e){android.util.Log.e("LessonAlert","Unable to launch alert service",e);}
  }else if(visual){
   try{
    NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
    NotificationChannel ch=new NotificationChannel(CHANNEL_VISUAL,"إشعار مرئي للحصص (بدون صوت)",NotificationManager.IMPORTANCE_HIGH);
    ch.setSound(null,null);ch.enableVibration(false);
    nm.createNotificationChannel(ch);
    PendingIntent open=PendingIntent.getActivity(c,2002,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    nm.notify(2100+(int)((System.currentTimeMillis()/1000)%800),new Notification.Builder(c,CHANNEL_VISUAL)
     .setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(title).setContentIntent(open)
     .setAutoCancel(true).setTimeoutAfter(15*60*1000L).setCategory(Notification.CATEGORY_REMINDER).build());
   }catch(Exception e){android.util.Log.e("LessonAlert","Unable to post visual notification",e);}
  }
 }
 /** Hard stop from anywhere: tells a running service to stop, stops it, removes its notification. */
 public static void stopNow(Context c){
  try{c.startService(new Intent(c,LessonAlertService.class).setAction("STOP"));}catch(Exception ignored){}
  try{c.stopService(new Intent(c,LessonAlertService.class));}catch(Exception ignored){}
  try{((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(2003);}catch(Exception ignored){}
 }
 private void releaseAlerts(){
  handler.removeCallbacksAndMessages(null);
  try{if(tone!=null){tone.stop();tone=null;}}catch(Exception ignored){}
  try{if(vibrator!=null)vibrator.cancel();}catch(Exception ignored){}
  try{if(cameras!=null&&torchId!=null)cameras.setTorchMode(torchId,false);}catch(Exception ignored){}
  torchOn=false;torchId=null;
 }
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent!=null&&"STOP".equals(intent.getAction())){
   releaseAlerts();
   try{stopForeground(true);}catch(Exception ignored){}
   stopSelf();return START_NOT_STICKY;
  }
  // Only the in-app test may ring while alerts are off.
  if(!LessonAlarmScheduler.soundEnabled(this)){
   // Android requires startForeground after startForegroundService, then we stop at once, silently.
   try{
    Notification quiet=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("التنبيهات متوقفة").build();
    startForeground(2003,quiet);stopForeground(true);
   }catch(Exception ignored){}
   stopSelf();return START_NOT_STICKY;
  }
  // A second alert arriving while one is ringing used to orphan the first looping ringtone (it was never stopped).
  releaseAlerts();
  String title=intent==null?"تنبيه الحصة":intent.getStringExtra("title");
  if(title==null||title.isEmpty())title="تنبيه الحصة";
  Intent stopIntent=new Intent(this,LessonAlertService.class).setAction("STOP");
  PendingIntent stopPi=PendingIntent.getService(this,2001,stopIntent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  PendingIntent openPi=PendingIntent.getActivity(this,2002,new Intent(this,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  boolean visual=LessonAlarmScheduler.visualEnabled(this);
  if(!visual){
   // Visual switch off: Android still needs a notification for the sound service; keep it minimal and silent.
   NotificationManager nm2=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
   NotificationChannel low=new NotificationChannel(CHANNEL_SOUND_ONLY,"تنبيه صوتي فقط",NotificationManager.IMPORTANCE_MIN);
   low.setSound(null,null);nm2.createNotificationChannel(low);
  }
  Notification n=new Notification.Builder(this,visual?CHANNEL:CHANNEL_SOUND_ONLY).setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
   .setContentTitle(title).setContentText("التنبيه يعمل لمدة 20 ثانية").setContentIntent(openPi)
   .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_pause,"إيقاف التنبيه",stopPi).build())
   .setOngoing(true).setCategory(Notification.CATEGORY_ALARM).build();
  if(Build.VERSION.SDK_INT>=29)startForeground(2003,n,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
  else startForeground(2003,n);
  try{
   android.net.Uri uri=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
   if(uri==null)uri=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
   tone=RingtoneManager.getRingtone(this,uri);
   if(tone!=null){if(Build.VERSION.SDK_INT>=28)tone.setLooping(true);tone.play();}
  }catch(Exception ignored){}
  try{
   vibrator=(Vibrator)getSystemService(VIBRATOR_SERVICE);
   if(vibrator!=null&&vibrator.hasVibrator())vibrator.vibrate(VibrationEffect.createWaveform(new long[]{0,500,300,500,300,500},0));
  }catch(Exception ignored){}
  // Camera flash is optional and only enabled if the user granted CAMERA permission.
  if(checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED){
   try{
    cameras=(CameraManager)getSystemService(CAMERA_SERVICE);
    for(String id:cameras.getCameraIdList()){
     android.hardware.camera2.CameraCharacteristics cc=cameras.getCameraCharacteristics(id);
     if(Boolean.TRUE.equals(cc.get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE))){torchId=id;break;}
    }
    if(torchId!=null)handler.post(blink);
   }catch(Exception ignored){}
  }
  handler.removeCallbacks(stop);handler.postDelayed(stop,20000);
  return START_NOT_STICKY;
 }
 @Override public void onTaskRemoved(Intent rootIntent){super.onTaskRemoved(rootIntent);}
 @Override public void onDestroy(){
  releaseAlerts();
  super.onDestroy();
 }
 @Override public IBinder onBind(Intent i){return null;}
}
