import type { Metadata } from 'next';
import { HomePage } from '@screens/home';

export const metadata: Metadata = { title: { absolute: 'P Simulados' } };

export default function Page() {
  return <HomePage />;
}
