export const SITE_CONFIG = {
  brandName: 'Kos Rindang',
  fullBrandName: 'Kos Rindang Tarakan',
  tagline: 'Hunian Asri. Hidup Lebih Nyaman.',
  city: 'Tarakan, Kalimantan Utara',
  adminWaNumber: '6282256699705',
  adminWaDisplay: '+62 822-5669-9705',
  googleMapsUrl: 'https://maps.app.goo.gl/HHKk9fqY3f4UV3zp6',
  googleMapsEmbedUrl:
    'https://maps.google.com/maps?q=3.315484,117.6015712&z=16&output=embed',
  activeTenantsCount: 40,
} as const

export const IS_MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true'
