/**
 * Batch-optimizes .glb files placed in raw-models/ into public/models/
 * using @gltf-transform/cli (Draco geometry only, original textures and triangle density).
 *
 * Usage:
 *   mkdir -p raw-models && cp ~/Downloads/my-drone.glb raw-models/drone.glb
 *   npm run optimize:models
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const RAW_DIR = path.resolve(process.cwd(), 'raw-models');
const OUT_DIR = path.resolve(process.cwd(), 'public/models');

if (!fs.existsSync(RAW_DIR)) {
  console.log('raw-models/ 폴더가 없습니다. 원본 .glb 파일을 raw-models/ 에 넣고 다시 실행하세요.');
  console.log('예: raw-models/drone.glb, raw-models/ceremony.glb');
  process.exit(0);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const files = fs.readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith('.glb'));

if (files.length === 0) {
  console.log('raw-models/ 안에 .glb 파일이 없습니다.');
  process.exit(0);
}

for (const file of files) {
  const input = path.join(RAW_DIR, file);
  const output = path.join(OUT_DIR, file);
  const beforeMB = (fs.statSync(input).size / (1024 * 1024)).toFixed(2);
  console.log(`Optimizing ${file} (${beforeMB} MB)...`);
  execSync(
    `npx -y @gltf-transform/cli@4.5.1 draco "${input}" "${output}" --quantize-position 16 --quantize-texcoord 16`,
    { stdio: 'inherit' }
  );
  const afterMB = (fs.statSync(output).size / (1024 * 1024)).toFixed(2);
  console.log(`✓ ${file}: ${beforeMB} MB -> ${afterMB} MB (saved to public/models/${file})`);
}
