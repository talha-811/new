import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import type { ServiceDTO, SiteSettingDTO } from './types';
import { DEFAULT_SITE_SETTINGS } from './seed-data';

const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

export function resolveDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    undefined
  );
}

function shouldUseSsl(connectionString: string): boolean {
  if (
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable')
  ) {
    return false;
  }
  return true;
}

export function getPool(): Pool {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not configured. Connect a PostgreSQL database (Neon, Supabase, or Vercel Postgres).'
    );
  }

  if (!globalForDb.pgPool) {
    globalForDb.pgPool = new Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString)
        ? { rejectUnauthorized: false }
        : undefined,
      max: 5,
    });
  }

  return globalForDb.pgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function getCatalogFromDb(): Promise<{
  services: ServiceDTO[];
  settings: SiteSettingDTO;
}> {
  const [svcRes, subRes, prodRes, setRes] = await Promise.all([
    query<{
      id: string;
      name: string;
      slug: string;
      description: string;
      icon: string;
      sortOrder: number;
    }>(
      `SELECT "id", "name", "slug", "description", "icon", "sortOrder"
       FROM "Service"
       ORDER BY "sortOrder" ASC, "createdAt" ASC`
    ),
    query<{
      id: string;
      name: string;
      slug: string;
      description: string;
      sortOrder: number;
      serviceId: string;
    }>(
      `SELECT "id", "name", "slug", "description", "sortOrder", "serviceId"
       FROM "Subcategory"
       ORDER BY "sortOrder" ASC, "createdAt" ASC`
    ),
    query<{
      id: string;
      name: string;
      slug: string;
      description: string;
      packaging: string;
      features: string[] | null;
      imageUrl: string;
      isFeatured: boolean;
      sortOrder: number;
      subcategoryId: string;
    }>(
      `SELECT "id", "name", "slug", "description", "packaging", "features",
              "imageUrl", "isFeatured", "sortOrder", "subcategoryId"
       FROM "Product"
       ORDER BY "sortOrder" ASC, "createdAt" ASC`
    ),
    query<SiteSettingDTO>(
      `SELECT "id", "companyName", "tagline", "whatsappNumber",
              "whatsappMessage", "address", "googleMapsUrl", "email"
       FROM "SiteSetting"
       WHERE "id" = 'default'
       LIMIT 1`
    ),
  ]);

  const prodsBySub = new Map<string, ServiceDTO['subcategories'][number]['products']>();
  for (const p of prodRes.rows) {
    const list = prodsBySub.get(p.subcategoryId) ?? [];
    list.push({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description ?? '',
      packaging: p.packaging ?? '',
      features: Array.isArray(p.features) ? p.features : [],
      imageUrl: p.imageUrl ?? '',
      isFeatured: Boolean(p.isFeatured),
      sortOrder: p.sortOrder ?? 0,
      subcategoryId: p.subcategoryId,
    });
    prodsBySub.set(p.subcategoryId, list);
  }

  const subsBySvc = new Map<string, ServiceDTO['subcategories']>();
  for (const sub of subRes.rows) {
    const list = subsBySvc.get(sub.serviceId) ?? [];
    list.push({
      id: sub.id,
      name: sub.name,
      slug: sub.slug,
      description: sub.description ?? '',
      sortOrder: sub.sortOrder ?? 0,
      serviceId: sub.serviceId,
      products: prodsBySub.get(sub.id) ?? [],
    });
    subsBySvc.set(sub.serviceId, list);
  }

  const services: ServiceDTO[] = svcRes.rows.map((svc) => ({
    id: svc.id,
    name: svc.name,
    slug: svc.slug,
    description: svc.description ?? '',
    icon: svc.icon ?? 'layers',
    sortOrder: svc.sortOrder ?? 0,
    subcategories: subsBySvc.get(svc.id) ?? [],
  }));

  const settings = setRes.rows[0] ?? DEFAULT_SITE_SETTINGS;

  return { services, settings };
}
