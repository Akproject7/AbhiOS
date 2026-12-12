package com.abhios.app;
import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.content.ContentValues;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
@CapacitorPlugin(name="AbhiVault")
public class VaultPlugin extends Plugin {
 private static final int MAX=1500000;
 private SQLiteOpenHelper helper;
 @Override public void load(){
  helper=new SQLiteOpenHelper(getContext(),"abhios-encrypted.db",null,1){
   @Override public void onCreate(SQLiteDatabase db){db.execSQL("CREATE TABLE vault (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, envelope TEXT NOT NULL)");}
   @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion){throw new IllegalStateException("Unsupported native migration");}
  };
 }
 private String record(SQLiteDatabase db)throws Exception{
  try(Cursor c=db.rawQuery("SELECT revision,envelope FROM vault WHERE id=1",null)){
   if(!c.moveToFirst())return null;
   return new JSONObject().put("revision",c.getLong(0)).put("envelope",new JSONObject(c.getString(1))).toString();
  }
 }
 @PluginMethod public void readVault(PluginCall call){
  try{String r=record(helper.getReadableDatabase());JSObject out=new JSObject();out.put("record",r==null?JSONObject.NULL:r);call.resolve(out);}catch(Exception ex){call.reject("Native vault read failed. Do not reset storage.");}
 }
 @PluginMethod public void writeVault(PluginCall call){
  String e=call.getString("envelope");Integer expected=call.getInt("expected");
  if(e==null||e.length()>MAX||expected==null||expected<0||expected==Integer.MAX_VALUE){call.reject("Invalid native write");return;}
  try{
   JSONObject env=new JSONObject(e);
   if(!"abhiVault".equals(env.optString("format"))||env.optInt("version")!=1||!env.has("data")){call.reject("Invalid encrypted envelope");return;}
   SQLiteDatabase db=helper.getWritableDatabase();db.beginTransaction();
   try{
    long current=0;
    try(Cursor c=db.rawQuery("SELECT revision FROM vault WHERE id=1",null)){if(c.moveToFirst())current=c.getLong(0);}
    if(current!=expected){call.reject("Vault changed in another session. Lock and unlock to reload.");return;}
    ContentValues v=new ContentValues();v.put("id",1);v.put("revision",expected+1);v.put("envelope",e);
    if(db.insertWithOnConflict("vault",null,v,SQLiteDatabase.CONFLICT_REPLACE)<0)throw new IllegalStateException("Write failed");
    db.setTransactionSuccessful();
   }finally{db.endTransaction();}
   JSObject out=new JSObject();out.put("revision",expected+1);call.resolve(out);
  }catch(Exception ex){call.reject("Native storage write failed. Reload before retrying.");}
 }
 @PluginMethod public void exportVault(PluginCall call){
  String name=call.getString("name");
  if(name==null||!name.matches("AbhiOS-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.abhiVault")||call.getInt("expected")==null){call.reject("Invalid backup request");return;}
  Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("application/octet-stream");intent.putExtra(Intent.EXTRA_TITLE,name);
  startActivityForResult(call,intent,"backupChosen");
 }
 @ActivityCallback private void backupChosen(PluginCall call,ActivityResult result){
  if(call==null)return;
  if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null||result.getData().getData()==null){JSObject out=new JSObject();out.put("saved",false);call.resolve(out);return;}
  try{
   String r=record(helper.getReadableDatabase());if(r==null)throw new IllegalStateException("No vault");
   JSONObject rec=new JSONObject(r);if(rec.getInt("revision")!=call.getInt("expected")){call.reject("Vault changed. Backup was not written.");return;}
   byte[] bytes=rec.getJSONObject("envelope").toString().getBytes(StandardCharsets.UTF_8);
   try(OutputStream stream=getContext().getContentResolver().openOutputStream(result.getData().getData(),"w")){if(stream==null)throw new IllegalStateException("No output stream");stream.write(bytes);stream.flush();}
   JSObject out=new JSObject();out.put("saved",true);call.resolve(out);
  }catch(Exception ex){call.reject("Backup write failed. Selected file may be incomplete; verify before relying on it.");}
 }
}
