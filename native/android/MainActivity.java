package com.abhios.app;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState){
  registerPlugin(VaultPlugin.class);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  super.onCreate(savedInstanceState);
 }
}
