import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata("Faire sa demande", "Présentez les besoins scolaires de votre enfant et demandez un accompagnement Tuto+.", '/inscription', false);
export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
