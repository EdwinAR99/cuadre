package co.cuadre.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Verifica un APK descargado y abre el instalador de Android. Lo usa src/services/updates.js.
 * Capacitor ejecuta los métodos fuera del hilo principal, así que pueden leer el archivo directamente.
 */
@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {

    /** Única carpeta de la caché desde la que se instala; la misma DIR de updates.js. */
    private static final String DIR = "actualizaciones";

    @PluginMethod
    public void verify(PluginCall call) {
        try {
            resolveOk(call, matchesOrDelete(call));
        } catch (Exception e) {
            call.reject("No se pudo verificar el archivo", e);
        }
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        resolveGranted(call);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (isAllowed()) {
            resolveGranted(call);
            return;
        }
        Uri app = Uri.parse("package:" + getContext().getPackageName());
        try {
            startActivityForResult(call, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, app), "permissionResult");
        } catch (Exception e) {
            call.reject("No se pudo abrir el ajuste", e);
        }
    }

    @ActivityCallback
    private void permissionResult(PluginCall call, ActivityResult result) {
        if (call != null) resolveGranted(call); // el resultado de esa pantalla no dice nada: se consulta el permiso
    }

    @PluginMethod
    public void install(PluginCall call) {
        try {
            if (!isAllowed()) {
                call.reject("Falta el permiso para instalar");
                return;
            }
            boolean ok = matchesOrDelete(call);
            if (ok) {
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apkFile(call));
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(intent);
            }
            resolveOk(call, ok);
        } catch (Exception e) {
            call.reject("No se pudo abrir el instalador", e);
        }
    }

    /** Antes de Android 8 el ajuste es global y lo gestiona el propio instalador. */
    private boolean isAllowed() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void resolveGranted(PluginCall call) {
        call.resolve(new JSObject().put("granted", isAllowed()));
    }

    private void resolveOk(PluginCall call, boolean ok) {
        call.resolve(new JSObject().put("ok", ok));
    }

    /** Archivo de `path` (ruta o file://), solo si está directamente en la carpeta de actualizaciones. */
    private File apkFile(PluginCall call) throws IOException {
        String path = call.getString("path", "");
        File file = new File(path.startsWith("file:") ? String.valueOf(Uri.parse(path).getPath()) : path).getCanonicalFile();
        File dir = new File(getContext().getCacheDir(), DIR).getCanonicalFile();
        if (!dir.equals(file.getParentFile())) throw new IOException("Ruta no permitida");
        return file;
    }

    /** Compara la huella SHA-256 del archivo con `sha256`; si no coincide, lo borra. */
    private boolean matchesOrDelete(PluginCall call) throws IOException, NoSuchAlgorithmException {
        File file = apkFile(call);
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            for (int n; (n = in.read(buffer)) > 0; ) digest.update(buffer, 0, n);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(String.format("%02x", b));
        boolean ok = hex.toString().equalsIgnoreCase(call.getString("sha256", ""));
        if (!ok) file.delete();
        return ok;
    }
}
