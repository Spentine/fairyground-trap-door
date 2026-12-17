const babelify = require("babelify");
const browserResolve = require("browser-resolve");

module.exports = function (bundler) {
  const mainFields = ["browser", "module", "main"];
  const extensions = [".mjs", ".js"];

  bundler._extensions.unshift(".mjs");
  bundler._bresolve = function (id, opts, callback) {
    const packageFilter = opts.packageFilter;
    return browserResolve(
      id,
      {
        ...opts,
        extensions,
        packageFilter(info, packagePath) {
          if (packageFilter) info = packageFilter(info, packagePath);

          for (const field of mainFields) {
            let replacement = info[field];
            if (
              !replacement &&
              field === "browser" &&
              typeof info.browserify === "string"
            ) {
              replacement = info.browserify;
            }
            if (replacement) {
              info.browser = replacement;
              break;
            }
          }
          return info;
        },
      },
      callback,
    );
  };

  bundler.transform(
    babelify.configure({
      babelrc: false,
      configFile: false,
      extensions,
      plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
    }),
    { global: true },
  );
};
