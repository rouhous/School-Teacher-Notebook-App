package om.school.notebookwidget;
import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import java.util.*;

/** Local lesson alarms from the shared timetable snapshot.
 *  0.7.2: 4-week lookahead, stored ids so a new snapshot cancels stale alarms,
 *  confirmed-substitute alerts, duty-day morning alerts, a daily re-arm,
 *  and a one-time cleanup of the 0.7.1 alarm id range.
 *  0.7.3: rolling widget-refresh alarm at every period boundary (start and end of each
 *  timetable row) so the "now" highlight rolls on time even for periods the teacher has no slot in. */
public final class LessonAlarmScheduler {
 private LessonAlarmScheduler(){}
 public static final String ACTION_DAILY_REARM="om.school.notebookwidget.DAILY_REARM";
 private static final int LOOKAHEAD_DAYS=28;
 private static final int BASE_ID=200000;      // lesson start/end alerts (0.7.1 used 100000)
 private static final int COVER_BASE=900000;   // substitute alerts
 private static final int DUTY_BASE=950000;    // duty morning alerts
 private static final int DAILY_ID=999999;     // daily re-arm
 private static final int BOUNDARY_ID=980000;   // rolling widget "now" refresh at period boundaries
 public static final String ACTION_WIDGET_BOUNDARY="om.school.notebookwidget.WIDGET_BOUNDARY";
 private static final int MAX_SLOTS=500;

 /** 0.7.4: master switch. When off, no lesson/cover/duty alarm is ever set and no sound plays. */
 /** 0.7.5: two independent switches. Visual = on-screen notification (works offline, alarms are local);
  *  sound = ringtone + vibration + flash. A missing key falls back to the 0.7.4 master switch. */
 public static boolean visualEnabled(Context c){android.content.SharedPreferences p=c.getSharedPreferences("widget",0);return p.getBoolean("visual_enabled",p.getBoolean("alerts_enabled",true));}
 public static boolean soundEnabled(Context c){android.content.SharedPreferences p=c.getSharedPreferences("widget",0);return p.getBoolean("sound_enabled",p.getBoolean("alerts_enabled",true));}
 /** Any alert at all (visual or sound). When false nothing is scheduled. */
 public static boolean alertsEnabled(Context c){return visualEnabled(c)||soundEnabled(c);}
 public static void setVisualEnabled(Context c,boolean on){c.getSharedPreferences("widget",0).edit().putBoolean("visual_enabled",on).putBoolean("sound_enabled",soundEnabled(c)).apply();}
 public static void setSoundEnabled(Context c,boolean on){c.getSharedPreferences("widget",0).edit().putBoolean("sound_enabled",on).putBoolean("visual_enabled",visualEnabled(c)).apply();}
 public static void setAlertsEnabled(Context c,boolean on){c.getSharedPreferences("widget",0).edit().putBoolean("alerts_enabled",on).putBoolean("visual_enabled",on).putBoolean("sound_enabled",on).apply();}

 /** Cancel every scheduled alert (stored ids plus a full sweep of every id range ever used,
  *  so alarms whose ids were lost are removed too), stop the sound service and remove its notification. */
 public static void stopEverything(Context context){
  final Context app=context.getApplicationContext();
  AlarmManager manager=(AlarmManager)app.getSystemService(Context.ALARM_SERVICE);
  if(manager!=null){
   cancelStored(app,manager);
   cancel(app,manager,DAILY_ID);
  }
  LessonAlertService.stopNow(app);
  if(manager==null)return;
  final AlarmManager m=manager;
  new Thread(()->{
   for(int j=0;j<LOOKAHEAD_DAYS+7;j++)for(int k=0;k<MAX_SLOTS;k++){cancel(app,m,BASE_ID+j*2000+k*2);cancel(app,m,BASE_ID+j*2000+k*2+1);}
   for(int i=0;i<DUTY_BASE-COVER_BASE;i++)cancel(app,m,COVER_BASE+i);
   for(int j=0;j<LOOKAHEAD_DAYS+7;j++)cancel(app,m,DUTY_BASE+j);
   for(int j=0;j<7;j++)for(int k=0;k<MAX_SLOTS;k++){cancel(app,m,100000+j*1000+k*2);cancel(app,m,100000+j*1000+k*2+1);}
  }).start();
 }

