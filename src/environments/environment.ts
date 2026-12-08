/**
 * Supabase > Project Settings > API Keys.
 * A "Publishable key" pode ficar pública: quem protege os dados são as
 * regras (RLS) de supabase/setup.sql e supabase/testers.sql.
 * NUNCA coloque aqui a "Secret key" / "service_role".
 */
export const environment = {
  supabase: {
    url: 'https://dlczgoullqwcdrqgymro.supabase.co',
    chavePublica: 'sb_publishable_95whMk7dFwlVhduHnvdBow_wMB0k0GM',
  },
};
