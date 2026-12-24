# Keep kotlinx.serialization generated serializers
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.SerializationKt
-keep,includedescriptorclasses class com.habiting.app.**$$serializer { *; }
-keepclassmembers class com.habiting.app.** {
    *** Companion;
}
-keepclasseswithmembers class com.habiting.app.** {
    kotlinx.serialization.KSerializer serializer(...);
}
