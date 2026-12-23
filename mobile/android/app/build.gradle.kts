import java.io.File
import java.util.Properties
import org.gradle.api.GradleException

plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
    id("com.google.gms.google-services")
    id("com.google.firebase.appdistribution")
}

// ── Load release signing credentials (key.properties locally, env vars in CI) ──
val keyProperties = Properties()
val keyPropertiesFile = rootProject.file("key.properties")
if (keyPropertiesFile.exists()) {
    keyPropertiesFile.inputStream().use { stream ->
        keyProperties.load(stream)
    }
}

val signingKeyAlias: String =
    keyProperties.getProperty("keyAlias")
        ?: System.getenv("ANDROID_KEY_ALIAS")
        ?: ""
val signingKeyPassword: String =
    keyProperties.getProperty("keyPassword")
        ?: System.getenv("ANDROID_KEY_PASSWORD")
        ?: ""
val signingStorePassword: String =
    keyProperties.getProperty("storePassword")
        ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
        ?: ""
val signingStorePath: String =
    keyProperties.getProperty("storeFile")
        ?: System.getenv("ANDROID_KEYSTORE_PATH")
        ?: ""

val keystoreFile: File? = signingStorePath.takeIf { it.isNotBlank() }?.let { path ->
    val candidate = File(path)
    if (candidate.isAbsolute) candidate else rootProject.file(path)
}

val hasReleaseSigning: Boolean =
    signingKeyAlias.isNotBlank() &&
        signingKeyPassword.isNotBlank() &&
        signingStorePassword.isNotBlank() &&
        keystoreFile != null &&
        keystoreFile.exists()

val allowUnsignedRelease: Boolean = providers.gradleProperty("unsignedRelease")
    .map { it.equals("true", ignoreCase = true) }
    .getOrElse(false)

android {
    namespace = "com.fredrick.kukufiti"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    defaultConfig {
        applicationId = "com.fredrick.kukufiti"
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                keyAlias = signingKeyAlias
                keyPassword = signingKeyPassword
                storeFile = keystoreFile
                storePassword = signingStorePassword
            }
        }
    }

    buildTypes {
        release {
            // Never silently fall back to the debug key for release builds.
            signingConfig = if (hasReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                null
            }

            isMinifyEnabled = false
            isShrinkResources = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            firebaseAppDistribution {
                releaseNotesFile = "release_notes.txt"
                groups = "internal-testers"
            }
        }
        debug {
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

gradle.taskGraph.whenReady {
    val isReleaseBuildTask = allTasks.any { task ->
        task.name.contains("Release", ignoreCase = true) && (
            task.name.startsWith("assemble") ||
                task.name.startsWith("bundle") ||
                task.name.startsWith("package") ||
                task.name.startsWith("validateSigning")
            )
    }

    if (isReleaseBuildTask && !hasReleaseSigning && !allowUnsignedRelease) {
        val missing = mutableListOf<String>()
        if (signingStorePath.isBlank()) {
            missing.add("storeFile / ANDROID_KEYSTORE_PATH")
        } else if (keystoreFile == null || !keystoreFile.exists()) {
            missing.add("keystore file not found at '${keystoreFile?.path ?: signingStorePath}'")
        }
        if (signingStorePassword.isBlank()) missing.add("storePassword / ANDROID_KEYSTORE_PASSWORD")
        if (signingKeyAlias.isBlank()) missing.add("keyAlias / ANDROID_KEY_ALIAS")
        if (signingKeyPassword.isBlank()) missing.add("keyPassword / ANDROID_KEY_PASSWORD")

        throw GradleException(
            "Release build signing is not configured (missing: ${missing.joinToString(", ")}). " +
                "Configure mobile/android/key.properties locally or set ANDROID_KEYSTORE_PATH, " +
                "ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, and ANDROID_KEY_PASSWORD in CI. " +
                "See docs/RELEASING.md. Release builds will never fall back to the debug key."
        )
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
