import fs from 'node:fs';
import path from 'node:path';

function findFiles(dir: string, extFilter?: (f: string) => boolean, fileList: string[] = []): string[] {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      findFiles(fullPath, extFilter, fileList);
    } else if (!extFilter || extFilter(fullPath)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

function buildRouteRegexes(pagesDir: string): RegExp[] {
  const pageFiles = findFiles(pagesDir, (f) => f.endsWith('.astro') || f.endsWith('.ts'));
  return pageFiles.map((fullPath) => {
    const rel = path.relative(pagesDir, fullPath).replace(/\\/g, '/');
    const withoutExt = rel.replace(/\.(astro|ts)$/, '');
    const routePath =
      withoutExt === 'index'
        ? '/'
        : '/' + withoutExt.replace(/\/index$/, '');

    const pattern = routePath
      .split('/')
      .map((segment) => {
        if (/^\[.*\]$/.test(segment)) {
          return '[^/]+';
        }
        return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/');

    return new RegExp(`^${pattern}/?$`);
  });
}

const rootDir = process.cwd();
const srcDir = path.join(rootDir, 'src');
const pagesDir = path.join(srcDir, 'pages');
const publicDir = path.join(rootDir, 'public');

const astroFiles = findFiles(srcDir, (f) => f.endsWith('.astro'));
const routeRegexes = buildRouteRegexes(pagesDir);

const links = new Set<string>();
const hrefRegex = /href=["'](\/[^"'#${}*]*)["']/g;

for (const file of astroFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(content)) !== null) {
    const cleaned = match[1].split('?')[0].split('#')[0];
    if (cleaned) {
      links.add(cleaned);
    }
  }
}

const uniqueLinks = Array.from(links).sort();
const brokenLinks: string[] = [];
const integrationRoutes = new Set(['/sitemap-index.xml', '/sitemap-0.xml']);

for (const link of uniqueLinks) {
  if (integrationRoutes.has(link)) continue;
  const publicFilePath = path.join(publicDir, link.replace(/^\//, ''));
  const existsInPublic = fs.existsSync(publicFilePath) && fs.statSync(publicFilePath).isFile();
  const matchesRoute = routeRegexes.some((rx) => rx.test(link));

  if (!existsInPublic && !matchesRoute) {
    brokenLinks.push(link);
  }
}

console.log(`Pemeriksaan Tautan Internal: ${uniqueLinks.length} tautan statis ditemukan.`);
if (brokenLinks.length > 0) {
  console.error('GAGAL: Ditemukan tautan internal yang tidak memiliki rute di src/pages/ atau public/:');
  for (const broken of brokenLinks) {
    console.error(`  - ${broken}`);
  }
  process.exit(1);
} else {
  console.log('SEMUA LULUS: Seluruh tautan internal memiliki rute yang valid.');
}
