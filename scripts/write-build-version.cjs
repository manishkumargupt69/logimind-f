const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const versionDir = path.join(rootDir, 'src', 'app', 'core', 'version');
const versionJsonPath = path.join(publicDir, 'version.json');
const versionTsPath = path.join(versionDir, 'build-version.generated.ts');

const now = new Date();
const buildVersion = `${now.getTime()}`;
const generatedAt = now.toISOString();

const versionPayload = {
    version: buildVersion,
    generatedAt
};

fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(versionDir, { recursive: true });

fs.writeFileSync(versionJsonPath, `${JSON.stringify(versionPayload, null, 2)}\n`, 'utf8');
fs.writeFileSync(
    versionTsPath,
    `export const BUILD_VERSION = '${buildVersion}';\nexport const BUILD_GENERATED_AT = '${generatedAt}';\n`,
    'utf8'
);

console.log(`Build version generated: ${buildVersion}`);
