const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');

const dataPath = path.join(__dirname, 'js', 'data.js');

// Helper: Extract direct link from Hubcloud with 3-Server Priority Logic
async function extractDirectLink(page, hubcloudUrl) {
  if (!hubcloudUrl || typeof hubcloudUrl !== 'string' || !hubcloudUrl.includes('hubcloud')) {
    return null;
  }

  try {
    console.log(`  📡 Fetching: ${hubcloudUrl}`);
    await page.goto(hubcloudUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    const landingUrl = await page.evaluate(() => {
      const btn = document.querySelector('a.btn') || 
                  document.querySelector('#download-btn') || 
                  document.querySelector('a[href*="hubcloud.php"]');
      return btn ? btn.href : null;
    });

    if (!landingUrl) return null;

    await page.goto(landingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // ---------------- SERVER PRIORITY LOGIC ----------------

    // 1. Priority 1: Fastest Server (#fsl)
    const fslLink = await page.evaluate(() => {
      const el = document.querySelector('#fsl');
      return el && el.href ? el.href : null;
    });

    if (fslLink) {
      console.log(`    ⚡ Found Priority 1 (Fastest Server - #fsl)`);
      return fslLink;
    }

    // 2. Priority 2: Medium Server (#s3)
    const s3Link = await page.evaluate(() => {
      const el = document.querySelector('#s3');
      return el && el.href ? el.href : null;
    });

    if (s3Link) {
      console.log(`    🚀 Found Priority 2 (Medium Server - #s3)`);
      return s3Link;
    }

    // 3. Priority 3: Power Server (.btn.btn-danger.btn-lg.h6) -> Next Page -> #downloadBtn
    const powerServerUrl = await page.evaluate(() => {
      const btn = document.querySelector('.btn.btn-danger.btn-lg.h6');
      return btn ? btn.href : null;
    });

    if (powerServerUrl) {
      console.log(`    🔥 Found Priority 3 (Power Server), navigating to next page...`);
      
      await page.goto(powerServerUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });

      console.log(`    ⏳ Waiting 3.5s for #downloadBtn to load...`);
      await new Promise(r => setTimeout(r, 3500));

      await page.waitForSelector('#downloadBtn', { timeout: 15000 });

      const finalPowerLink = await page.$eval('#downloadBtn', el => el.href);
      if (finalPowerLink) {
        console.log(`    💥 Extracted Direct Link from Power Server (#downloadBtn)`);
        return finalPowerLink;
      }
    }

    console.log(`    ⚠️ No valid direct download server found on page.`);
    return null;

  } catch (err) {
    console.error(`    ❌ Failed (${hubcloudUrl}):`, err.message);
    return null;
  }
}

async function startShowScraper() {
  console.log("🚀 Lurus TV - TV Shows Direct Link Auto-Fill Injector Started...\n");

  const rawCode = fs.readFileSync(dataPath, 'utf8');

  const ast = parser.parse(rawCode, {
    sourceType: "module",
    plugins: ["jsx"]
  });

  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36');

  browser.on('targetcreated', async (target) => {
    if (target.type() === 'page') {
      const newPage = await target.page();
      if (newPage !== page) await newPage.close();
    }
  });

  let totalInjections = 0;
  const showNodes = [];

  traverse(ast, {
    ObjectExpression(pathNode) {
      // FIX: Strictly ensure type is explicitly 'show' (ignores anime and others)
      const typeProp = pathNode.node.properties.find(p => p.key && (p.key.name === 'type' || p.key.value === 'type'));
      const isStrictShow = typeProp && typeProp.value && typeProp.value.value === 'show';

      if (isStrictShow) {
        showNodes.push(pathNode.node);
      }
    }
  });

  for (let showObj of showNodes) {
    const titleProp = showObj.properties.find(p => p.key && (p.key.name === 'title' || p.key.value === 'title'));
    const showTitle = titleProp ? titleProp.value.value : "Show";

    const seasonsProp = showObj.properties.find(p => p.key && (p.key.name === 'seasons' || p.key.value === 'seasons'));
    if (!seasonsProp || !t.isArrayExpression(seasonsProp.value)) continue;

    for (let seasonObj of seasonsProp.value.elements) {
      if (!t.isObjectExpression(seasonObj)) continue;

      const seasonNumProp = seasonObj.properties.find(p => p.key && (p.key.name === 'seasonNumber' || p.key.value === 'seasonNumber'));
      const seasonNum = seasonNumProp ? seasonNumProp.value.value : 1;

      console.log(`📺 Target: [${showTitle}] - Season ${seasonNum}`);

      // 1. Process Season Full Zip Qualities
      const qualitiesProp = seasonObj.properties.find(p => p.key && (p.key.name === 'qualities' || p.key.value === 'qualities'));
      if (qualitiesProp && t.isArrayExpression(qualitiesProp.value)) {
        for (let qObj of qualitiesProp.value.elements) {
          if (!t.isObjectExpression(qObj)) continue;

          let nameProp = qObj.properties.find(p => p.key && (p.key.name === 'name' || p.key.value === 'name'));
          let hubProp = qObj.properties.find(p => p.key && (p.key.name === 'hubcloud' || p.key.value === 'hubcloud'));
          let linkProp = qObj.properties.find(p => p.key && (p.key.name === 'link' || p.key.value === 'link'));

          if (hubProp && hubProp.value.value && hubProp.value.value.includes('hubcloud')) {
            const qName = nameProp ? nameProp.value.value : 'Zip';
            const freshLink = await extractDirectLink(page, hubProp.value.value);

            if (freshLink) {
              if (linkProp) {
                linkProp.value = t.stringLiteral(freshLink);
              } else {
                qObj.properties.push(t.objectProperty(t.identifier('link'), t.stringLiteral(freshLink)));
              }
              totalInjections++;
              console.log(`    ✅ Injected Zip Link [${qName}]`);
            }
          }
        }
      }

      // 2. Process Episodes (hubcloudLinks -> links)
      const episodesProp = seasonObj.properties.find(p => p.key && (p.key.name === 'episodes' || p.key.value === 'episodes'));
      if (episodesProp && t.isArrayExpression(episodesProp.value)) {
        for (let epObj of episodesProp.value.elements) {
          if (!t.isObjectExpression(epObj)) continue;

          const epTitleProp = epObj.properties.find(p => p.key && (p.key.name === 'title' || p.key.value === 'title'));
          const epTitle = epTitleProp ? epTitleProp.value.value : 'Episode';

          const hubcloudLinksProp = epObj.properties.find(p => p.key && (p.key.name === 'hubcloudLinks' || p.key.value === 'hubcloudLinks'));
          let linksProp = epObj.properties.find(p => p.key && (p.key.name === 'links' || p.key.value === 'links'));

          if (hubcloudLinksProp && t.isObjectExpression(hubcloudLinksProp.value)) {
            if (!linksProp) {
              linksProp = t.objectProperty(t.identifier('links'), t.objectExpression([]));
              epObj.properties.push(linksProp);
            }

            for (let hubSubProp of hubcloudLinksProp.value.properties) {
              const resKey = hubSubProp.key.name || hubSubProp.key.value;
              const hubUrl = hubSubProp.value.value;

              if (hubUrl && hubUrl.includes('hubcloud')) {
                console.log(`  🎬 Episode [${epTitle}] -> Quality [${resKey}]...`);
                
                let freshLink = null;
                try {
                  freshLink = await extractDirectLink(page, hubUrl);
                } catch (err) {
                  console.log(`    ⚠️ Page context lost, recreating page for next link...`);
                  try {
                    await page.close();
                  } catch(e) {}
                  page = await browser.newPage();
                  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36');
                  freshLink = await extractDirectLink(page, hubUrl);
                }

                if (freshLink) {
                  let existingResProp = linksProp.value.properties.find(p => p.key && (p.key.name === resKey || p.key.value === resKey));
                  if (existingResProp) {
                    existingResProp.value = t.stringLiteral(freshLink);
                  } else {
                    linksProp.value.properties.push(t.objectProperty(t.stringLiteral(resKey), t.stringLiteral(freshLink)));
                  }
                  totalInjections++;
                  console.log(`    ✅ Injected Episode Stream Link [${epTitle} - ${resKey}]`);
                }

                // Chota sa gap taaki server block na kare
                await new Promise(r => setTimeout(r, 1000));
              }
            }
          }
        }
      }
    }
  }

  await browser.close();

  if (totalInjections > 0) {
    const output = generate(ast, {
      retainLines: true,
      comments: true
    }, rawCode);

    fs.writeFileSync(dataPath, output.code, 'utf8');
    console.log(`\n🎉 SUCCESS: All ${totalInjections} Episode direct links injected!`);
  } else {
    console.log("\n⚠️ No TV Show links updated.");
  }
}

startShowScraper();
