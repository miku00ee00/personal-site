// Next transpiles dynamic imports in next.config.ts to require(). Keep this
// import native for Node environments that cannot require ESM packages.
exports.languageOptions = async function languageOptions() {
  const { bundledLanguagesInfo } = await import("shiki/langs");
  return bundledLanguagesInfo.map(({ id, name, aliases }) => ({
    id,
    name,
    aliases: aliases ?? [],
  }));
};
