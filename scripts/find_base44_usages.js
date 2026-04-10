import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cwd = process.cwd();

const methods = new Set();

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (file.endsWith('.jsx') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.ts')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const matches = content.match(/base44\.[a-zA-Z0-9_.]+/g);
      if (matches) {
        for (const match of matches) {
           methods.add(match);
        }
      }
    }
  }
}

processDir(path.join(cwd, 'src'));
fs.writeFileSync(path.join(cwd, 'methods_output.json'), JSON.stringify(Array.from(methods), null, 2));
console.log('Saved to methods_output.json');
