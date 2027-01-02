import { PageTransition } from '@/components/motion/page-transition';

export default function Template({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <PageTransition>{children}</PageTransition>;
}
