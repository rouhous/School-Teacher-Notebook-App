package om.school.notebookwidget;
import com.rouhous.schoolnotebook.R;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import org.json.*;
import java.io.*;
import java.net.*;

/** Every ~30 min: reads two small PUBLIC files from the site (widget-config.json and addons/widget/latest.json) (no teacher data, no login):
 *  widget-config.json (which shortcuts to show) and update.json (newest APK). A newer APK only posts a notification;
 *  the teacher taps it, downloads, and confirms the install. Nothing is installed silently. */
public class WidgetUpdateJob extends JobService {
 static final String BASE="https://rouhous.github.io/School-Teacher-Notebook-App/android-widget/";
 static final int JOB_ID=4107;
 static void schedule(Context c){
  try{
   JobScheduler js=(JobScheduler)c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
   if(js==null)return;
   for(JobInfo j:js.getAllPendingJobs())if(j.getId()==JOB_ID)return;
   js.schedule(new JobInfo.Builder(JOB_ID,new ComponentName(c,WidgetUpdateJob.class))
    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(30*60*1000L).build());
  }catch(Exception ignored){}
 }
 private static String get(String name)throws Exception{return getUrl(BASE+name);}
 private static String getUrl(String address)throws Exception{
  HttpURLConnection h=(HttpURLConnection)new URL(address).openConnection();
  h.setConnectTimeout(10000);h.setReadTimeout(10000);
  try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] b=new byte[4096];int n,total=0;
   while((n=in.read(b))>0){total+=n;if(total>50000)throw new IOException("too large");out.write(b,0,n);}
   return out.toString("UTF-8");
  }finally{h.disconnect();}
 }
 @Override public boolean onStartJob(JobParameters p){
  final Context c=getApplicationContext();
  new Thread(()->{
   try{
    SharedPreferences sp=c.getSharedPreferences("widget",0);
    try{
     JSONObject cfg=new JSONObject(get("widget-config.json"));
     if(!cfg.toString().equals(sp.getString("config",""))){
      sp.edit().putString("config",cfg.toString()).apply();
      ScheduleWidget.refresh(c);WeeklyScheduleWidget.refresh(c);
     }
    }catch(Exception ignored){}
    try{checkUpdate(c,sp,new JSONObject(getUrl("https://rouhous.github.io/School-Teacher-Notebook-App/addons/widget/latest.json")));}catch(Exception ignored){}
   }finally{jobFinished(p,false);}
  }).start();
  return true;
 }
 @Override public boolean onStopJob(JobParameters p){return true;}
 private static void checkUpdate(Context c,SharedPreferences sp,JSONObject u)throws Exception{
  int remote=u.getInt("versionCode");
  String url=u.optString("apkUrl","");
  Uri uri=Uri.parse(url);
  if(uri.getScheme()==null)uri=Uri.parse("https://rouhous.github.io/School-Teacher-Notebook-App/addons/widget/").buildUpon().appendEncodedPath(url).build();
  // Only follow download links on the notebook's own site (addons folder).
  boolean ok="https".equals(uri.getScheme())&&"rouhous.github.io".equals(uri.getHost())&&uri.getPath()!=null&&uri.getPath().startsWith("/School-Teacher-Notebook-App/addons/");
  int local=c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionCode;
  if(!ok||remote<=local||sp.getInt("notifiedVersion",0)>=remote)return;
  if(!LessonAlarmScheduler.visualEnabled(c))return; // visual alerts off: no notifications at all
  NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
  if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("widget-update","تحديث الويدجيت",NotificationManager.IMPORTANCE_DEFAULT));
  Intent in=new Intent(Intent.ACTION_VIEW,uri);in.addCategory(Intent.CATEGORY_BROWSABLE);
  PendingIntent pi=PendingIntent.getActivity(c,4108,in,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  String note=u.optString("notes","");
  nm.notify(4107,new Notification.Builder(c,"widget-update").setSmallIcon(android.R.drawable.stat_sys_download_done)
   .setContentTitle("تحديث جديد لويدجت دفتر المعلم").setContentText(note.isEmpty()?"اضغط للتنزيل ثم اختر تثبيت":note)
   .setContentIntent(pi).setAutoCancel(true).build());
  sp.edit().putInt("notifiedVersion",remote).apply();
 }
}
