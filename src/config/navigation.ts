export interface NavItem {
  href: string;
  label: string;
  active?: boolean;
  soon?: boolean;
}

export const navigation: NavItem[] = [
  { href: '/', label: 'Currency', active: true },
  { href: '/flights', label: 'Flights', soon: true },
  { href: '/stays', label: 'Stays', soon: true },
];