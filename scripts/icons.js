const fs = require('node:fs');
const icons =
  'workflow table-2 history circle-help shield-check play arrow-right download upload plus x pencil trash-2 circle-check check chevron-down chevron-left chevron-right chevrons-up-down files type mail list calendar-days map-pin mouse-pointer-2 pause square rotate-ccw circle-alert arrow-down-to-line file-spreadsheet panels-top-left unplug plug lock layers folder-open scan-line wand-sparkles variable sliders-horizontal'.split(
    ' '
  );
const svg = icons
  .map((name) => {
    const src = fs.readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8');
    return (
      '<symbol id="i-' +
      name +
      '" viewBox="0 0 24 24">' +
      src.split(/<svg[^>]*>/)[1].split('</svg>')[0] +
      '</symbol>'
    );
  })
  .join('');
fs.writeFileSync(
  'app/icons.js',
  '// Lucide, see Lucide-LICENSE.txt\ndocument.getElementById("icons").innerHTML=' +
    JSON.stringify(svg) +
    ';\n'
);
