const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');

const dataPath = path.join(__dirname, 'js', 'data.js');

// Helper: Hubcloud link to Direct Link with Priority Fallback System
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

    // 3. Priority 3: Power Server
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

async function startMovieScraper() {
  console.log("🚀 Lurus TV - Hubcloud Scraper (With Streaming Support) Started...\n");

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
  const movieNodes = [];

  traverse(ast, {
    ObjectExpression(pathNode) {
      const hasId = pathNode.node.properties.some(p => p.key && (p.key.name === 'id' || p.key.value === 'id'));
      const hasQualities = pathNode.node.properties.some(p => p.key && (p.key.name === 'qualities' || p.key.value === 'qualities'));
      
      if (hasId && hasQualities) {
        movieNodes.push(pathNode.node);
      }
    }
  });

  for (let movieObj of movieNodes) {

    // ---------------- 1. DOWNLOAD QUALITIES HANDLING ----------------
    const qualitiesProp = movieObj.properties.find(p => p.key && (p.key.name === 'qualities' || p.key.value === 'qualities'));
    
    if (qualitiesProp && qualitiesProp.value && t.isArrayExpression(qualitiesProp.value)) {
      for (let qObj of qualitiesProp.value.elements) {
        if (!t.isObjectExpression(qObj)) continue;

        let nameProp = qObj.properties.find(p => p.key && (p.key.name === 'name' || p.key.value === 'name'));
        let hubProp = qObj.properties.find(p => p.key && (p.key.name === 'hubcloud' || p.key.value === 'hubcloud'));
        let linkProp = qObj.properties.find(p => p.key && (p.key.name === 'link' || p.key.value === 'link'));

        if (nameProp && hubProp && hubProp.value && hubProp.value.value && hubProp.value.value.trim() !== '' && hubProp.value.value.includes('hubcloud')) {
          const qName = nameProp.value.value;
          console.log(`🎬 Processing Quality Hubcloud Link [${qName}]...`);

          const freshLink = await extractDirectLink(page, hubProp.value.value);

          if (freshLink) {
            if (linkProp) {
              linkProp.value = t.stringLiteral(freshLink);
            } else {
              qObj.properties.push(t.objectProperty(t.identifier('link'), t.stringLiteral(freshLink)));
            }

            totalInjections++;
            console.log(`   ✅ Direct Link Injected into Qualities for [${qName}]`);
          }
        }
      }
    }

    // ---------------- 2. STREAMING LINK (hubcloudLinks -> link) HANDLING ----------------
    const hubcloudLinksProp = movieObj.properties.find(p => p.key && (p.key.name === 'hubcloudLinks' || p.key.value === 'hubcloudLinks') && t.isObjectExpression(p.value));
    const playerLinkProp = movieObj.properties.find(p => p.key && (p.key.name === 'link' || p.key.value === 'link') && t.isObjectExpression(p.value));

    if (hubcloudLinksProp && playerLinkProp) {
      for (let hubProp of hubcloudLinksProp.value.properties) {
        const resKey = hubProp.key.name || hubProp.key.value;
        const hubUrl = hubProp.value ? hubProp.value.value : '';

        // Agar hubcloudLinks ke andar url diya hua hai
        if (hubUrl && typeof hubUrl === 'string' && hubUrl.includes('hubcloud')) {
          console.log(`📺 Processing Streaming Hubcloud Link for [${resKey}]...`);

          const freshStreamLink = await extractDirectLink(page, hubUrl);

          if (freshStreamLink) {
            // Find matching key in link: {} object
            let targetStreamProp = playerLinkProp.value.properties.find(p => (p.key.name || p.key.value) === resKey);

            if (targetStreamProp) {
              targetStreamProp.value = t.stringLiteral(freshStreamLink);
            } else {
              playerLinkProp.value.properties.push(
                t.objectProperty(t.stringLiteral(resKey), t.stringLiteral(freshStreamLink))
              );
            }

            totalInjections++;
            console.log(`   ✅ Streaming Direct Link Injected into link -> [${resKey}]`);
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
    console.log(`\n🎉 SUCCESS: All ${totalInjections} links updated successfully!`);
  } else {
    console.log("\n⚠️ No hubcloud links to update.");
  }
}

startMovieScraper();