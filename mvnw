#!/usr/bin/env sh
# Apache Maven Wrapper (script-only) for Unix / GitHub Actions
set -e

MAVEN_VERSION="3.9.9"
DIST_URL="https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/${MAVEN_VERSION}/apache-maven-${MAVEN_VERSION}-bin.zip"
M2_WRAPPER_DIR="${HOME}/.m2/wrapper/dists/apache-maven-${MAVEN_VERSION}"
MVN_BIN="${M2_WRAPPER_DIR}/apache-maven-${MAVEN_VERSION}/bin/mvn"

if [ ! -x "${MVN_BIN}" ]; then
  echo "[Maven Wrapper] Downloading Apache Maven ${MAVEN_VERSION}..."
  mkdir -p "${M2_WRAPPER_DIR}"
  curl -fsSL "${DIST_URL}" -o "${M2_WRAPPER_DIR}/maven.zip"
  unzip -q -o "${M2_WRAPPER_DIR}/maven.zip" -d "${M2_WRAPPER_DIR}"
  rm -f "${M2_WRAPPER_DIR}/maven.zip"
  chmod +x "${MVN_BIN}"
fi

exec "${MVN_BIN}" "$@"
