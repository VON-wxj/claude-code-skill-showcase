import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = join(__dirname, '..');
const DATA_DIR = join(PROJECT_DIR, 'data');
const HOME = homedir();
const SKILLS_DIR = join(HOME, '.claude', 'skills');
const SETTINGS_PATH = join(HOME, '.claude', 'settings.json');
const MARKETPLACES_DIR = join(HOME, '.claude', 'plugins', 'marketplaces');

const CATEGORY_RULES = [
  {
    category: 'Agent Engineering',
    keywords: ['agent-harness', 'agentic', 'ai-first', 'autonomous-loop', 'continuous-agent',
      'continuous-learning', 'cost-aware', 'enterprise-agent', 'eval-harness', 'iterative-retrieval',
      'nanoclaw', 'dmux', 'ralphinho', 'strategic-compact', 'prompt-optim', 'team-builder',
      'claude-devfleet', 'data-scraper-agent', 'configure-ecc', 'loop-']
  },
  {
    category: 'Architecture & Patterns',
    keywords: ['api-design', 'backend-pattern', 'frontend-pattern', 'postgres', 'clickhouse',
      'docker', 'deployment', 'database-migration', 'content-hash-cache', 'mcp-server-pattern',
      'coding-standards', 'project-guidelines']
  },
  {
    category: 'Testing & Quality',
    keywords: ['testing', 'tdd', 'verification', 'security-review', 'security-scan',
      'skill-security-check', 'plankton', 'stocktake', 'quality-gate', 'e2e-testing',
      'ai-regression', 'test-coverage', 'code-review', 'refactor-clean', 'skill-health',
      'skill-create', 'build-fix', 'review']
  },
  {
    category: 'Language: Java/Kotlin',
    keywords: ['springboot', 'jpa', 'kotlin-', 'ktor', 'exposed', 'coroutines', 'android',
      'compose-multiplatform', 'java-coding', 'gradle']
  },
  {
    category: 'Language: JS/TS',
    keywords: ['bun-runtime', 'nextjs', 'turbo', 'laravel', 'django', 'frontend-slides', 'web-artifacts', 'webapp', 'frontend-design']
  },
  {
    category: 'Language: Go/Rust/C++/Python/Perl',
    keywords: ['golang', 'rust-', 'cpp-', 'python-', 'perl-', 'go-', 'cpp_']
  },
  {
    category: 'Language: Swift',
    keywords: ['swift', 'liquid-glass', 'foundation-model']
  },
  {
    category: 'Content & Media',
    keywords: ['article', 'content-engine', 'crosspost', 'video', 'fal-ai', 'pdf', 'slides',
      'nutrient', 'videodb', 'algorithmic-art', 'canvas-design', 'slack-gif', 'theme-factory',
      'docx', 'xlsx', 'pptx', 'doc-coauthor', 'banner-design', 'brand', 'design-system',
      'ui-styling', 'ui-ux', 'frontend-design']
  },
  {
    category: 'Enterprise & Business',
    keywords: ['carrier', 'customs', 'energy', 'inventory', 'investor', 'logistics',
      'market-research', 'production-scheduling', 'quality-nonconformance', 'returns', 'visa',
      'internal-comms']
  },
  {
    category: 'Superpowers',
    keywords: ['superpowers:']
  },
  {
    category: 'Dev Tools & CLI',
    keywords: ['checkpoint', 'claw', 'aside', 'sessions', 'save-session', 'resume-session',
      'init', 'projects', 'pm2', 'multi-', 'orchestrate', 'plan', 'model-route', 'harness',
      'instinct-', 'evolve', 'learn', 'eval', 'e2e', 'docs', 'devfleet', 'update-docs',
      'update-codemaps', 'documentation-lookup', 'blueprint', 'deep-research',
      'search-first', 'x-api', 'exa-search', 'mcp-builder', 'regex-vs-llm', 'skill-',
      'prompt-optimize', 'less-permission-prompts', 'keybindings-help', 'update-config',
      'simplify', 'loop-status', 'loop-start']
  },
];

function parseFrontmatter(content) {
  const lines = content.split('\n');
  if (lines[0]?.trim() !== '---') return {};
  const endIdx = lines.slice(1).findIndex(l => l.trim() === '---');
  if (endIdx === -1) return {};
  const fm = {};
  const fmLines = lines.slice(1, endIdx + 1);
  let currentKey = null;
  for (const line of fmLines) {
    const trimmed = line.trim();
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      if (currentKey && trimmed) {
        fm[currentKey] += ' ' + trimmed.replace(/^-\s*/, '');
      }
      continue;
    }
    const key = trimmed.slice(0, colonIdx).trim();
    let value = trimmed.slice(colonIdx + 1).trim();
    value = value.replace(/^["']|["']$/g, '');
    fm[key] = value;
    currentKey = key;
  }
  return fm;
}

function categorize(name) {
  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      if (name.toLowerCase().includes(kw.toLowerCase())) {
        return rule.category;
      }
    }
  }
  return 'Other';
}

function scanDirectory(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => {
    try { return statSync(join(dir, f)).isDirectory(); } catch { return false; }
  });
}

