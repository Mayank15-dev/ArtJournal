const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Xcode 26 / new Clang rejects the `consteval` constructors in the `fmt` 11.0.2
 * library that React Native 0.79's Pods (RCT-Folly) pull in:
 *   "call to consteval function ... is not a constant expression" in
 *   fmt/format-inl.h (FMT_STRING).
 *
 * fmt 11.0.2 *unconditionally* `#define FMT_USE_CONSTEVAL 1` when the compiler
 * advertises __cpp_consteval (no #ifndef guard), so a `-DFMT_USE_CONSTEVAL=0`
 * build flag is ignored. Instead we patch the header during `pod install` to
 * make FMT_CONSTEVAL expand to nothing — fmt's documented runtime-checked
 * fallback. Done in the Podfile post_install (runs after pods are copied), via
 * a config plugin so it survives every prebuild/run:ios.
 */
const PATCH_MARKER = '# artjournal: neutralize fmt consteval (Xcode 26)';

module.exports = function withIosFmtFix(config) {
  return withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const podfile = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfile, 'utf8');

      if (!contents.includes(PATCH_MARKER)) {
        const inject = `post_install do |installer|
    ${PATCH_MARKER}
    fmt_base = File.join(installer.sandbox.root, 'fmt', 'include', 'fmt', 'base.h')
    if File.exist?(fmt_base)
      txt = File.read(fmt_base)
      patched = txt.gsub('#  define FMT_CONSTEVAL consteval', '#  define FMT_CONSTEVAL')
      File.write(fmt_base, patched) if patched != txt
    end`;
        contents = contents.replace('post_install do |installer|', inject);
        fs.writeFileSync(podfile, contents);
      }
      return cfg;
    },
  ]);
};
