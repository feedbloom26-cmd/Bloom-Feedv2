import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cwd = process.cwd();

const excludeDirs = ['ui'];

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (!excludeDirs.includes(file)) {
        processDir(fullPath);
      }
    } else if (file.endsWith('.jsx') || file.endsWith('.tsx')) {
      processFile(fullPath);
    }
  }
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  const hasRawButton = /<button[\s>]/g.test(content);
  const hasRawInput = /<input[\s/>]/g.test(content);

  if (!hasRawButton && !hasRawInput) return;

  if (hasRawButton) {
    content = content.replace(/<button([\s>])/g, '<Button variant="ghost"$1');
    content = content.replace(/<\/button>/g, '</Button>');
    changed = true;
  }

  if (hasRawInput) {
    content = content.replace(/<input([\s/>])/g, '<Input$1');
    changed = true;
  }

  if (changed) {
    if (hasRawButton && !content.includes('@/components/ui/button')) {
      content = 'import { Button } from "@/components/ui/button";\n' + content;
    }

    if (hasRawInput && !content.includes('@/components/ui/input')) {
      content = 'import { Input } from "@/components/ui/input";\n' + content;
    }

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated ' + filePath);
  }
}

processDir(path.join(cwd, 'src/components'));
console.log('Done!');
