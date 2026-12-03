// Change productionEdition only in the separately approved relaunch PR (#22).
export const productionEdition = 'legacy';

export function selectEdition(mode, requested)
{
    if (!['production', 'local-test'].includes(mode))
        throw new Error('Choose production or local-test');
    const edition = requested ?? (mode === 'production' ? productionEdition : 'redesign');
    if (!['legacy', 'redesign'].includes(edition))
        throw new Error('Choose legacy or redesign');
    return edition;
}
