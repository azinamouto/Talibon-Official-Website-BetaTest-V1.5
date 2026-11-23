// Reuse the existing image processor; preserve source images and dimensions.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const source = path.resolve(__dirname, '../../frontend/public/images/heritage-coast.jpg');
  const output = source.replace(/\.jpg$/, '.webp');
  const metadata = await sharp(source).metadata();
  await sharp(source).webp({ quality: 85, effort: 6 }).toFile(output);
  const result = { asset: 'heritage-coast', width: metadata.width, height: metadata.height, sourceBytes: fs.statSync(source).size, webpBytes: fs.statSync(output).size, quality: 85, note: 'Existing image, unchanged dimensions; source JPEG retained.' };
  const evidence = path.resolve(__dirname, '../../docs/r2/evidence/performance-20261123/assets.json');
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
