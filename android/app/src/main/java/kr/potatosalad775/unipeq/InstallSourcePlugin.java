package kr.potatosalad775.unipeq;

import android.content.pm.PackageManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Which app installed this one, so a copy that an app store keeps up to date doesn't also ask
 * GitHub for releases. Only reports the package; what counts as a store is decided in
 * src/lib/platform/install-source.ts, with the typings.
 */
@CapacitorPlugin(name = "InstallSource")
public class InstallSourcePlugin extends Plugin {

    /** `installer`: the installing app's package, or null (adb, or the system doesn't say). */
    @PluginMethod
    public void get(PluginCall call) {
        JSObject result = new JSObject();
        result.put("installer", installer());
        call.resolve(result);
    }

    @SuppressWarnings("deprecation")
    private String installer() {
        PackageManager packages = getContext().getPackageManager();
        String name = getContext().getPackageName();
        try {
            if (Build.VERSION.SDK_INT >= 30) return packages.getInstallSourceInfo(name).getInstallingPackageName();
            return packages.getInstallerPackageName(name);
        } catch (PackageManager.NameNotFoundException | IllegalArgumentException e) {
            return null;
        }
    }
}
