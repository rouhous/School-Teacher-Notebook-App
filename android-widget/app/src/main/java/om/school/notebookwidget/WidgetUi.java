package om.school.notebookwidget;
import android.content.Context;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.*;
import java.time.*;
import java.util.*;

final class WidgetUi {
 static final String URL="https://rouhous.github.io/School-Teacher-Notebook-App/school-edition/school-notebook.html";
 /** Prefer the installed PWA (Chrome/Samsung WebAPK, package org.chromium.webapk.*) whose scope covers this URL; otherwise let Android open the default browser. */
 static Intent viewIntent(Context c,String url){
  Intent in=new Intent(Intent.ACTION_VIEW,Uri.parse(url));in.addCategory(Intent.CATEGORY_BROWSABLE);
  try{
   List<android.content.pm.ResolveInfo> list=c.getPackageManager().queryIntentActivities(in,0);
   for(android.content.pm.ResolveInfo r:list){
    String pkg=r.activityInfo==null?null:r.activityInfo.packageName;
    if(pkg!=null&&pkg.startsWith("org.chromium.webapk")){in.setPackage(pkg);break;}
   }
  }catch(Exception ignored){}
  return in;
 }
 static int ver(Context c){try{return c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionCode;}catch(Exception e){return 0;}}
 static int id(Context c,String name){return c.getResources().getIdentifier(name,"id",c.getPackageName());}
 static void text(Context c,RemoteViews v,String id,String txt){v.setTextViewText(id(c,id),txt);}
 static JSONObject snapshot(Context c){try{return new JSONObject(c.getSharedPreferences("widget",0).getString("snapshot","{}"));}catch(Exception e){return new JSONObject();}}
 static JSONArray array(JSONObject o,String key){JSONArray a=o.optJSONArray(key);return a==null?new JSONArray():a;}
 static int weekday(){return LocalDate.now().getDayOfWeek().getValue()%7;}
 static String clock(String start,String end){return "\u2066"+start+" – "+end+"\u2069";}
 static boolean active(String start,String end){try{LocalTime n=LocalTime.now();return !n.isBefore(LocalTime.parse(start))&&n.isBefore(LocalTime.parse(end));}catch(Exception e){return false;}}
 static String slot(JSONObject data,int day,int period){
  JSONArray a=array(data,"slots");StringJoiner join=new StringJoiner("، ");
  for(int i=0;i<a.length();i++){JSONObject x=a.optJSONObject(i);if(x==null||x.optInt("weekday")!=day||x.optInt("period")!=period)continue;
   String cls=x.optString("className",x.optString("classId",""));if(!cls.isEmpty())join.add(cls);
   else if(!x.optString("dutyPriority","").isEmpty())join.add("احتياط "+x.optString("dutyPriority"));
  }
  if(day==weekday())for(int i=0;i<array(data,"cover").length();i++){JSONObject x=array(data,"cover").optJSONObject(i);
   if(x!=null&&LocalDate.now().toString().equals(x.optString("date"))&&period==x.optInt("period")&&"confirmed".equals(x.optString("status","confirmed")))join.add("احتياط "+x.optString("classId",""));}
  String s=join.toString();return s.isEmpty()?"—":s;
 }
 static boolean dutyToday(JSONObject data){JSONArray d=array(data,"duty");for(int i=0;i<d.length();i++)if(d.optInt(i,-1)==weekday())return true;return false;}
 static String todayNotes(JSONObject data){
  StringJoiner j=new StringJoiner("\n");
  if(dutyToday(data))j.add("📣 أنت مناوب اليوم");
  JSONArray a=array(data,"cover");String today=LocalDate.now().toString();
  for(int i=0;i<a.length();i++){JSONObject x=a.optJSONObject(i);
   if(x!=null&&today.equals(x.optString("date"))&&"confirmed".equals(x.optString("status","confirmed")))j.add("لديك حصة احتياط: الحصة "+x.optInt("period")+"، الصف "+x.optString("classId",""));}
  return j.toString();
 }
 static int[] kinds(JSONObject data){JSONArray timing=array(data,"timing");int[] a=new int[Math.min(10,timing.length())];for(int i=0;i<a.length;i++){String k=timing.optJSONObject(i)==null?"":timing.optJSONObject(i).optString("kind");a[i]="assembly".equals(k)?-1:("break".equals(k)?0:1);}return a;}
 static void shortcuts(Context ctx,RemoteViews v){String[] keys={"home","attendance","grades","now","reports"};String[] dest={"home","att","grades","live","reports"};JSONArray allowed=null;try{allowed=new JSONObject(ctx.getSharedPreferences("widget",0).getString("config","{}")).optJSONArray("shortcuts");}catch(Exception e){}
 for(int i=0;i<keys.length;i++){
  boolean show=!keys[i].equals("grades");
  if(allowed!=null){show=false;for(int k=0;k<allowed.length();k++)if(keys[i].equals(allowed.optString(k)))show=true;}
  v.setViewVisibility(id(ctx,"action_"+keys[i]),show?android.view.View.VISIBLE:android.view.View.GONE);
  Intent in=viewIntent(ctx,URL+"?wv="+ver(ctx)+"#widget-"+dest[i]);
  PendingIntent pi=PendingIntent.getActivity(ctx,500+i,in,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);v.setOnClickPendingIntent(id(ctx,"action_"+keys[i]),pi);
 }}
 static void open(Context c,RemoteViews v,String key,int req){Intent in=viewIntent(c,URL+"?wv="+ver(c)+"#widget-home");PendingIntent p=PendingIntent.getActivity(c,req,in,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);v.setOnClickPendingIntent(id(c,key),p);}
 private WidgetUi(){}
}
