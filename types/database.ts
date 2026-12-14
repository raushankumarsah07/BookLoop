export type AppRole = "buyer" | "seller" | "delivery" | "admin";
export type CategoryType = "class" | "board" | "subject";
export type BookCondition = "new_like" | "good" | "fair";
export type ListingStatus = "pending" | "approved" | "rejected";
export type OrderStatus =
  | "placed"
  | "confirmed"
  | "picked_up"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";
export type PaymentStatus = "created" | "authorized" | "captured" | "failed" | "refunded";
export type DeliveryType = "pickup" | "delivery";
export type DeliveryStatus = "assigned" | "in_progress" | "completed" | "failed";
export type PayoutStatus = "pending" | "paid" | "on_hold";
export type NotificationType = "order_update" | "listing_update" | "payout_update" | "system";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type ProfileRow = {
  id: string;
  email: string | null;
  display_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: AppRole;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  type: CategoryType;
  name: string;
  parent_id: string | null;
  created_at: string;
};

export type BookRow = {
  id: string;
  seller_id: string;
  subject_category_id: string;
  title: string;
  author: string;
  subject: string;
  class_level: number;
  board: "CBSE" | "ICSE" | "STATE";
  state_board_name: string | null;
  edition: string | null;
  condition: BookCondition;
  mrp_paise: number;
  price_paise: number;
  description: string;
  pickup_address_id: string | null;
  city: string;
  area: string;
  status: ListingStatus;
  rejection_reason: string | null;
  is_available: boolean;
  search_vector: string;
  created_at: string;
  updated_at: string;
};

export type BookImageRow = {
  id: string;
  book_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
};

export type AddressRow = {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  area: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type CartItemRow = {
  id: string;
  user_id: string;
  book_id: string;
  created_at: string;
};

export type WishlistRow = {
  user_id: string;
  book_id: string;
  created_at: string;
};

export type OrderRow = {
  id: string;
  buyer_id: string;
  status: OrderStatus;
  buyer_address_snapshot: Json;
  subtotal_paise: number;
  delivery_fee_paise: number;
  total_paise: number;
  placed_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  book_id: string | null;
  seller_id: string;
  title_snapshot: string;
  author_snapshot: string;
  condition_snapshot: BookCondition;
  price_paise: number;
  commission_paise: number;
  seller_net_paise: number;
  created_at: string;
};

export type PaymentRow = {
  id: string;
  order_id: string;
  provider: "razorpay";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_event_id: string | null;
  amount_paise: number;
  currency: "INR";
  status: PaymentStatus;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DeliveryRow = {
  id: string;
  order_id: string;
  assigned_to: string | null;
  type: DeliveryType;
  status: DeliveryStatus;
  address_snapshot: Json;
  contact_name: string;
  contact_phone: string;
  notes: string | null;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderStatusEventRow = {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  changed_by: string | null;
  created_at: string;
};

export type ReviewRow = {
  id: string;
  order_item_id: string;
  buyer_id: string;
  seller_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

export type PayoutRow = {
  id: string;
  order_item_id: string;
  seller_id: string;
  gross_paise: number;
  commission_paise: number;
  net_paise: number;
  status: PayoutStatus;
  paid_at: string | null;
  payout_reference: string | null;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        ProfileRow,
        {
          id: string;
          email?: string | null;
          display_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: AppRole;
          created_at?: string;
          updated_at?: string;
        },
        Partial<ProfileRow>
      >;
      user_roles: Table<
        { user_id: string; role: AppRole; is_active: boolean; created_at: string },
        { user_id: string; role: AppRole; is_active?: boolean; created_at?: string },
        { role?: AppRole; is_active?: boolean }
      >;
      categories: Table<
        CategoryRow,
        { type: CategoryType; name: string; parent_id?: string | null; id?: string },
        Partial<CategoryRow>
      >;
      books: Table<
        BookRow,
        Omit<
          BookRow,
          | "id"
          | "state_board_name"
          | "edition"
          | "description"
          | "pickup_address_id"
          | "status"
          | "rejection_reason"
          | "is_available"
          | "search_vector"
          | "created_at"
          | "updated_at"
        > & {
          id?: string;
          state_board_name?: string | null;
          edition?: string | null;
          description?: string;
          pickup_address_id?: string | null;
          status?: ListingStatus;
          rejection_reason?: string | null;
          is_available?: boolean;
          created_at?: string;
          updated_at?: string;
        },
        Partial<BookRow>
      >;
      book_images: Table<
        BookImageRow,
        { book_id: string; storage_path: string; sort_order?: number; id?: string },
        Partial<BookImageRow>
      >;
      addresses: Table<
        AddressRow,
        Omit<AddressRow, "id" | "label" | "line2" | "is_default" | "created_at" | "updated_at"> & {
          id?: string;
          label?: string;
          line2?: string | null;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        },
        Partial<AddressRow>
      >;
      cart_items: Table<
        CartItemRow,
        { user_id: string; book_id: string; id?: string; created_at?: string },
        Partial<CartItemRow>
      >;
      wishlist: Table<
        WishlistRow,
        { user_id: string; book_id: string; created_at?: string },
        Partial<WishlistRow>
      >;
      orders: Table<OrderRow>;
      order_items: Table<OrderItemRow>;
      payments: Table<PaymentRow>;
      deliveries: Table<DeliveryRow>;
      order_status_events: Table<OrderStatusEventRow>;
      reviews: Table<
        ReviewRow,
        Omit<ReviewRow, "id" | "created_at"> & { id?: string; created_at?: string },
        Partial<ReviewRow>
      >;
      payouts: Table<PayoutRow>;
      notifications: Table<NotificationRow>;
      platform_settings: Table<
        { id: number; commission_bps: number; updated_at: string },
        { id?: number; commission_bps?: number; updated_at?: string },
        Partial<{ id: number; commission_bps: number; updated_at: string }>
      >;
    };
    Views: {
      seller_public_profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          review_count: number;
          average_rating: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      submit_book_listing: {
        Args: { listing: Json; image_paths: string[] };
        Returns: string;
      };
      create_checkout_order: {
        Args: { target_address_id: string };
        Returns: { order_id: string; amount_paise: number }[];
      };
      attach_razorpay_order: {
        Args: { target_order_id: string; target_razorpay_order_id: string };
        Returns: undefined;
      };
      cancel_checkout_order: {
        Args: { target_order_id: string; failure_note?: string };
        Returns: undefined;
      };
      assign_order_delivery: {
        Args: { target_order_id: string; target_delivery_partner_id: string };
        Returns: number;
      };
      get_admin_analytics: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      reassign_failed_delivery: {
        Args: { target_delivery_id: string; target_delivery_partner_id: string };
        Returns: undefined;
      };
      process_razorpay_webhook: {
        Args: {
          event_id: string;
          event_type: string;
          payment_id: string;
          razorpay_order_id: string;
          amount_paise: number;
        };
        Returns: boolean;
      };
      update_delivery_status: {
        Args: {
          target_delivery_id: string;
          next_status: DeliveryStatus;
          status_note?: string | null;
        };
        Returns: DeliveryRow;
      };
    };
    Enums: {
      app_role: AppRole;
      category_type: CategoryType;
      book_condition: BookCondition;
      listing_status: ListingStatus;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      delivery_type: DeliveryType;
      delivery_status: DeliveryStatus;
      payout_status: PayoutStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
