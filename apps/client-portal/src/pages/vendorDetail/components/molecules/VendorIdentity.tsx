import { Link as RouterLink } from 'react-router-dom';
import { Link, Rating, Typography } from '@sinnapi/ui';
import {
  FollowButton,
  ProfileBanner,
  ProfileStat,
  useAuthorProfile,
  type PostAuthor,
} from '@sinnapi/ui/posts';
import VerifiedIcon from '@mui/icons-material/Verified';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { authorPostsPath } from '@/lib/postsLinks';
import type { VendorDetailModel } from '@/lib/types';

/**
 * Who this is, on the shared ProfileBanner (the same header the posts pages
 * use): logo over a soft gold banner, name with the verified mark, category,
 * city and rating, follower and post counts, and Follow.
 *
 * The one block that sits above the tabs and never changes with them. Whichever
 * section a visitor is reading — a calendar, a price table, a wall of photos —
 * the page has to keep saying whose it is, and a heading that disappears when
 * you switch tabs makes a page that could be about anyone.
 *
 * Request quote is deliberately NOT repeated here: the engage panel beside
 * (or, on a phone, right under) this block owns it, so the page has exactly
 * one primary action.
 *
 * Counts and Follow come from the posts kit's author read. Until it answers,
 * or if it fails, the banner simply shows without them.
 */
export default function VendorIdentity({
  vendor,
  onShowPosts,
}: {
  vendor: VendorDetailModel;
  onShowPosts: () => void;
}) {
  const author: PostAuthor = {
    kind: 'vendor',
    id: vendor.id,
    name: vendor.business_name,
    avatar_url: vendor.primary_image_url ?? vendor.profile_image_url,
    slug: vendor.slug,
    official: false,
    listed: true,
  };
  const profile = useAuthorProfile('vendor', vendor.id).data;
  const followersPath = `${authorPostsPath(author)}?tab=followers`;

  return (
    <ProfileBanner
      author={author}
      badge={<VerifiedIcon color="primary" titleAccess="Verified vendor" sx={{ flexShrink: 0 }} />}
      facts={[
        profile?.details?.category ?? null,
        vendor.base_city ? (
          <>
            <PlaceOutlinedIcon sx={{ fontSize: 18 }} aria-hidden />
            {vendor.base_city}
          </>
        ) : null,
        vendor.review_count > 0 ? (
          <>
            <Rating value={vendor.avg_rating} precision={0.5} size="small" readOnly />
            <Typography component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
              {Number(vendor.avg_rating).toFixed(1)}
            </Typography>
            ({vendor.review_count} {vendor.review_count === 1 ? 'review' : 'reviews'})
          </>
        ) : (
          'No reviews yet'
        ),
      ]}
      stats={
        profile
          ? [
              profile.follower_count != null ? (
                <Link component={RouterLink} to={followersPath} underline="hover" color="inherit">
                  <ProfileStat value={profile.follower_count} one="follower" />
                </Link>
              ) : null,
              <Link
                key="posts"
                component="button"
                type="button"
                onClick={onShowPosts}
                underline="hover"
                color="inherit"
                sx={{ font: 'inherit', verticalAlign: 'baseline' }}
              >
                <ProfileStat value={profile.post_count} one="post" />
              </Link>,
            ]
          : []
      }
      actions={
        profile && !profile.viewer.is_me && !profile.viewer.blocked ? (
          <FollowButton
            kind="vendor"
            id={vendor.id}
            following={profile.viewer.following}
            name={vendor.business_name}
            size="medium"
          />
        ) : undefined
      }
    />
  );
}
