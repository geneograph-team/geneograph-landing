export default {
    eleventyComputed: {
        permalink: (data) => data.siteEdition === 'redesign' && data.buildMode === 'local-test'
            ? data.locale.prefix + 'design-system/index.html'
            : false
    }
};
