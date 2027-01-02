// Enable destinations only after their localized pages or sections exist.
const resources = [
    { key: 'help', route: 'help', available: true },
    { key: 'gettingStarted', route: 'getting-started', available: true },
    { key: 'whatsNew', route: 'whats-new', available: false }
];

// Feature stories: listed in the Product menu and the footer, and linked to each other.
const stories = [
    { key: 'charts', route: 'family-tree-charts' },
    { key: 'research', route: 'organize-genealogy-research' },
    { key: 'agents', route: 'ai-genealogy-software' }
];

export const navigation = {
    overview: 'workspace',
    discover: 'discover',
    earlyAccess: 'early-access',
    plannedResources: resources,
    stories,
    storyRoutes: stories.map(item => item.route),
    // Every page here is published and listed in the sitemap.
    resources: [...resources.filter(item => item.available), ...stories],
    gettingStarted: resources.find(item => item.key === 'gettingStarted' && item.available)?.route ?? null,
    help: resources.find(item => item.key === 'help' && item.available)?.route ?? null,
    about: 'about'
};
