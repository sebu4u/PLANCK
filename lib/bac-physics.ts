import papers from './bac-physics.json'

export const physicsPapers = papers.map(({ year, name, subiect, barem }, order_index) => ({
    id: 'fizica-' + year + '-' + name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    year, name, order_index, subiect, barem,
}))
