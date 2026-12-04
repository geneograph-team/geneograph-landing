export default {
    eleventyComputed: {
        permalink: (data) => data.siteEdition === 'redesign'
            ? data.locale.prefix + 'help/index.html'
            : false
    }
};
