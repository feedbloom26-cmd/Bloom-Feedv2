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

  const hasStaticImport = /import\s+\{\s*base44\s*\}\s+from\s+["']@\/api\/base44Client["'];?/.test(content);
  const hasDynamicImport = /const\s+\{\s*base44\s*\}\s*=\s*await\s+import\(['"]@\/api\/base44Client['"]\);?/.test(content);

  if (!hasStaticImport && !hasDynamicImport) return;

  // React component detection
  const componentRegex = /(export\s+default\s+function\s+[A-Za-z0-9_]*\s*\([^)]*\)\s*\{|export\s+function\s+[A-Za-z0-9_]+\s*\([^)]*\)\s*\{|const\s+[A-Za-z0-9_]+\s*=\s*\([^)]*\)\s*=>\s*\{)/;

  if (componentRegex.test(content) && (filePath.endsWith('.jsx') || filePath.endsWith('.tsx'))) {
    content = content.replace(/import\s+\{\s*base44\s*\}\s+from\s+["']@\/api\/base44Client["'];?/, 'import { useBackend } from "@/hooks/useBackend";');
    content = content.replace(/const\s+\{\s*base44\s*\}\s*=\s*await\s+import\(['"]@\/api\/base44Client['"]\);?/, '');
    
    // Check if useBackend is already injected
    if (!content.includes('const base44 = useBackend();')) {
      content = content.replace(componentRegex, (match) => {
        return match + "\n  const base44 = useBackend();";
      });
    }
    changed = true;
  } else {
    // Not a safe React component to proxy. Use static backendProxy.
    content = content.replace(/import\s+\{\s*base44\s*\}\s+from\s+["']@\/api\/base44Client["'];?/, 'import { backendProxy as base44 } from "@/hooks/useBackend";');
    content = content.replace(/const\s+\{\s*base44\s*\}\s*=\s*await\s+import\(['"]@\/api\/base44Client['"]\);?/, 'const { backendProxy: base44 } = await import("@/hooks/useBackend");');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Refactored hooks in ' + path.basename(filePath));
  }
}

console.log('Starting AST Regex hook replacement...');
processDir(path.join(process.cwd(), 'src'));
console.log('Done mapping components to hooks!');
