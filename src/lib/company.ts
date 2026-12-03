import { Pool } from "pg";

type CompanyDetails = {
  nameEn: string;
  nameZh: string;
  addressEn: string;
  addressZh: string;
  navbarColor: string | null;
};

export type CompanyInfo = CompanyDetails & { logoVersion: string | null };
type CompanyLogo = { bytes: Buffer; mime: string };

export const emptyCompany: CompanyInfo = {
  nameEn: "",
  nameZh: "",
  addressEn: "",
  addressZh: "",
  navbarColor: null,
  logoVersion: null,
};

let pool: Pool | undefined;
let schemaReady: Promise<unknown> | undefined;

export function companyStorageConfigured() {
  return Boolean(process.env.COMPANY_DATABASE_URL || process.env.PGHOST);
}

async function companyDb() {
  if (!companyStorageConfigured()) {
    throw new Error("Company PostgreSQL connection is not configured");
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.COMPANY_DATABASE_URL,
      connectionTimeoutMillis: 2000,
      statement_timeout: 5000,
      max: 4,
    });
    pool.on("error", (error) => console.error("Idle company database connection failed", error));
  }
  schemaReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS company (
      id integer PRIMARY KEY CHECK (id = 1),
      name_en text NOT NULL DEFAULT '',
      name_zh text NOT NULL DEFAULT '',
      address_en text NOT NULL DEFAULT '',
      address_zh text NOT NULL DEFAULT '',
      navbar_color text CHECK (navbar_color ~ '^#[0-9a-fA-F]{6}$'),
      logo bytea,
      logo_mime text
    )
  `).catch((error) => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
  return pool;
}

export async function getCompanyInfo(): Promise<CompanyInfo> {
  const db = await companyDb();
  const { rows } = await db.query<CompanyInfo>(`
    SELECT name_en AS "nameEn", name_zh AS "nameZh",
           address_en AS "addressEn", address_zh AS "addressZh",
           navbar_color AS "navbarColor", md5(logo) AS "logoVersion"
    FROM company WHERE id = 1
  `);
  return rows[0] ?? emptyCompany;
}

export async function getCompanyLogo(): Promise<CompanyLogo | undefined> {
  const db = await companyDb();
  const { rows } = await db.query<CompanyLogo>(
    "SELECT logo AS bytes, logo_mime AS mime FROM company WHERE id = 1 AND logo IS NOT NULL"
  );
  return rows[0];
}

export async function saveCompanyInfo(details: CompanyDetails, logo: CompanyLogo | null, removeLogo: boolean) {
  const db = await companyDb();
  await db.query(`
    INSERT INTO company (id, name_en, name_zh, address_en, address_zh, navbar_color, logo, logo_mime)
    VALUES (1, $1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (id) DO UPDATE SET
      name_en = EXCLUDED.name_en,
      name_zh = EXCLUDED.name_zh,
      address_en = EXCLUDED.address_en,
      address_zh = EXCLUDED.address_zh,
      navbar_color = EXCLUDED.navbar_color,
      logo = CASE WHEN $8 THEN NULL ELSE COALESCE(EXCLUDED.logo, company.logo) END,
      logo_mime = CASE WHEN $8 THEN NULL ELSE COALESCE(EXCLUDED.logo_mime, company.logo_mime) END
  `, [details.nameEn, details.nameZh, details.addressEn, details.addressZh,
    details.navbarColor, logo?.bytes ?? null, logo?.mime ?? null, removeLogo]);
}
