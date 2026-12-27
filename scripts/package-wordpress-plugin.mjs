import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildWordPressConnectorPluginPhp,
  enforceQualityGate95,
} from '../packages/core-geo/dist/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MONOREPO_ROOT = path.resolve(__dirname, '..');
const ALT_HUB_DIR = path.resolve(MONOREPO_ROOT, '../GEO MCP Engine/wordpress-plugin');
const GDRIVE_DIR = 'g:\\My Drive\\GEO MCP Engine\\wordpress-plugin';
const DRIVE_OUT_DIR = fs.existsSync(path.resolve(MONOREPO_ROOT, '../GEO MCP Engine'))
  ? ALT_HUB_DIR
  : GDRIVE_DIR;
const LOCAL_OUT_DIR = path.join(MONOREPO_ROOT, 'build');

const PLUGIN_SLUG = 'verisource-ai-facts-geo-connector';
const PLUGIN_VERSION = '1.0.2';

function buildWpOrgCompliantPhp() {
  const base = buildWordPressConnectorPluginPhp({
    defaultBrandName: 'Your Website',
    defaultHostname: 'example.com',
  });
  return base.phpSource;
}

function buildWpOrgReadmeTxt() {
  const body = `=== Verisource AI Facts & GEO Connector ===
Contributors: kulinichnick
Tags: json-ld, schema, webmcp, ai-search, geo
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: ${PLUGIN_VERSION}
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Validate 3-pillar schema.org JSON-LD (Entity, FAQPage, Offer), register local W3C Chrome WebMCP tools, and serve virtual /agents.md and /llms.txt.

== Description ==

Unlike basic \`llms.txt\` post-list generators, **Verisource AI Facts & GEO Connector** gives WordPress sites a complete, 100% local commercial AI readiness layer across \`schema.org\` structured data, W3C Chrome \`WebMCP\` (\`navigator.modelContext\`), and virtual root protocol files:

* **Live 3-Pillar \`schema.org\` JSON-LD Auditor & Safe Injector:** Audits your saved JSON-LD graph right inside \`Settings -> Verisource GEO\` across the three commercial AI citation pillars (**Entity Identity**, **FAQPage Q&A**, and **Offer / Pricing**—passed by only 3.4% of 530 probed commercial domains) and outputs \`JSON_HEX_TAG\`-escaped \`application/ld+json\` via \`wp_print_inline_script_tag()\`.
* **Local W3C Chrome \`WebMCP\` (\`navigator.modelContext\`) Tool Registration:** Enqueues a lightweight front-end \`navigator.modelContext.registerTool\` bridge exposing \`get_verified_site_facts\` to WebMCP-aware browser agents directly from your local WordPress installation with zero external server requests.
* **Virtual \`/agents.md\` & \`/llms.txt\` Endpoints (\`HTTP 200\`):** Serves verified pricing, shipping, service-area, and return policies at \`yourdomain.com/agents.md\` (\`text/markdown\`) and \`yourdomain.com/llms.txt\` (\`text/plain\`) without SFTP root access, paired with \`<link rel="alternate">\` discovery headers.
* **Optional Opt-In AI Referral Attribution:** Disabled by default. Only enqueues if an administrator explicitly saves a Verisource Pixel UUID.

Works standalone for any WordPress site—no Verisource account is required. Free read-only protocol validators are available at [verisource.dev/tools](https://verisource.dev/tools).

== External Services ==

This plugin operates 100% locally on your WordPress installation by default and sends zero external network requests unless you explicitly opt in.

If you optionally paste a Verisource AI Attribution Pixel UUID under \`Settings -> Verisource GEO\`, front-end page views whose \`document.referrer\` matches \`chatgpt.com\`, \`perplexity.ai\`, \`gemini.google.com\`, or \`claude.ai\` send a lightweight \`navigator.sendBeacon\` event containing your pixel UUID, referrer host, and URL pathname to \`https://verisource.dev/api/pixel\` so you can measure AI-referred traffic.

* Service provider: Verisource, operated by Anchor Dataworks ([https://verisource.dev](https://verisource.dev))
* Terms of Service: [https://verisource.dev/terms](https://verisource.dev/terms)
* Privacy Policy: [https://verisource.dev/privacy](https://verisource.dev/privacy)

== Installation ==

1. Upload \`verisource-ai-facts-geo-connector-wp-v1.0.2.zip\` via \`Plugins -> Add New Plugin -> Upload Plugin\`.
2. Activate **Verisource AI Facts & GEO Connector** through the WordPress **Plugins** menu.
3. Open \`Settings -> Verisource GEO\`, paste your 3-pillar \`JSON-LD\`, \`/agents.md\`, and \`/llms.txt\` payloads, verify \`3/3\` schema readiness in the inline notice, and click **Save AI Search Artifacts**.

== Frequently Asked Questions ==

= How is this different from standard llms.txt generators? =

Google ignores \`/llms.txt\`, and answer engines rely heavily on structured \`schema.org\` graphs (\`Organization\`/\`LocalBusiness\`, \`FAQPage\`, and \`Offer\` pricing). This plugin audits all three commercial JSON-LD pillars inside \`wp-admin\` and registers a local W3C Chrome \`WebMCP\` (\`navigator.modelContext\`) read-only tool alongside virtual \`/agents.md\` and \`/llms.txt\` endpoints.

= Do I need a paid Verisource subscription to use this plugin? =

No. Validating and outputting \`JSON-LD\`, registering the local \`WebMCP\` tool, and serving \`/agents.md\` + \`/llms.txt\` work completely free and locally inside WordPress with zero external API calls.

== Changelog ==

= 1.0.2 =
* Hardened virtual \`/llms.txt\` and \`/agents.md\` plain-text output with strict late escaping (\`esc_html()\` + \`wp_strip_all_tags()\`) and \`X-Content-Type-Options: nosniff\` headers, removing all \`phpcs:ignore\` directives.

= 1.0.1 =
* Added inline 3-pillar \`schema.org\` JSON-LD auditor (\`Entity\`, \`FAQPage\`, \`Offer\`) inside \`Settings -> Verisource GEO\`.
* Added local W3C Chrome \`WebMCP\` (\`navigator.modelContext\`) read-only tool registration via \`wp_enqueue_scripts\` and \`wp_add_inline_script()\`.
* Hardened JSON-LD sanitization and output with \`JSON_HEX_TAG\` and \`wp_print_inline_script_tag()\`, and added explicit \`sanitize_callback\` definitions across all registered settings.

= 1.0.0 =
* Initial submission.
`;

  const quality = enforceQualityGate95(body);
  return { content: quality.content, score: quality.score };
}

