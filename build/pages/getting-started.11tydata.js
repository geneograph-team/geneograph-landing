export default {
    eleventyComputed: {
        permalink: (data) => data.siteEdition === 'redesign'
            ? data.locale.prefix + 'getting-started/index.html'
            : false
    }
};
