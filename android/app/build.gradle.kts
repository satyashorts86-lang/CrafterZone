plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
    namespace = "com.crafterzone.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.crafterzone.app"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }
    signingConfigs { create("release") { storeFile = file("../crafterzone.jks"); storePassword = "crafterzone"; keyAlias = "crafterzone"; keyPassword = "crafterzone" } }
    buildTypes {
        release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName("release") }
        debug { signingConfig = signingConfigs.getByName("release") }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
}
