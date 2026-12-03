export default {
    eleventyComputed: {
        permalink: (data) => data.siteEdition === 'redesign'
            ? data.locale.prefix + 'about/index.html'
            : false
    }
};
