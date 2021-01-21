module.exports = {
    packages: {
      '@ionic-native/core': {
        ignorableDeepImportMatchers: [
          /rxjs\//,
        ]
      },
    },
  };