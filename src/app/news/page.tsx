import { permanentRedirect } from 'next/navigation';

export default function NewsRedirect(): never {
  permanentRedirect('/press');
}
