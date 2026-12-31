const path = require('node:path');

// Docusaurus adds plugin namespaces in async completion order. Sorting only
// those keys keeps main.js and its HTML references stable without reordering UI data.
module.exports = function stableGlobalData({generatedFilesDir}) {
  return {
    name: 'stable-global-data',
    configureWebpack() {
      return {
        module: {
          rules: [{
            test: path.join(generatedFilesDir, 'globalData.json'),
            type: 'json',
            parser: {
              parse(source) {
                const data = JSON.parse(source);
                return Object.fromEntries(Object.keys(data).sort().map(key => [key, data[key]]));
              },
            },
          }],
        },
      };
    },
  };
};