function scanSkills() {
  const skills = [];
  // Handle special directories that contain sub-skills
  const specialParents = ['superpowers'];

  const dirs = scanDirectory(SKILLS_DIR);
  for (const dir of dirs) {
    if (dir === 'superpowers') continue; // handled separately
    const skillPath = join(SKILLS_DIR, dir, 'SKILL.md');
    if (!existsSync(skillPath)) continue;
    const content = readFileSync(skillPath, 'utf-8');
    const fm = parseFrontmatter(content);
    if (!fm.name && !fm.description) continue;
    const hasExtras = checkExtras(join(SKILLS_DIR, dir));
    skills.push({
      name: fm.name || dir,
      description: fm.description || '',
      origin: fm.origin || 'unknown',
      category: categorize(fm.name || dir),
      sourcePath: dir,
      hasExtras,
      tools: fm.tools ? fm.tools.split(',').map(t => t.trim()) : [],
      subSkills: []
    });
  }

  // Handle superpowers sub-skills
  const spDir = join(SKILLS_DIR, 'superpowers');
  if (existsSync(spDir)) {
    const spDirs = scanDirectory(spDir);
    const subSkills = [];
    for (const sub of spDirs) {
      const spSkillPath = join(spDir, sub, 'SKILL.md');
      if (!existsSync(spSkillPath)) continue;
      const content = readFileSync(spSkillPath, 'utf-8');
      const fm = parseFrontmatter(content);
      subSkills.push({
        name: `superpowers:${fm.name || sub}`,
        description: fm.description || '',
        origin: 'superpowers',
        category: 'Superpowers',
        sourcePath: `superpowers/${sub}`,
        hasExtras: false,
        tools: [],
        subSkills: []
      });
    }
    skills.push({
      name: 'superpowers',
      description: 'Core skills library: brainstorming, TDD, debugging, code review, parallel agents, git worktrees, plans, and verification patterns.',
      origin: 'superpowers',
      category: 'Superpowers',
      sourcePath: 'superpowers',
      hasExtras: true,
      tools: [],
      subSkills
    });
  }

  skills.sort((a, b) => a.name.localeCompare(b.name));
  return skills;
}

function checkExtras(dir) {
  try {
    const files = readdirSync(dir);
    return files.some(f => ['scripts', 'evals', 'reference', 'fixtures', 'config.json', 'skill.contract.yaml'].some(
      e => f === e || (statSync(join(dir, f)).isDirectory() && f === e)
    ));
  } catch { return false; }
}

function scanMcpServers() {
  const active = [];
  const available = [];

  // Active MCP servers from settings.json
  if (existsSync(SETTINGS_PATH)) {
    try {
      const settings = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
      const servers = settings.mcpServers || {};
      for (const [name, config] of Object.entries(servers)) {
        active.push({
          name,
          type: config.type || (config.url ? 'http' : 'stdio'),
          command: config.command || null,
          args: config.args || [],
          url: config.url || null,
          status: 'active'
        });
      }
    } catch {}
  }

  // Available marketplace MCP stubs
  if (existsSync(MARKETPLACES_DIR)) {
    const marketplaces = scanDirectory(MARKETPLACES_DIR);
    for (const mp of marketplaces) {
      const mpDir = join(MARKETPLACES_DIR, mp);
      const extPluginsDir = join(mpDir, 'external_plugins');
      if (existsSync(extPluginsDir)) {
        const plugins = scanDirectory(extPluginsDir);
        for (const plugin of plugins) {
          const mcpJsonPath = join(extPluginsDir, plugin, '.mcp.json');
          if (!existsSync(mcpJsonPath)) continue;
          try {
            const raw = JSON.parse(readFileSync(mcpJsonPath, 'utf-8'));
            // Handle both formats: { "name": {...} } and { "mcpServers": { "name": {...} } }
            const servers = raw.mcpServers || raw;
            for (const [name, config] of Object.entries(servers)) {
              available.push({
                name,
                type: config.type || (config.url ? 'http' : 'stdio'),
                command: config.command || null,
                args: config.args || [],
                url: config.url || null,
                marketplace: mp,
                status: 'available'
              });
            }
          } catch {}
        }
      }
    }
  }

  return { active, available };
}

function main() {
  console.log('Scanning skills...');
  const skills = scanSkills();
  console.log(`Found ${skills.length} skills (including parent skill entries)`);

  console.log('Scanning MCP servers...');
  const mcpData = scanMcpServers();
  console.log(`Found ${mcpData.active.length} active MCP servers`);
  console.log(`Found ${mcpData.available.length} available MCP plugins`);

  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }

  writeFileSync(join(DATA_DIR, 'skills.json'), JSON.stringify(skills, null, 2));
  writeFileSync(join(DATA_DIR, 'mcp-servers.json'), JSON.stringify(mcpData, null, 2));

  // Build statistics
  const origins = {};
  const categories = {};
  let totalDescriptions = 0;
  for (const s of skills) {
    origins[s.origin] = (origins[s.origin] || 0) + 1;
    categories[s.category] = (categories[s.category] || 0) + 1;
    if (s.description) totalDescriptions++;
  }
  const stats = {
    totalSkills: skills.length,
    totalSubSkills: skills.reduce((sum, s) => sum + s.subSkills.length, 0),
    origins,
    categories,
    withDescriptions: totalDescriptions,
    generatedAt: new Date().toISOString()
  };
  writeFileSync(join(DATA_DIR, 'stats.json'), JSON.stringify(stats, null, 2));

  console.log('\nOutput written to data/');
  console.log(`  skills.json (${skills.length} skills)`);
  console.log(`  mcp-servers.json (${mcpData.active.length} active, ${mcpData.available.length} available)`);
  console.log(`  stats.json`);
}

main();
