#!/usr/bin/env bash
# Install tippecanoe 2.79.0 (external tile binary, BUILD_PLAN §4) into .tools/bin,
# checksum-pinned upstream, with a small local compatibility shim: gcc-13 on this
# host emits __isoc23_* / GLIBCXX_3.4.32 requirements that the snap runtime
# (core22 userspace) cannot satisfy — the shim + static libstdc++ strip them so
# the binary runs both from the host shell and from snap-spawned children.
set -euo pipefail

TIPPECANOE_VERSION="2.79.0"
TIPPECANOE_SHA256="b0fd9df49b6efc988288ea48774822c6de19eb48428017f27ee0b3b01d44f05d"
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INSTALL_DIR="${PROJECT_ROOT}/.tools/tippecanoe-${TIPPECANOE_VERSION}"
BIN_DIR="${PROJECT_ROOT}/.tools/bin"

if [[ -x "${BIN_DIR}/tippecanoe" ]]; then
  "${BIN_DIR}/tippecanoe" --version
  exit 0
fi

TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TEMP_DIR}"' EXIT
ARCHIVE="${TEMP_DIR}/tippecanoe.tar.gz"

curl --fail --location --silent --show-error \
  "https://github.com/felt/tippecanoe/archive/refs/tags/${TIPPECANOE_VERSION}.tar.gz" \
  --output "${ARCHIVE}"
printf '%s  %s\n' "${TIPPECANOE_SHA256}" "${ARCHIVE}" | sha256sum --check --status
mkdir -p "${INSTALL_DIR}" "${BIN_DIR}"
tar --extract --gzip --file "${ARCHIVE}" --strip-components=1 --directory "${INSTALL_DIR}"

# glibc-2.38+ headers redirect strtol/scanf families to __isoc23_* symbols. We
# provide unversioned definitions that forward to the classic symbols; statically
# linked, they remove the GLIBC_2.38 dynamic requirement entirely.
cat > "${TEMP_DIR}/isoc23_compat.c" <<'EOF'
typedef __builtin_va_list va_list;
extern long strtol(const char *, char **, int);
extern long long strtoll(const char *, char **, int);
extern unsigned long strtoul(const char *, char **, int);
extern unsigned long long strtoull(const char *, char **, int);
extern int vsscanf(const char *, const char *, va_list);
extern int open(const char *, int, ...);
extern long read(int, void *, unsigned long);
extern int close(int);
long __isoc23_strtol(const char *n, char **e, int b) { return strtol(n, e, b); }
long long __isoc23_strtoll(const char *n, char **e, int b) { return strtoll(n, e, b); }
unsigned long __isoc23_strtoul(const char *n, char **e, int b) { return strtoul(n, e, b); }
unsigned long long __isoc23_strtoull(const char *n, char **e, int b) { return strtoull(n, e, b); }
int __isoc23_sscanf(const char *s, const char *f, ...) {
  va_list ap;
  __builtin_va_start(ap, f);
  int r = vsscanf(s, f, ap);
  __builtin_va_end(ap);
  return r;
}

/* libstdc++ (gcc 13) routes std::random_device through arc4random, a glibc-2.36
   symbol the core22 runtime lacks. Static libstdc++ pulls it in; forward to
   /dev/urandom with a clock-seeded xorshift fallback. */
extern unsigned int arc4random(void);
static unsigned int compat_next = 0;
unsigned int arc4random(void) {
  unsigned int value = 0;
  int fd = open("/dev/urandom", 0 /* O_RDONLY */, 0);
  if (fd >= 0) {
    if (read(fd, &value, sizeof(value)) != (long)sizeof(value)) value = 0;
    close(fd);
  }
  if (value == 0) {
    if (compat_next == 0) compat_next = (unsigned int)__builtin_ia32_rdtsc() | 1u;
    compat_next ^= compat_next << 13;
    compat_next ^= compat_next >> 17;
    compat_next ^= compat_next << 5;
    value = compat_next;
  }
  return value;
}
EOF
gcc -c -O2 -o "${TEMP_DIR}/isoc23_compat.o" "${TEMP_DIR}/isoc23_compat.c"

# Only link-step invocations get the shim + static C++ runtime; -c compiles must
# not receive an object input. -static-libstdc++ removes GLIBCXX_3.4.32
# (_ZSt21ios_base_library_initv) from the dynamic symbol table.
CATDAQ="${TEMP_DIR}/gxx"
cat > "${CATDAQ}" <<EOF
#!/bin/sh
for a in "\$@"; do
  if [ "\$a" = "-c" ]; then exec /usr/bin/g++ "\$@"; fi
done
exec /usr/bin/g++ "\$@" "${TEMP_DIR}/isoc23_compat.o" -static-libstdc++ -static-libgcc
EOF
chmod +x "${CATDAQ}"

make --directory "${INSTALL_DIR}" -j"$(getconf _NPROCESSORS_ONLN)" CXX="${CATDAQ}"

for binary in tippecanoe tippecanoe-decode tippecanoe-enumerate tippecanoe-json-tool tile-join; do
  cp "${INSTALL_DIR}/${binary}" "${BIN_DIR}/${binary}"
done

"${BIN_DIR}/tippecanoe" --version
