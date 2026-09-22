/**
 * Groasis — Pantalla principal `/` (M0 scaffold + M1 hero funcional).
 *
 * Composición según `screens.md`: Hero + Header + Explorer + B2B/Footer.
 * La page (server) lee los `searchParams` y los pasa al Hero como
 * `initialFilters`: así el H1 y los filtros salen en el HTML inicial (SSR,
 * sin `useSearchParams` ni `<Suspense>` en el cliente). El Hero mantiene ese
 * estado y escribe los cambios a la URL con `router.replace` (única fuente
 * de verdad).
 *
 * Nota: leer `searchParams` vuelve a `/` dinámica (render por request en vez
 * de estática). Es el trade-off esperado para una pantalla con filtros en
 * URL (requirements §149, decisions §38: SSR híbrido en páginas públicas).
 */

import Explorer from '@/components/organisms/Explorer';
import Hero from '@/components/organisms/Hero';
import SiteFooter from '@/components/organisms/SiteFooter';
import SiteHeader from '@/components/organisms/SiteHeader';
import { parseHeroFilters, type HeroFilters } from '@/lib/hero-params';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Normaliza los `searchParams` de Next (string | string[] | undefined) a URLSearchParams. */
function toURLSearchParams(raw: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined) params.append(key, item);
      }
    } else if (value !== undefined) {
      params.set(key, value);
    }
  }
  return params;
}

export default async function HomePage({
  searchParams,
}: HomePageProps): Promise<React.JSX.Element> {
  const initialFilters: HeroFilters = parseHeroFilters(toURLSearchParams(await searchParams));
  return (
    <main data-testid="home-page" style={{ maxWidth: '100%', overflowX: 'clip' }}>
      <Hero initialFilters={initialFilters} />
      <SiteHeader />
      <Explorer />
      <SiteFooter />
    </main>
  );
}
