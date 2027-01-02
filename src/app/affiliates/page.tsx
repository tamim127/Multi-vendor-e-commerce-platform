import { permanentRedirect } from 'next/navigation';

export default function AffiliatesRedirect(): never {
  permanentRedirect('/affiliate');
}
