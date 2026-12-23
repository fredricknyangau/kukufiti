# Releasing KukuFiti Android Pilot APKs

KukuFiti is currently distributed to pilot farmers as a signed Android APK via **GitHub Releases** (not the Google Play Store). Every published release attaches fixed-name assets (`kukufiti.apk` and `kukufiti.apk.sha256`), so the stable download URL always points to the latest pilot build:

- **APK:** `https://github.com/fredricknyangau/kukufiti/releases/latest/download/kukufiti.apk`
- **Checksum:** `https://github.com/fredricknyangau/kukufiti/releases/latest/download/kukufiti.apk.sha256`

---

## 1. One-Time Keystore Generation (Ubuntu)

> **CRITICAL BACKUP WARNING:**
> **Back up the `.jks` keystore file AND all passwords/alias in at least TWO separate, secure locations** (for example, an encrypted password manager plus an offline encrypted USB/cloud backup).
>
> **If you lose the signing key, Android will refuse in-place updates on every device that already installed KukuFiti.** Farmers would have to uninstall the app (wiping local offline data) and reinstall from scratch. There is no way to recover a lost sideloading keystore.

Never commit `*.jks`, `*.keystore`, or `key.properties` to git (all three are ignored in `.gitignore`).

Install OpenJDK 17 if `keytool` is not yet available:
```bash
sudo apt-get update && sudo apt-get install -y openjdk-17-jdk-headless
```

Generate the release keystore outside the repository directory (e.g. `~/kukufiti-signing/`):
```bash
mkdir -p ~/kukufiti-signing
chmod 700 ~/kukufiti-signing

keytool -genkeypair -v \
  -keystore ~/kukufiti-signing/kukufiti-release.jks \
  -storetype PKCS12 \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10000 \
  -alias kukufiti-release \
  -dname "CN=KukuFiti, O=KukuFiti, C=KE"
```

Record the SHA-256 certificate fingerprint for your backup notes and verification logs:
```bash
keytool -list -v \
  -keystore ~/kukufiti-signing/kukufiti-release.jks \
  -alias kukufiti-release | grep -E "SHA256:|SHA1:"
```

Base64-encode the keystore (single line, no wrapping) for GitHub Actions:
```bash
base64 -w 0 ~/kukufiti-signing/kukufiti-release.jks > ~/kukufiti-signing/keystore.b64
# Copy the contents of keystore.b64 into the GitHub secret, then delete keystore.b64:
rm -f ~/kukufiti-signing/keystore.b64
```

### Optional: Local signed release builds (`mobile/android/key.properties`)
Create `mobile/android/key.properties` (gitignored) with:
```properties
storeFile=/home/<your-user>/kukufiti-signing/kukufiti-release.jks
storePassword=<your-keystore-password>
keyAlias=kukufiti-release
keyPassword=<your-key-password>
```
A release build without `key.properties` (or CI env vars) will **fail loudly** and will never silently sign with the debug key.

---

## 2. GitHub Repository Secrets

In GitHub, go to **Settings → Secrets and variables → Actions → New repository secret** and add these **4 secrets**:

| Secret name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Single-line base64 string from `base64 -w 0 kukufiti-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password (`storePassword`) |
| `ANDROID_KEY_ALIAS` | Key alias (e.g. `kukufiti-release`) |
| `ANDROID_KEY_PASSWORD` | Key password (`keyPassword`; same as keystore password for PKCS12) |

---

## 3. How to Cut a Release

`mobile/pubspec.yaml` is the **single source of truth** for the app version. Tags must follow `vMAJOR.MINOR.PATCH` and match the `MAJOR.MINOR.PATCH` portion of `mobile/pubspec.yaml` (the workflow fails if they differ).

1. Ensure `main` is green and up to date:
   ```bash
   git checkout main && git pull origin main
   ```
2. Update `version:` in `mobile/pubspec.yaml` (always increment the `+<build>` number so Android treats it as an upgrade):
   ```yaml
   version: 0.1.2+3
   ```
3. Commit and push the version bump to `main`:
   ```bash
   git add mobile/pubspec.yaml
   git commit -m "chore(mobile): bump version to 0.1.2+3"
   git push origin main
   ```
4. Create and push the matching annotated git tag:
   ```bash
   git tag -a v0.1.2 -m "KukuFiti v0.1.2 (pilot build)"
   git push origin v0.1.2
   ```
5. Watch the **Release Android APK** GitHub Actions workflow (`.github/workflows/release-apk.yml`):
   - Runs `flutter pub get`, `flutter analyze`, and `flutter test`
   - Decodes the keystore into `$RUNNER_TEMP`, builds a signed release APK against production (`API_BASE_URL=https://kukufiti-backend.onrender.com/api/v1`)
   - Verifies the signature with `apksigner` and prints the signing certificate SHA-256
   - Publishes a non-prerelease GitHub Release titled `KukuFiti vX.Y.Z (pilot build)` with `kukufiti.apk` and `kukufiti.apk.sha256`
   - Deletes the keystore from `$RUNNER_TEMP`
6. Verify the stable URL serves the new build and its checksum matches the workflow log:
   ```bash
   curl -fsSLI https://github.com/fredricknyangau/kukufiti/releases/latest/download/kukufiti.apk | head -n 5
   ```

---

## 4. Rollback Procedure

If a published pilot APK has a critical bug:

1. **Delete the broken GitHub Release** (via the GitHub Releases UI or `gh release delete vX.Y.Z --yes`). GitHub's `/releases/latest/download/kukufiti.apk` immediately falls back to the previous published release.
2. **Delete the remote and local git tag:**
   ```bash
   git push --delete origin vX.Y.Z
   git tag -d vX.Y.Z
   ```
3. **Never reuse a deleted tag.** Always fix the issue on `main`, bump `mobile/pubspec.yaml` to the next patch version and higher build number (e.g. `0.1.3+4`), and tag the new version (`v0.1.3`).

---

## 5. Android Developer Verification (Action Required Before January 2027)

> **Status: NOT DONE** — KukuFiti has **not** yet been registered in the Android Developer Console.

- **Policy timeline:** Google is expanding Android developer verification requirements to **sideloaded apps globally starting in January 2027**. Unverified packages may be blocked from installing on certified Android devices once enforcement rolls out.
- **Stable identity requirements:** Both the Android package name (`com.fredrick.kukufiti`) and the release signing key (SHA-256 certificate fingerprint) **must remain stable** from the very first pilot release onward — changing either breaks upgrade continuity and developer verification mapping.
- **Owner action required:** The repository owner must register the developer account and app package (`com.fredrick.kukufiti`) in the **Android Developer Console**, linking the release signing certificate fingerprint created in Section 1.
- **Account tier check:** Before completing registration, check whether Google's **limited-distribution account** option fits KukuFiti's pilot-scale sideloaded distribution (smaller device/user cap with reduced overhead compared to a full Play Store commercial account) before scaling publicly.