 public static void schedule(Context context,String snapshot){
  AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
  if(manager==null)return;
  cancelStored(context,manager);
  if(!alertsEnabled(context)){
   // Alerts are switched off: keep only the silent widget refresh at period boundaries.
   cancel(context,manager,DAILY_ID);
   scheduleNextBoundary(context);
   return;
  }
  clearLegacyOnce(context,manager);
  ArrayList<Integer> ids=new ArrayList<>();
  try{
   JSONObject root=new JSONObject(snapshot);
   JSONArray slots=root.optJSONArray("slots");if(slots==null)slots=new JSONArray();
   JSONArray timing=root.optJSONArray("timing");if(timing==null)timing=new JSONArray();
   Calendar now=Calendar.getInstance();
   for(int j=0;j<LOOKAHEAD_DAYS;j++){
    Calendar day=(Calendar)now.clone();day.add(Calendar.DATE,j);
    int weekday=(day.get(Calendar.DAY_OF_WEEK)+6)%7; // Sunday=0, same as the notebook
    for(int k=0;k<slots.length()&&k<MAX_SLOTS;k++){
     JSONObject slot=slots.optJSONObject(k);if(slot==null)continue;
     int w=slot.optInt("weekday",-1),period=slot.optInt("period",-1);
     if(w!=weekday||period<1||period>8)continue;
     JSONObject t=lessonTiming(timing,period);if(t==null)continue;
     int startId=BASE_ID+j*2000+k*2;
     if(enqueue(context,manager,day,startOf(t),5,"بداية الحصة "+period,startId))ids.add(startId);
     if(enqueue(context,manager,day,endOf(t),5,"نهاية الحصة "+period,startId+1))ids.add(startId+1);
    }
   }
   // Confirmed substitute (cover) periods: alert 5 minutes before the period starts.
   JSONArray cover=root.optJSONArray("cover");
   if(cover!=null)for(int i=0;i<cover.length()&&i<40000;i++){
    JSONObject x=cover.optJSONObject(i);if(x==null)continue;
    int period=x.optInt("period",-1);if(period<1||period>8)continue;
    Calendar day=parseDate(x.optString("date",""));if(day==null)continue;
    JSONObject t=lessonTiming(timing,period);if(t==null)continue;
    String where=x.optString("classId","");if(where.isEmpty())where=x.optString("subject","");
    int id=COVER_BASE+i;
    if(enqueue(context,manager,day,startOf(t),5,"حصة احتياط قريباً: الحصة "+period+(where.isEmpty()?"":" — "+where),id))ids.add(id);
   }
   // Duty days: morning alert 30 minutes before assembly (or the first timetable entry).
   JSONArray duty=root.optJSONArray("duty");
   String morning=morningStart(timing);
   if(duty!=null&&morning!=null)for(int j=0;j<LOOKAHEAD_DAYS;j++){
    Calendar day=(Calendar)now.clone();day.add(Calendar.DATE,j);
    int weekday=(day.get(Calendar.DAY_OF_WEEK)+6)%7;
    boolean onDuty=false;for(int d=0;d<duty.length();d++)if(duty.optInt(d,-1)==weekday){onDuty=true;break;}
    if(!onDuty)continue;
    int id=DUTY_BASE+j;
    if(enqueue(context,manager,day,morning,30,"يوم استحقاق: استعد للطابور الصباحي",id))ids.add(id);
   }
  }catch(Exception e){android.util.Log.w("LessonAlarm","Unable to schedule timetable",e);}
  storeIds(context,ids);
  scheduleDailyRearm(context,manager);
  scheduleNextBoundary(context);
 }

