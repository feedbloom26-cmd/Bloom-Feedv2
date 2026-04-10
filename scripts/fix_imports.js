import fs from 'fs';
import path from 'path';

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (file.endsWith('.jsx') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.ts')) {
      processFile(fullPath);
    }
  }
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // 1. Remove ANY lingering dynamic imports of base44Client
  const dynamicRegex = /const\s+\{\s*base44\s*\}\s*=\s*await\s+import\([^)]*base44Client[^)]*\);?/g;
  if (dynamicRegex.test(content)) {
    content = content.replace(dynamicRegex, '');
    changed = true;
  }
  
  // 1b. Remove ANY lingering static imports of base44Client
  const staticRegex = /import\s+\{\s*base44\s*\}\s+from\s+["'][^"']*base44Client["'];?/g;
  if (staticRegex.test(content)) {
    content = content.replace(staticRegex, '');
    changed = true;
  }

  // 2. Add missing useBackend import if useBackend() is used
  if (content.includes('useBackend()') && !content.includes('import { useBackend }')) {
    // Find the last import statement or the end of the first line
    const importMatch = content.match(/import\s+.*?;?\n/g);
    if (importMatch && importMatch.length > 0) {
      const lastImport = importMatch[importMatch.length - 1];
      content = content.replace(lastImport, lastImport + 'import { useBackend } from "@/hooks/useBackend";\n');
    } else {
      content = 'import { useBackend } from "@/hooks/useBackend";\n' + content;
    }
    changed = true;
  }

  // 3. Add missing backendProxy import if backendProxy is used
  if (content.match(/\bbackendProxy\b/) && !content.includes('backendProxy as base44')) {
    const importMatch = content.match(/import\s+.*?;?\n/g);
    if (importMatch && importMatch.length > 0) {
      const lastImport = importMatch[importMatch.length - 1];
      content = content.replace(lastImport, lastImport + 'import { backendProxy as base44 } from "@/hooks/useBackend";\n');
    } else {
      content = 'import { backendProxy as base44 } from "@/hooks/useBackend";\n' + content;
    }
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed missing imports in ' + path.basename(filePath));
  }
}

console.log('Starting cleanup script...');
processDir(path.join(process.cwd(), 'src'));
console.log('Cleanup script finished.');
