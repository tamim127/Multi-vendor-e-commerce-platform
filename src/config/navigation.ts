import type {
  TopUtilityLink,
  NavigationItem,
  MegaMenuCategory,
  FooterSection,
  MobileBottomNavItem,
} from '@/types/navigation';

export const topUtilityLinks: TopUtilityLink[] = [
  { id: 'seller-portal', label: 'Become a Seller', href: '/seller/register' },
  { id: 'help-center', label: 'Help & Support', href: '/help' },
  { id: 'order-tracking', label: 'Track Order', href: '/orders/track' },
];

export const primaryNavigationLinks: NavigationItem[] = [
  { id: 'deals', label: 'Deals & Clearance', href: '/deals', badge: 'Hot' },
  { id: 'trending', label: 'Trending Today', href: '/trending' },
  { id: 'new-arrivals', label: 'New Arrivals', href: '/new-arrivals' },
  { id: 'brands', label: 'Top Brands', href: '/brands' },
  { id: 'stores', label: 'Verified Stores', href: '/stores' },
];

// Slugs must exist in the seeded category tree (domains/catalog/fixtures/categories.fixture).
export const defaultMegaMenuCategories: MegaMenuCategory[] = [
  {
    id: 'electronics',
    label: 'Electronics',
    href: '/products?category=electronics',
    icon: 'laptop',
    badge: 'Popular',
    columns: [
      {
        id: 'computing',
        title: 'Computers',
        items: [
          { id: 'computers-laptops', label: 'Computers & Laptops', href: '/products?category=computers-laptops' },
          { id: 'laptops', label: 'Laptops', href: '/products?category=laptops' },
          { id: 'ultraportable-laptops', label: 'Ultraportables', href: '/products?category=ultraportable-laptops' },
          { id: 'workstation-ultrabooks', label: 'Workstation Ultrabooks', href: '/products?category=workstation-ultrabooks' },
        ],
      },
      {
        id: 'audio',
        title: 'Audio',
        items: [
          { id: 'audio-headphones', label: 'Audio & Headphones', href: '/products?category=audio-headphones' },
          { id: 'wireless-headphones', label: 'Wireless Headphones', href: '/products?category=wireless-headphones' },
          { id: 'noise-cancelling-headphones', label: 'Noise Cancelling', href: '/products?category=noise-cancelling-headphones' },
        ],
      },
      {
        id: 'displays-mobile',
        title: 'Displays & Mobile',
        items: [
          { id: 'monitors-displays', label: 'Monitors & Displays', href: '/products?category=monitors-displays' },
          { id: 'curved-gaming-monitors', label: 'Curved Gaming Monitors', href: '/products?category=curved-gaming-monitors' },
          { id: 'mobile-accessories', label: 'Mobile Accessories', href: '/products?category=mobile-accessories' },
          { id: 'power-banks', label: 'Power Banks', href: '/products?category=power-banks' },
        ],
      },
    ],
    featured: {
      title: 'Built for serious work',
      description: 'Workstation-class ultrabooks from verified merchants.',
      href: '/products?category=workstation-ultrabooks',
      ctaText: 'Shop ultrabooks',
    },
  },
  {
    id: 'fashion',
    label: 'Fashion',
    href: '/products?category=fashion',
    icon: 'shirt',
    columns: [
      {
        id: 'footwear',
        title: 'Footwear',
        items: [
          { id: 'mens-footwear', label: 'Men\'s Footwear', href: '/products?category=mens-footwear' },
          { id: 'athletic-shoes', label: 'Athletic Shoes', href: '/products?category=athletic-shoes' },
          { id: 'marathon-running-shoes', label: 'Marathon Running', href: '/products?category=marathon-running-shoes' },
        ],
      },
    ],
    featured: {
      title: 'Run further',
      description: 'Race-ready footwear for your next personal best.',
      href: '/products?category=marathon-running-shoes',
      ctaText: 'Shop running',
    },
  },
  {
    id: 'home-living',
    label: 'Home & Living',
    href: '/products?category=home-living',
    icon: 'home',
    columns: [
      {
        id: 'office',
        title: 'Office',
        items: [
          { id: 'office-furniture', label: 'Office Furniture', href: '/products?category=office-furniture' },
          { id: 'ergonomic-seating', label: 'Ergonomic Seating', href: '/products?category=ergonomic-seating' },
        ],
      },
    ],
    featured: {
      title: 'Sit better',
      description: 'Ergonomic seating for long days at the desk.',
      href: '/products?category=ergonomic-seating',
      ctaText: 'Shop seating',
    },
  },
];

export const defaultFooterSections: FooterSection[] = [
  {
    id: 'customer-care',
    title: 'Customer Experience',
    links: [
      { id: 'help', label: 'Help & Documentation', href: '/help' },
      { id: 'track-order', label: 'Track Order', href: '/orders/track' },
      { id: 'returns', label: 'Returns & Refunds', href: '/returns' },
      { id: 'shipping-policy', label: 'Shipping Information', href: '/shipping' },
      { id: 'contact', label: 'Contact Support', href: '/contact' },
    ],
  },
  {
    id: 'marketplace',
    title: 'Marketplace Ecosystem',
    links: [
      { id: 'about-us', label: 'About Our Platform', href: '/about' },
      { id: 'verified-stores', label: 'Verified Merchant Registry', href: '/stores' },
      { id: 'sustainability', label: 'Sustainable Commerce Pledge', href: '/sustainability' },
      { id: 'careers', label: 'Careers & Team', href: '/careers', badge: 'Hiring' },
      { id: 'press', label: 'Newsroom & Press', href: '/press' },
    ],
  },
  {
    id: 'seller-solutions',
    title: 'Sell & Partner',
    links: [
      { id: 'become-seller', label: 'Start Selling Today', href: '/seller/register' },
      { id: 'seller-hub', label: 'Seller Resource Hub', href: '/seller/hub' },
      { id: 'fulfillment', label: 'Marketplace Logistics Network', href: '/seller/fulfillment' },
      { id: 'b2b-wholesale', label: 'Wholesale & Enterprise B2B', href: '/wholesale' },
      { id: 'affiliates', label: 'Affiliate Program', href: '/affiliates' },
    ],
  },
  {
    id: 'governance',
    title: 'Security & Legal',
    links: [
      { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
      { id: 'terms', label: 'Terms of Service', href: '/terms' },
      { id: 'compliance', label: 'Compliance & Consumer Rights', href: '/compliance' },
      { id: 'security', label: 'Platform Security Architecture', href: '/security' },
      { id: 'cookies', label: 'Cookie Settings', href: '/cookies' },
    ],
  },
];

export const mobileBottomNavItems: MobileBottomNavItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: 'home' },
  { id: 'categories', label: 'Categories', href: '/categories', icon: 'categories' },
  { id: 'search', label: 'Search', href: '/search', icon: 'search' },
  { id: 'wishlist', label: 'Wishlist', href: '/wishlist', icon: 'wishlist' },
  { id: 'cart', label: 'Cart', href: '/cart', icon: 'cart' },
];
