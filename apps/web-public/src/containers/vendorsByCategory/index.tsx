import VendorLanding from '@/components/organisms/vendorLanding';
import CategoryIcon from '@/components/atoms/categoryIcon';
import { CategoryLinkRail } from '@/components/molecules/categoryTile';
import { getRankedCategories } from '@/lib/categories';
import { titleize } from '@/lib/config/site';
import JsonLd from '@/lib/seo/JsonLd';
import { vendorItemListSchema, webPageGraph } from '@/lib/seo/schema';
import { getVendorsByCategoryData } from './hooks/getVendorsByCategoryData';

/**
 * Indexable landing page for one service category. Uses the admin's display
 * name (production calls `decorator` "Decor"), the category's own line art,
 * and a rail of sibling categories so the page is never a dead end.
 */
export default async function VendorsByCategoryContainer({
  params,
}: {
  params: { category: string };
}) {
  const [vendors, categories] = await Promise.all([
    getVendorsByCategoryData(params.category),
    getRankedCategories(),
  ]);
  const name = categories.find((c) => c.key === params.category)?.name ?? titleize(params.category);

  const path = `/vendors/category/${params.category}`;
  const jsonLd = webPageGraph({
    type: 'CollectionPage',
    path,
    name: `${name} vendors in Uganda`,
    description: `Verified ${name.toLowerCase()} vendors on Sinnapi.`,
    og: { kind: 'category', id: params.category },
    crumbs: [
      { name: 'Vendors', path: '/vendors' },
      { name, path },
    ],
    extra: vendors.length > 0 ? [vendorItemListSchema(vendors, `${name} vendors`)] : [],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <VendorLanding
        eyebrow="Category"
        title={name}
        subtitle={`Compare verified ${name.toLowerCase()} providers and request free quotes.`}
        mark={<CategoryIcon categoryKey={params.category} size={68} strokeWidth={1.75} />}
        vendors={vendors}
        refineHref={`/vendors?category=${encodeURIComponent(params.category)}`}
        rail={<CategoryLinkRail categories={categories} activeKey={params.category} />}
        emptyTitle={`No ${name.toLowerCase()} vendors yet`}
      />
    </>
  );
}