 /** Re-arm about 04:35 every day so the lookahead window and new covers stay fresh. */
 public static void scheduleDailyRearm(Context context){
  AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
  if(manager!=null)scheduleDailyRearm(context,manager);
 }
 public static void scheduleDailyRearm(Context context,AlarmManager manager){
  if(!alertsEnabled(context))return;
  try{
   Calendar at=Calendar.getInstance();at.set(Calendar.HOUR_OF_DAY,4);at.set(Calendar.MINUTE,35);at.set(Calendar.SECOND,0);
   if(at.getTimeInMillis()<=System.currentTimeMillis())at.add(Calendar.DATE,1);
   Intent intent=new Intent(context,LessonAlarmReceiver.class).setAction(ACTION_DAILY_REARM);
   PendingIntent pi=PendingIntent.getBroadcast(context,DAILY_ID,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
   manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at.getTimeInMillis(),pi);
  }catch(Exception ignored){}
 }

 /** Re-render both widgets at every period boundary (start and end of every timetable row),
  *  not only the teacher's own slots, so the "now" highlight rolls on time. One rolling alarm:
  *  each fire re-renders and schedules the next boundary. */
 public static void scheduleNextBoundary(Context context){
  AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
  if(manager==null)return;
  try{
   String snapshot=context.getSharedPreferences("widget",0).getString("snapshot","");
   if(snapshot.isEmpty())return;
   JSONArray timing=new JSONObject(snapshot).optJSONArray("timing");
   if(timing==null||timing.length()==0)return;
   long nowMs=System.currentTimeMillis();
   long next=-1;
   for(int day=0;day<2;day++){
    for(int i=0;i<timing.length();i++){
     JSONObject t=timing.optJSONObject(i);if(t==null)continue;
     String[] edges={startOf(t),endOf(t)};
     for(String hhmm:edges){
      Calendar at=parseTime(day,hhmm);if(at==null)continue;
      long ms=at.getTimeInMillis();
      if(ms>nowMs+2000&&(next<0||ms<next))next=ms;
     }
    }
    if(next>=0)break;
   }
   if(next<0)return;
   Intent intent=new Intent(context,LessonAlarmReceiver.class).setAction(ACTION_WIDGET_BOUNDARY);
   PendingIntent pi=PendingIntent.getBroadcast(context,BOUNDARY_ID,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
   if(Build.VERSION.SDK_INT>=31&&!manager.canScheduleExactAlarms())manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,pi);
   else if(Build.VERSION.SDK_INT>=23)manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,pi);
   else manager.setExact(AlarmManager.RTC_WAKEUP,next,pi);
  }catch(Exception e){android.util.Log.w("LessonAlarm","Unable to schedule boundary refresh",e);}
 }
 private static Calendar parseTime(int addDays,String time){
  try{
   String[] x=time.trim().split(":");if(x.length<2)return null;
   int h=Integer.parseInt(x[0]),minute=Integer.parseInt(x[1].replaceAll("[^0-9].*",""));
   if(h>23||minute>59)return null;
   Calendar at=Calendar.getInstance();at.add(Calendar.DATE,addDays);
   at.set(Calendar.HOUR_OF_DAY,h);at.set(Calendar.MINUTE,minute);at.set(Calendar.SECOND,0);at.set(Calendar.MILLISECOND,0);
   return at;
  }catch(Exception e){return null;}
 }
 private static JSONObject lessonTiming(JSONArray timing,int period){
  int lesson=0;
  for(int ti=0;ti<timing.length();ti++){JSONObject x=timing.optJSONObject(ti);if(x==null)continue;
   String kind=x.optString("kind","lesson");if("assembly".equals(kind)||"break".equals(kind))continue;
   if(++lesson==period)return x;}
  return null;
 }
 private static String startOf(JSONObject t){return t.optString("start",t.optString("from",""));}
 private static String endOf(JSONObject t){return t.optString("end",t.optString("to",""));}
 private static String morningStart(JSONArray timing){
  for(int i=0;i<timing.length();i++){JSONObject x=timing.optJSONObject(i);if(x!=null&&"assembly".equals(x.optString("kind","lesson")))return startOf(x);}
  for(int i=0;i<timing.length();i++){JSONObject x=timing.optJSONObject(i);if(x!=null)return startOf(x);}
  return null;
 }
 private static Calendar parseDate(String date){
  try{
   String[] p=date.trim().split("-");if(p.length!=3)return null;
   Calendar c=Calendar.getInstance();
   c.set(Integer.parseInt(p[0]),Integer.parseInt(p[1])-1,Integer.parseInt(p[2]),0,0,0);
   return c;
  }catch(Exception e){return null;}
 }
 private static boolean enqueue(Context c,AlarmManager m,Calendar date,String time,int before,String title,int id){
  try{
   String[] x=time.trim().split(":");if(x.length<2)return false;
   int h=Integer.parseInt(x[0]),minute=Integer.parseInt(x[1].replaceAll("[^0-9].*",""));
   if(h>23||minute>59)return false;
   Calendar at=(Calendar)date.clone();at.set(Calendar.HOUR_OF_DAY,h);at.set(Calendar.MINUTE,minute);at.set(Calendar.SECOND,0);at.add(Calendar.MINUTE,-before);
   if(at.getTimeInMillis()<=System.currentTimeMillis())return false;
   Intent intent=new Intent(c,LessonAlarmReceiver.class).putExtra("title",title);
   PendingIntent pi=PendingIntent.getBroadcast(c,id,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
   if(Build.VERSION.SDK_INT>=31&&!m.canScheduleExactAlarms())m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at.getTimeInMillis(),pi);
   else if(Build.VERSION.SDK_INT>=23)m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at.getTimeInMillis(),pi);
   else m.setExact(AlarmManager.RTC_WAKEUP,at.getTimeInMillis(),pi);
   return true;
  }catch(Exception e){return false;}
 }
 private static void cancelStored(Context c,AlarmManager m){
  try{
   String raw=c.getSharedPreferences("widget",0).getString("alarm_ids","");
   if(!raw.isEmpty()){
    JSONArray arr=new JSONArray(raw);
    for(int i=0;i<arr.length();i++)cancel(c,m,arr.optInt(i,-1));
   }
   c.getSharedPreferences("widget",0).edit().remove("alarm_ids").apply();
  }catch(Exception ignored){}
 }
 private static void storeIds(Context c,ArrayList<Integer> ids){
  try{
   JSONArray arr=new JSONArray();for(int id:ids)arr.put(id);
   c.getSharedPreferences("widget",0).edit().putString("alarm_ids",arr.toString()).apply();
  }catch(Exception ignored){}
 }
 private static void cancel(Context c,AlarmManager m,int id){
  if(id<0)return;
  try{
   PendingIntent pi=PendingIntent.getBroadcast(c,id,new Intent(c,LessonAlarmReceiver.class),PendingIntent.FLAG_NO_CREATE|PendingIntent.FLAG_IMMUTABLE);
   if(pi!=null){m.cancel(pi);pi.cancel();}
  }catch(Exception ignored){}
 }
 /** One-time cleanup of alarms set by 0.7.1, whose ids were never stored. Runs off the
  *  calling thread; the 0.7.2 id range starts at 200000 so it cannot cancel new alarms. */
 private static void clearLegacyOnce(final Context c,final AlarmManager m){
  android.content.SharedPreferences p=c.getSharedPreferences("widget",0);
  if(p.getBoolean("legacy_alarms_cleared",false))return;
  p.edit().putBoolean("legacy_alarms_cleared",true).apply();
  final Context app=c.getApplicationContext();
  new Thread(()->{for(int j=0;j<7;j++)for(int k=0;k<MAX_SLOTS;k++){cancel(app,m,100000+j*1000+k*2);cancel(app,m,100000+j*1000+k*2+1);}}).start();
 }
}
