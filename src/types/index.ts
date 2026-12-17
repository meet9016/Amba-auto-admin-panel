export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
}

export interface VehicleImage {
  id?: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface VehicleDocument {
  id?: string;
  docType: "RC" | "INSURANCE" | "PUC" | "SERVICE_HISTORY" | "INSPECTION" | "OTHER";
  title: string;
  fileUrl: string;
  isVerified: boolean;
}

export interface Vehicle {
  id: string;
  code: string;
  type: "CAR" | "BIKE";
  title: string;
  brand: string;
  model: string;
  variant?: string | null;
  year: number;
  price: number;
  mileageKm: number;
  fuelType: "PETROL" | "DIESEL" | "ELECTRIC" | "CNG" | "HYBRID";
  transmission: "MANUAL" | "AUTOMATIC" | "CVT" | "DCT";
  engineCc?: number | null;
  color: string;
  ownersCount: number;
  registrationNumber: string;
  registrationCity: string;
  description: string;
  highlights: string[];
  specifications: Record<string, string>;
  status: "AVAILABLE" | "BOOKED" | "IN_AUCTION" | "SOLD" | "HANDED_OVER" | "ARCHIVED";
  isPublished: boolean;
  isFeatured: boolean;
  images: VehicleImage[];
  documents: VehicleDocument[];
  _count?: { bookings: number; auctions: number };
}

export interface Booking {
  id: string;
  bookingCode: string;
  vehicleId: string;
  customerId: string;
  preferredDate?: string | null;
  phone: string;
  customerNotes?: string | null;
  adminNotes?: string | null;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED";
  createdAt: string;
  vehicle: Vehicle;
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    city?: string | null;
  };
}

export interface Bid {
  id: string;
  auctionId: string;
  amount: number;
  roundNumber: number;
  isWinning: boolean;
  createdAt: string;
  dealer: {
    id: string;
    name: string;
    dealerProfile?: { dealershipName: string; city: string } | null;
  };
}

export interface Auction {
  id: string;
  auctionCode: string;
  vehicleId: string;
  roundNumber: number;
  previousAuctionId?: string | null;
  startsAt: string;
  endsAt: string;
  startingPrice: number;
  bidIncrement: number;
  currentHighestBid?: number | null;
  highestBidderId?: string | null;
  status:
    | "SCHEDULED"
    | "LIVE"
    | "ENDED_PENDING_APPROVAL"
    | "ENDED_NO_BIDS"
    | "APPROVED"
    | "REJECTED"
    | "CANCELLED";
  adminDecisionNotes?: string | null;
  vehicle: Vehicle;
  highestBidder?: {
    id: string;
    name: string;
    phone?: string | null;
    dealerProfile?: { dealershipName: string; city: string } | null;
  } | null;
  bids?: Bid[];
  _count?: { bids: number };
}

export interface Handover {
  id: string;
  vehicleId: string;
  saleType: "DIRECT_BOOKING" | "AUCTION";
  buyerName: string;
  buyerPhone: string;
  finalPrice: number;
  handoverDate?: string | null;
  deliveryAddress?: string | null;
  documentsVerified: boolean;
  notes?: string | null;
  status: "PENDING_HANDOVER" | "HANDED_OVER";
  createdAt: string;
  vehicle: Vehicle;
  booking?: { bookingCode: string } | null;
  auction?: { auctionCode: string } | null;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  badgeText?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaLink?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  adminReply?: string | null;
  createdAt: string;
  vehicle?: { id: string; title: string } | null;
}
