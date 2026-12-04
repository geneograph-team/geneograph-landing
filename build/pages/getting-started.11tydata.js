export default {
    eleventyComputed: {
        permalink: (data) => data.siteEdition === 'redesign' && data.buildMode === 'local-test'
            ? data.locale.prefix + 'getting-started/index.html'
            : false
    }
};
