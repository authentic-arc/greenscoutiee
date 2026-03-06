#!/bin/sh
# Run GreenCharge Scout backend from project root.
# Uses Java 17 from Homebrew if available (required for Spring Boot 3).
cd "$(dirname "$0")/backend" || exit 1

# Prefer Homebrew OpenJDK 17 so Maven uses it (your system may default to Java 11)
if [ -d "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" ]; then
  export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
elif [ -d "/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" ]; then
  export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
fi
[ -n "$JAVA_HOME" ] && export PATH="$JAVA_HOME/bin:$PATH"

chmod +x mvnw 2>/dev/null
./mvnw spring-boot:run
