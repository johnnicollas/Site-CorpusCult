const fs = require('fs');

const data = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

const score = data.categories.performance.score * 100;
console.log(`Performance Score: ${score}\n`);

console.log('--- Failed Audits ---');
const audits = data.audits;
for (const key in audits) {
  const audit = audits[key];
  if (audit.score !== null && audit.score < 1 && audit.scoreDisplayMode !== 'notApplicable' && audit.scoreDisplayMode !== 'informative') {
    console.log(`\n[${audit.score}] ${audit.title}`);
    console.log(`  ${audit.description}`);
    if (audit.displayValue) {
      console.log(`  Impact: ${audit.displayValue}`);
    }
    if (audit.details && audit.details.items && audit.details.items.length > 0) {
      console.log('  Items:');
      audit.details.items.slice(0, 3).forEach(item => {
        if (item.url) console.log(`    - ${item.url}`);
        else if (item.node && item.node.selector) console.log(`    - ${item.node.selector}`);
      });
    }
  }
}
