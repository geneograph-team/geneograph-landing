// Enable destinations only after their localized pages or sections exist.
export const navigation = {
    product: [
        { key: 'overview', anchor: 'workspace' },
        { key: 'build', anchor: 'workspace' },
        { key: 'organize', anchor: 'organize' },
        { key: 'connect', anchor: 'connect' },
        { key: 'visualize', anchor: 'geneograph' }
    ],
    discover: 'discover',
    researchGroup: 'research-group',
    // #31–#34 enable the completed About and resource pages here.
    plannedResources: [
        { key: 'help', route: 'help' },
        { key: 'gettingStarted', route: 'getting-started' },
        { key: 'whatsNew', route: 'whats-new' }
    ],
    resources: [],
    about: null
};
