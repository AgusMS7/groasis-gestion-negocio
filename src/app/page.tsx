/**
 * Groasis — Pantalla principal `/` (M0 scaffold + M1 hero funcional + M2 header).
 *
 * Composición según `screens.md`: Header + Hero + Explorer + B2B/Footer.
 * El header va PRIMERO en el DOM (fijo) y el hero debajo a bleed completo:
 * así el header transparente se apoya sobre la foto y se solidifica al
 * scrollear (morph M2). La page (server) lee los `searchParams` y la sesión
 * (`auth()`), y los pasa como props iniciales: el H1 y los filtros salen en
 * el HTML inicial (SSR, sin `useSearchParams` ni `<Suspense>` en el cliente)
 * y el header refleja la sesión real sin `SessionProvider`.
 *
 * Nota: leer `searchParams` vuelve a `/` dinámica (render por request en vez
 * de estática). Es el trade-off esperado para una pantalla con filtros en
 * URL (requirements §149, decisions §38: SSR híbrido en páginas públicas).
 *
 * **`?oauth=pending` NO se resuelve acá.** Ese marcador lo pone el fallback del
 * popup de OAuth (architecture.md §5.6 paso 8) y lo resuelve el propio modal,
 * en el cliente, al montar: la cookie del pendiente es httpOnly y se lee con
 * la Server Action `getOAuthPending()`. Pasarla por props desde acá obligaría a
 * atravesar tres componentes para entregar un dato que el modal puede pedir
 * solo. Ver la cabecera de `components/organisms/auth/AuthModal.tsx`.
 */

import ExplorerZone from '@/components/organisms/explorer/ExplorerZone';
import Hero from '@/components/organisms/Hero';
import SiteFooter from '@/components/organisms/SiteFooter';
import SiteHeader from '@/components/organisms/SiteHeader';
import { auth } from '@/lib/auth';
import { parseHeroFilters, type HeroFilters } from '@/lib/hero-params';
import { listarLocales, runMockSearch, serviciosElegidosDe } from '@/lib/mock';
import { aEntradaMock } from '@/lib/mock/search-input';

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
  const session = await auth();
  /* La búsqueda corre ACÁ (servidor): el Explorer es presentacional y recibe
     el resultado. En Fase 2, esta corrida pasa a ser la query real sin tocar
     el componente (regla 1:1). */
  const respuesta = runMockSearch(aEntradaMock(initialFilters));
  /* Las sugerencias de "Buscar local" se resuelven ACÁ (servidor) y viajan
     como prop: el header es cliente y, si importara `@/lib/mock`, el dataset
     entero (locales, horarios, precios) viajaría al bundle de todos los
     visitantes (docs/drafts.md, 2026-11-16). En Fase 2 es la query real: la
     forma de la prop no cambia. */
  const nombresLocales = listarLocales().map((local) => local.name);
  return (
    <main data-testid="home-page" style={{ maxWidth: '100%', overflowX: 'clip' }}>
      <SiteHeader
        initialFilters={initialFilters}
        session={session?.user ?? null}
        nombresLocales={nombresLocales}
      />
      <Hero initialFilters={initialFilters} />
      <ExplorerZone
        respuesta={respuesta}
        serviciosElegidos={serviciosElegidosDe(initialFilters.servicios)}
        local={initialFilters.local}
      />
      <SiteFooter />
    </main>
  );
}
