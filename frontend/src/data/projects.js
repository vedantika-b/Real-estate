export const sampleProjects = [
  {
    id: 'sample-aster-grove',
    slug: 'sample-aster-grove',
    name: 'Aster Grove',
    developer_name: 'Aster Living',
    developerSlug: 'aster-living',
    description: 'A contemporary residential community planned around landscaped courtyards, everyday convenience and easy access to Whitefield.',
    city: 'Bengaluru',
    locality: 'Whitefield',
    status: 'under_construction',
    price_from: 10800000,
    price_to: 18500000,
    possession_date: '2027-12-01',
    configurations: ['2 BHK', '3 BHK'],
    amenities: ['Clubhouse', 'Swimming pool', 'Gym', 'Landscaped garden'],
    images: ['photo-1600607687939-ce8a6c25118c', 'photo-1600210492486-724fe5c67fb0'],
    sample: true,
  },
  {
    id: 'sample-olive-courtyard',
    slug: 'sample-olive-courtyard',
    name: 'The Olive Courtyard',
    developer_name: 'Olive Habitat',
    developerSlug: 'olive-habitat',
    description: 'A low-density collection of spacious homes with generous light, quiet shared greens and connected city access.',
    city: 'Hyderabad',
    locality: 'Kokapet',
    status: 'upcoming',
    price_from: 21000000,
    price_to: 38500000,
    possession_date: '2028-06-01',
    configurations: ['3 BHK', '4 BHK'],
    amenities: ['Courtyard', 'Fitness studio', 'Kids play area', 'EV charging'],
    images: ['photo-1600607687920-4e2a09cf159d', 'photo-1600566753086-00f18fb6b3ea'],
    sample: true,
  },
  {
    id: 'sample-serein-park',
    slug: 'sample-serein-park',
    name: 'Serein at the Park',
    developer_name: 'Northstar Homes',
    developerSlug: 'northstar-homes',
    description: 'Ready-to-move residences set beside a landscaped park, with thoughtfully planned shared spaces for families.',
    city: 'Pune',
    locality: 'Baner',
    status: 'ready_to_move',
    price_from: 9400000,
    price_to: 16200000,
    possession_date: '2026-03-01',
    configurations: ['2 BHK', '3 BHK'],
    amenities: ['Park', 'Community hall', 'Gym', 'Covered parking'],
    images: ['photo-1600210492486-724fe5c67fb0', 'photo-1600607687939-ce8a6c25118c'],
    sample: true,
  },
];

export const sampleDevelopers = [
  {
    id: 'sample-aster-living',
    slug: 'aster-living',
    name: 'Aster Living',
    about: 'A sample developer profile focused on considered homes and well-connected neighbourhoods.',
    city: 'Bengaluru',
    cover_image_url: sampleProjects[0].images[0],
    projectIds: ['sample-aster-grove'],
    sample: true,
  },
  {
    id: 'sample-olive-habitat',
    slug: 'olive-habitat',
    name: 'Olive Habitat',
    about: 'A sample developer profile built around calm residential communities and shared green spaces.',
    city: 'Hyderabad',
    cover_image_url: sampleProjects[1].images[0],
    projectIds: ['sample-olive-courtyard'],
    sample: true,
  },
  {
    id: 'sample-northstar-homes',
    slug: 'northstar-homes',
    name: 'Northstar Homes',
    about: 'A sample developer profile highlighting practical layouts and neighbourhood amenities.',
    city: 'Pune',
    cover_image_url: sampleProjects[2].images[0],
    projectIds: ['sample-serein-park'],
    sample: true,
  },
];

export function getSampleProjectImage(image, width = 900) {
  if (!image) return '';
  if (image.startsWith('photo-')) return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;
  return image;
}

export function formatProjectStatus(status = '') {
  const statuses = {
    published: 'Featured',
    upcoming: 'Upcoming',
    under_construction: 'Under construction',
    ready_to_move: 'Ready to move',
  };
  return statuses[status] || status.replaceAll('_', ' ');
}