function main() {
  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wp-plugin-'));
  const pluginDir = path.join(stageRoot, PLUGIN_SLUG);
  fs.mkdirSync(pluginDir, { recursive: true });

  const phpSource = buildWpOrgCompliantPhp();
  const readme = buildWpOrgReadmeTxt();

  fs.writeFileSync(path.join(pluginDir, `${PLUGIN_SLUG}.php`), phpSource, 'utf8');
  fs.writeFileSync(path.join(pluginDir, 'readme.txt'), readme.content, 'utf8');

  fs.mkdirSync(LOCAL_OUT_DIR, { recursive: true });
  fs.mkdirSync(DRIVE_OUT_DIR, { recursive: true });

  const zipName = `${PLUGIN_SLUG}-wp-v${PLUGIN_VERSION}.zip`;
  const localZipPath = path.join(LOCAL_OUT_DIR, zipName);
  const driveZipPath = path.join(DRIVE_OUT_DIR, zipName);

  if (fs.existsSync(localZipPath)) fs.unlinkSync(localZipPath);

  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${pluginDir}' -DestinationPath '${localZipPath}' -Force`,
      ],
      { stdio: 'pipe' }
    );
  } else {
    execFileSync('zip', ['-r', localZipPath, PLUGIN_SLUG], {
      cwd: stageRoot,
      stdio: 'pipe',
    });
  }

  fs.copyFileSync(localZipPath, driveZipPath);
  fs.copyFileSync(
    path.join(pluginDir, 'readme.txt'),
    path.join(DRIVE_OUT_DIR, 'readme.txt')
  );
  fs.copyFileSync(
    path.join(pluginDir, `${PLUGIN_SLUG}.php`),
    path.join(DRIVE_OUT_DIR, `${PLUGIN_SLUG}.php`)
  );

  const zipBytes = fs.statSync(localZipPath).size;
  fs.rmSync(stageRoot, { recursive: true, force: true });

  console.log(
    JSON.stringify(
      {
        ok: true,
        zipName,
        zipBytes,
        readmeQualityScore: readme.score,
        localZipPath,
        driveZipPath,
      },
      null,
      2
    )
  );
}

main();
