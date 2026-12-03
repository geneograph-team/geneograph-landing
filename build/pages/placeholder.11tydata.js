export default {
    eleventyComputed: {
        permalink: data => data.siteEdition === 'redesign' ? data.item.locale.prefix + data.item.route + '/index.html' : false
    }
};
