const fs = require('fs');
const path = require('path');
const readline = require('readline');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const dataPath = path.join(__dirname, 'js', 'data.js');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function searchMovie() {
  rl.question('\n🔍 Movie ya Show ka naam (Title) search karo: ', (query) => {
    if (!query || query.trim() === '') {
      console.log('⚠️ Kripya valid title enter karein!');
      return searchMovie();
    }

    try {
      const rawCode = fs.readFileSync(dataPath, 'utf8');
      
      // Parse code into AST to accurately target movie objects
      const ast = parser.parse(rawCode, {
        sourceType: "module",
        plugins: ["jsx"]
      });

      const searchTerm = query.toLowerCase().trim();
      let matches = [];

      traverse(ast, {
        ObjectExpression(pathNode) {
          let movieTitle = null;
          let movieId = null;
          let movieType = null;

          pathNode.node.properties.forEach(p => {
            if (p.key && (p.key.name === 'title' || p.key.value === 'title') && p.value && p.value.value) {
              movieTitle = p.value.value;
            }
            if (p.key && (p.key.name === 'id' || p.key.value === 'id') && p.value && p.value.value) {
              movieId = p.value.value;
            }
            if (p.key && (p.key.name === 'type' || p.key.value === 'type') && p.value && p.value.value) {
              movieType = p.value.value;
            }
          });

          // Match found (Case-insensitive partial match)
          if (movieTitle && movieTitle.toLowerCase().includes(searchTerm)) {
            const lineNo = pathNode.node.loc ? pathNode.node.loc.start.line : 'Unknown';
            matches.push({ title: movieTitle, id: movieId, type: movieType, line: lineNo });
          }
        }
      });

      if (matches.length > 0) {
        console.log(`\n✨ Mil gayi ${matches.length} matching movies/shows:\n`);
        matches.forEach((m, index) => {
          console.log(`----------------------------------------`);
          console.log(`📌 Result #${index + 1}`);
          console.log(`   🎬 Title : ${m.title}`);
          console.log(`   🆔 ID    : ${m.id}`);
          console.log(`   📂 Type  : ${m.type || 'N/A'}`);
          console.log(`   📍 Line  : 🟢 Line Number ${m.line} par hai data.js me`);
        });
        console.log(`----------------------------------------`);
      } else {
        console.log(`❌ Is naam se koi movie ya show nahi mila: "${query}"`);
      }

    } catch (err) {
      console.error('❌ Error parsing data.js:', err.message);
    }

    // Dobara search karne ke liye option
    rl.question('\nKya aur search karna chahte ho? (y/n): ', (answer) => {
      if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
        searchMovie();
      } else {
        console.log('👋 Alvida! Happy coding.');
        rl.close();
      }
    });
  });
}

console.log("🚀 Lurus TV - Quick Movie & Show Finder Started...");
searchMovie();