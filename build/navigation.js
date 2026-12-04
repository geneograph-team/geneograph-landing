// Enable destinations only after their localized pages or sections exist.
const resources = [
    { key: 'help', route: 'help', available: true },
    { key: 'gettingStarted', route: 'getting-started', available: true },
    { key: 'whatsNew', route: 'whats-new', available: false }
];

export const navigation = {
    product: [
        { key: 'overview', anchor: 'workspace' },
        { key: 'build', anchor: 'build' },
        { key: 'organize', anchor: 'organize' },
        { key: 'connect', anchor: 'connect' },
        { key: 'visualize', anchor: 'geneograph' }
    ],
    discover: 'discover',
    researchGroup: 'research-group',
    // #31–#34 enable the completed About and resource pages here.
    plannedResources: resources,
    resources: resources.filter(item => item.available),
    gettingStarted: resources.find(item => item.key === 'gettingStarted' && item.available)?.route ?? null,
    help: resources.find(item => item.key === 'help' && item.available)?.route ?? null,
    about: 'about'
};
