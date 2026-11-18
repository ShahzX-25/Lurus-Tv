const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');

const dataPath = path.join(__dirname, 'js', 'data.js');

// Delay-Aware Extractor for Anime Servers
async function extractAnimeDirectLink(page, hubcloudUrl) {
  if (!hubcloudUrl || typeof hubcloudUrl !== 'string' || !hubcloudUrl.includes('hubcloud')) {
    return null;
  }

  try {
    console.log(`  📡 Fetching Anime Link: ${hubcloudUrl}`);
    await page.goto(hubcloudUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    // Step 1: Landing Page Download Button
    const landingUrl = await page.evaluate(() => {
      const btn = document.querySelector('#download-btn') || 
                  document.querySelector('a.btn') || 
                  document.querySelector('a[href*="hubcloud.php"]');
      return btn ? btn.href : null;
    });

    if (!landingUrl) {
      console.log(`  ⚠️ Landing button not found on ${hubcloudUrl}`);
      return null;
    }

    // Step 2: Main Downloads Page
    await page.goto(landingUrl, { waitUntil: 'networkidle2', timeout: 60000 });

    try {
      await page.waitForSelector('#fsl, a.btn-danger, .btn.btn-danger', { timeout: 15000 });
    } catch (e) {}

    // ----------------------------------------------------
    // PRIORITY 1: Check Fastest Server (#fsl)
    // ----------------------------------------------------
    const fslLink = await page.evaluate(() => {
      const fslServer = document.querySelector('#fsl');
      return (fslServer && fslServer.href) ? fslServer.href : null;
    });

    if (fslLink) {
      console.log(`  ⚡ Picked: Fastest Server (#fsl)`);
      return fslLink;
    }

    // ----------------------------------------------------
    // PRIORITY 2: Power Server Flow (.btn-danger -> Wait 3s -> #downloadBtn)
    // ----------------------------------------------------
    const powerServerLandingUrl = await page.evaluate(() => {
      const powerBtn = document.querySelector('.btn.btn-danger.btn-lg.h6') || 
                        document.querySelector('a.btn-danger') ||
                        document.querySelector('.btn-danger');
      return (powerBtn && powerBtn.href) ? powerBtn.href : null;
    });

    if (powerServerLandingUrl) {
      console.log(`  🔄 Navigating to Power Server Page: ${powerServerLandingUrl}`);
      
      await page.goto(powerServerLandingUrl, { waitUntil: 'networkidle2', timeout: 60000 });

      // ⏳ Delay Handler: Wait 3.5 seconds explicitly for JS rendering / countdown timer
      console.log(`  ⏳ Waiting 3.5s for Power Server button rendering...`);
      await new Promise(resolve => setTimeout(resolve, 3500));

      // Wait until #downloadBtn actually has a valid href attribute
      try {
        await page.waitForFunction(() => {
          const btn = document.querySelector('#downloadBtn') || 
                      document.querySelector('a.btn-success') || 
                      document.querySelector('.download-btn');
          return btn && btn.href && btn.href.startsWith('http') && !btn.href.includes('javascript');
        }, { timeout: 15000 });
      } catch (e) {
        console.log(`  ⚠️ Timeout waiting for #downloadBtn JS render, checking DOM anyway...`);
      }

      const finalPowerLink = await page.evaluate(() => {
        const mainPowerBtn = document.querySelector('#downloadBtn') || 
                             document.querySelector('a.btn-success') ||
                             document.querySelector('.download-btn');
        
        if (!mainPowerBtn) return null;

        if (mainPowerBtn.href && mainPowerBtn.href.startsWith('http')) {
          return mainPowerBtn.href;
        }

        const onclickAttr = mainPowerBtn.getAttribute('onclick');
        if (onclickAttr && onclickAttr.includes('http')) {
          const match = onclickAttr.match(/https?:\/\/[^\s'"]+/);
          return match ? match[0] : null;
        }

        return null;
      });

      if (finalPowerLink) {
        console.log(`  ⚡ Picked: Power Server (#downloadBtn)`);
        return finalPowerLink;
      }
    }

    console.log(`  ❌ Power Server link could not be generated.`);
    return null;

  } catch (err) {
    console.error(`  ❌ Failed Anime Extraction (${hubcloudUrl}):`, err.message);
    return null;
  }
}

async function startAnimeScraper() {
  console.log("🚀 Lurus TV - Dedicated Anime Direct Link Injector Started...\n");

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

  // Prevent unwanted popups from taking focus
  browser.on('targetcreated', async (target) => {
    if (target.type() === 'page') {
      const newPage = await target.page();
      if (newPage !== page) await newPage.close();
    }
  });

  let totalInjections = 0;
  const animeNodes = [];

  // Filter items where type is "anime"
  traverse(ast, {
    ObjectExpression(pathNode) {
      const typeProp = pathNode.node.properties.find(p => p.key && (p.key.name === 'type' || p.key.value === 'type'));
      const typeValue = typeProp && typeProp.value ? typeProp.value.value : null;

      if (typeValue === 'anime') {
        animeNodes.push(pathNode.node);
      }
    }
  });

  console.log(`🔍 Found ${animeNodes.length} Anime item(s) in data.js\n`);

  for (let animeObj of animeNodes) {
    const titleProp = animeObj.properties.find(p => p.key && (p.key.name === 'title' || p.key.value === 'title'));
    const title = titleProp ? titleProp.value.value : "Anime Item";

    const seasonsProp = animeObj.properties.find(p => p.key && (p.key.name === 'seasons' || p.key.value === 'seasons'));
    if (!seasonsProp || !t.isArrayExpression(seasonsProp.value)) continue;

    for (let seasonObj of seasonsProp.value.elements) {
      if (!t.isObjectExpression(seasonObj)) continue;

      const seasonNumProp = seasonObj.properties.find(p => p.key && (p.key.name === 'seasonNumber' || p.key.value === 'seasonNumber'));
      const seasonNum = seasonNumProp ? seasonNumProp.value.value : 1;

      console.log(`🌸 Target [ANIME]: [${title}] - Season ${seasonNum}`);

      // 1. Full Season Download Zip
      const qualitiesProp = seasonObj.properties.find(p => p.key && (p.key.name === 'qualities' || p.key.value === 'qualities'));
      if (qualitiesProp && t.isArrayExpression(qualitiesProp.value)) {
        for (let qObj of qualitiesProp.value.elements) {
          if (!t.isObjectExpression(qObj)) continue;

          let nameProp = qObj.properties.find(p => p.key && (p.key.name === 'name' || p.key.value === 'name'));
          let hubProp = qObj.properties.find(p => p.key && (p.key.name === 'hubcloud' || p.key.value === 'hubcloud'));
          let linkProp = qObj.properties.find(p => p.key && (p.key.name === 'link' || p.key.value === 'link'));

          if (hubProp && hubProp.value.value && hubProp.value.value.includes('hubcloud')) {
            const qName = nameProp ? nameProp.value.value : 'Zip';
            const freshLink = await extractAnimeDirectLink(page, hubProp.value.value);

            if (freshLink) {
              if (linkProp) {
                linkProp.value = t.stringLiteral(freshLink);
              } else {
                qObj.properties.push(t.objectProperty(t.identifier('link'), t.stringLiteral(freshLink)));
              }
              totalInjections++;
              console.log(`  ✅ Injected Season Zip Link [${qName}]`);
            }
          }
        }
      }

      // 2. Episode Wise Links
      const episodesProp = seasonObj.properties.find(p => p.key && (p.key.name === 'episodes' || p.key.value === 'episodes'));
      if (episodesProp && t.isArrayExpression(episodesProp.value)) {
        for (let epObj of episodesProp.value.elements) {
          if (!t.isObjectExpression(epObj)) continue;

          const epTitleProp = epObj.properties.find(p => p.key && (p.key.name === 'title' || p.key.value === 'title'));
          const epTitle = epTitleProp ? epTitleProp.value.value : 'Episode';

          const hubcloudLinksProp = epObj.properties.find(p => p.key && (p.key.name === 'hubcloudLinks' || p.key.value === 'hubcloudLinks'));
          let linksProp = epObj.properties.find(p => p.key && (p.key.name === 'links' || p.key.value === 'links'));

          // Option A: Standard hubcloudLinks Object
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
                const freshLink = await extractAnimeDirectLink(page, hubUrl);

                if (freshLink) {
                  let existingResProp = linksProp.value.properties.find(p => p.key && (p.key.name === resKey || p.key.value === resKey));
                  if (existingResProp) {
                    existingResProp.value = t.stringLiteral(freshLink);
                  } else {
                    linksProp.value.properties.push(t.objectProperty(t.stringLiteral(resKey), t.stringLiteral(freshLink)));
                  }
                  totalInjections++;
                  console.log(`  ✅ Injected Episode Link [${epTitle} - ${resKey}]`);
                }
              }
            }
          } 
          // Option B: Hubcloud URL inside links Object
          else if (linksProp && t.isObjectExpression(linksProp.value)) {
            for (let linkSubProp of linksProp.value.properties) {
              const resKey = linkSubProp.key.name || linkSubProp.key.value;
              const currentUrl = linkSubProp.value.value;

              if (currentUrl && currentUrl.includes('hubcloud')) {
                console.log(`  🎬 Episode [${epTitle}] -> Quality [${resKey}]...`);
                const freshLink = await extractAnimeDirectLink(page, currentUrl);

                if (freshLink) {
                  linkSubProp.value = t.stringLiteral(freshLink);
                  totalInjections++;
                  console.log(`  ✅ Injected Episode Link [${epTitle} - ${resKey}]`);
                }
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
    console.log(`\n🎉 SUCCESS: All ${totalInjections} Anime links injected perfectly!`);
  } else {
    console.log("\n⚠️ No Anime links updated.");
  }
}

startAnimeScraper();