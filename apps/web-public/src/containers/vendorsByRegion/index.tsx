import NextLink from 'next/link';
import { Box, Chip } from '@sinnapi/ui/atoms';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import VendorLanding from '@/components/organisms/vendorLanding';
import { tileRailSx } from '@/components/molecules/categoryTile';
import { getServiceRegions } from '@/lib/queries';
import { titleize } from '@/lib/config/site';
import { vendorsInRegion } from '@/lib/seo/config';
import JsonLd from '@/lib/seo/JsonLd';
import { vendorItemListSchema, webPageGraph } from '@/lib/seo/schema';
import { getVendorsByRegionData } from './hooks/getVendorsByRegionData';

/**
 * Indexable landing page for one service region, in the same shape as the
 * category landing page; sibling regions are a chip rail (regions have no
 * line art).
 */
export default async function VendorsByRegionContainer({ params }: { params: { region: string } }) {
  const [vendors, regions] = await Promise.all([
    getVendorsByRegionData(params.region),
    getServiceRegions(),
  ]);
  const name = regions.find((r) => r.key === params.region)?.name ?? titleize(params.region);

  const rail =
    regions.length > 1 ? (
      <Box component="nav" aria-label="Other regions" sx={[tileRailSx, { px: { xs: 2, sm: 0 } }]}>
        {regions.map((r) => {
          const active = r.key === params.region;
          return (
            <Chip
              key={r.key}
              component={NextLink}
              href={`/vendors/region/${encodeURIComponent(r.key)}`}
              clickable
              icon={<PlaceOutlined />}
              label={r.name}
              color={active ? 'primary' : 'default'}
              variant={active ? 'filled' : 'outlined'}
              aria-current={active ? 'page' : undefined}
              sx={{ flexShrink: 0, height: 40, px: 0.5, fontSize: 15 }}
            />
          );
        })}
      </Box>
    ) : undefined;

  const path = `/vendors/region/${params.region}`;
  const jsonLd = webPageGraph({
    type: 'CollectionPage',
    path,
    name: vendorsInRegion(name),
    description: `Verified event vendors serving ${name} on Sinnapi.`,
    og: { kind: 'region', id: params.region },
    crumbs: [
      { name: 'Vendors', path: '/vendors' },
      { name, path },
    ],
    extra: vendors.length > 0 ? [vendorItemListSchema(vendors, vendorsInRegion(name))] : [],
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <VendorLanding
        eyebrow="Region"
        title={`Vendors in ${name}`}
        subtitle={`Trusted event providers serving ${name}.`}
        vendors={vendors}
        refineHref={`/vendors?region=${encodeURIComponent(params.region)}`}
        rail={rail}
        emptyTitle={`No vendors in ${name} yet`}
      />
    </>
  );
}
