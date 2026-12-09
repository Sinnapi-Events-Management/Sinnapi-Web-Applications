import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined';
import BackHandOutlined from '@mui/icons-material/BackHandOutlined';
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import ChairOutlined from '@mui/icons-material/ChairOutlined';
import ChildCareOutlined from '@mui/icons-material/ChildCareOutlined';
import ChurchOutlined from '@mui/icons-material/ChurchOutlined';
import CleaningServicesOutlined from '@mui/icons-material/CleaningServicesOutlined';
import ContentCutOutlined from '@mui/icons-material/ContentCutOutlined';
import DiamondOutlined from '@mui/icons-material/DiamondOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import ExploreOutlined from '@mui/icons-material/ExploreOutlined';
import FavoriteBorderOutlined from '@mui/icons-material/FavoriteBorderOutlined';
import FlightTakeoffOutlined from '@mui/icons-material/FlightTakeoffOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import HotelOutlined from '@mui/icons-material/HotelOutlined';
import IcecreamOutlined from '@mui/icons-material/IcecreamOutlined';
import MailOutlined from '@mui/icons-material/MailOutlined';
import MedicalServicesOutlined from '@mui/icons-material/MedicalServicesOutlined';
import MeetingRoomOutlined from '@mui/icons-material/MeetingRoomOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import PsychologyOutlined from '@mui/icons-material/PsychologyOutlined';
import SecurityOutlined from '@mui/icons-material/SecurityOutlined';
import SelfImprovementOutlined from '@mui/icons-material/SelfImprovementOutlined';
import ShoppingBasketOutlined from '@mui/icons-material/ShoppingBasketOutlined';
import SpaOutlined from '@mui/icons-material/SpaOutlined';
import SupportAgentOutlined from '@mui/icons-material/SupportAgentOutlined';
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined';
import VideoLibraryOutlined from '@mui/icons-material/VideoLibraryOutlined';
import WeekendOutlined from '@mui/icons-material/WeekendOutlined';
import WifiOutlined from '@mui/icons-material/WifiOutlined';
import BuildOutlined from '@mui/icons-material/BuildOutlined';
import EmojiFoodBeverageOutlined from '@mui/icons-material/EmojiFoodBeverageOutlined';

/**
 * Outlined library icons for categories without hand-drawn art (see `./CategoryArt`).
 * Outlined, not filled, so they sit closer to the line-art family.
 *
 * Keyed by `service_categories.key`, normalised to letters and digits (so
 * `chocolate-fountains` and `chocolate_fountains` are the same entry).
 * Deep imports keep the bundle to exactly these icons — never the barrel.
 */
export const CATEGORY_FALLBACK_ICONS: Record<string, SvgIconComponent> = {
  affordablehousing: ApartmentOutlined,
  airbnb: HotelOutlined,
  chocolatefountains: EmojiFoodBeverageOutlined,
  cleaningservices: CleaningServicesOutlined,
  contentcreators: VideoLibraryOutlined,
  counseling: PsychologyOutlined,
  dentists: MedicalServicesOutlined,
  equipment: BuildOutlined,
  favors: AutoAwesomeOutlined,
  fertilityspecialists: SpaOutlined,
  financier: AccountBalanceOutlined,
  fruits: ShoppingBasketOutlined,
  furniturerentals: ChairOutlined,
  hairstylists: ContentCutOutlined,
  honeymoondestinations: FlightTakeoffOutlined,
  icecream: IcecreamOutlined,
  insurance: VerifiedUserOutlined,
  interiordesigners: WeekendOutlined,
  internetprovider: WifiOutlined,
  invitations: MailOutlined,
  jeweler: DiamondOutlined,
  kidsplay: ChildCareOutlined,
  lingerieintimates: FavoriteBorderOutlined,
  meetingvenues: MeetingRoomOutlined,
  mobilecharging: BatteryChargingFullOutlined,
  nailtechnicians: BackHandOutlined,
  officiantchurch: ChurchOutlined,
  security: SecurityOutlined,
  stationery: EditNoteOutlined,
  suits: PersonOutlined,
  tourguide: ExploreOutlined,
  transportation: DirectionsCarOutlined,
  ushering: SupportAgentOutlined,
  vendormanagement: GroupsOutlined,
  wellnessspa: SelfImprovementOutlined,
};

export const GENERIC_CATEGORY_ICON: SvgIconComponent = CategoryOutlined;

export const normaliseCategoryKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');
