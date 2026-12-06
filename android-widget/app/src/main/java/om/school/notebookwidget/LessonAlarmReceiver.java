package om.school.notebookwidget;
import android.content.*;
import android.os.Build;
public class LessonAlarmReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context context,Intent intent){
  String action=intent==null?null:intent.getAction();
  if(Intent.ACTION_BOOT_COMPLETED.equals(action)||LessonAlarmScheduler.ACTION_DAILY_REARM.equals(action)){
   // Reboot or daily re-arm: rebuild every alarm from the stored snapshot.
   final PendingResult pending=goAsync();
   final Context app=context.getApplicationContext();
   new Thread(()->{try{
    String snapshot=app.getSharedPreferences("widget",0).getString("snapshot","");
    if(!snapshot.isEmpty()){
     LessonAlarmScheduler.schedule(app,snapshot);
     ScheduleWidget.refresh(app);
     WeeklyScheduleWidget.refresh(app);
    }else{
     LessonAlarmScheduler.scheduleDailyRearm(app);
    }
    WidgetUpdateJob.schedule(app);
   }catch(Exception ignored){}finally{pending.finish();}}).start();
   return;
  }
  if(LessonAlarmScheduler.ACTION_WIDGET_BOUNDARY.equals(action)){
   // A period boundary arrived: roll the "now" highlight, then schedule the next boundary.
   ScheduleWidget.refresh(context);
   WeeklyScheduleWidget.refresh(context);
   LessonAlarmScheduler.scheduleNextBoundary(context);
   return;
  }
  // Update highlighted timetable rows whenever a lesson alarm arrives.
  ScheduleWidget.refresh(context);
  WeeklyScheduleWidget.refresh(context);
  // Alerts switched off: a stray alarm must never make a sound.
  if(!LessonAlarmScheduler.alertsEnabled(context)){LessonAlarmScheduler.stopEverything(context);return;}
  Intent service=new Intent(context,LessonAlertService.class);
  service.putExtra("title",intent==null?"تنبيه الحصة":intent.getStringExtra("title"));
  try{
   if(Build.VERSION.SDK_INT>=26)context.startForegroundService(service);
   else context.startService(service);
  }catch(Exception e){android.util.Log.e("LessonAlarm","Unable to launch alert service",e);}
 }
}
